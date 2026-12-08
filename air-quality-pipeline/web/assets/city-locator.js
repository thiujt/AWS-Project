import { VIETNAM_ISLANDS, VIETNAM_MAINLAND } from './vietnam-outline.js';
import { aqiCategory } from './dashboard-data.js';

const CATEGORY_DOT_COLORS = {
  good: '#4ADE80',
  moderate: '#FACC15',
  usg: '#FB923C',
  unhealthy: '#F87171',
  very_unhealthy: '#C084FC',
  hazardous: '#FB7185',
  unknown: '#94A3B8',
};

// The map sits on the dark hero sky: translucent land, glowing dots.
const MAP = {
  graticule: 'rgba(186, 230, 253, 0.10)',
  land: 'rgba(148, 197, 255, 0.10)',
  coast: 'rgba(186, 230, 253, 0.55)',
  island: 'rgba(186, 230, 253, 0.35)',
  dotEdge: '#071426',
  leader: 'rgba(226, 240, 255, 0.45)',
  leaderSelected: '#FFFFFF',
  ring: '#FFFFFF',
  ringHalo: 'rgba(255, 255, 255, 0.22)',
};

const placement = {
  hanoi: { side: -1, dy: -10 },
  haiphong: { side: 1, dy: 4 },
  hue: { side: -1, dy: -16 },
  danang: { side: 1, dy: 10 },
  hcm: { side: 1, dy: 14 },
  cantho: { side: -1, dy: 12 },
};

const LON_MIN = 102.0;
const LON_MAX = 115.2;
const LAT_MIN = 7.7;
const LAT_MAX = 23.6;
const COS_FACTOR = 0.96;

function boxesOverlap(a, b, gap = 3) {
  return a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function createCityLocator(container, onSelect) {
  const canvas = container.querySelector('canvas');
  const layer = container.querySelector('.map-markers');
  const context = canvas.getContext('2d');
  const islandLabels = container.querySelectorAll('[data-island]');
  const markers = new Map();

  let locations = [];
  let selectedId;
  let prevSelectedId;
  let hasAnimatedIntro = false;
  let introStartTime = 0;
  let ringAnimStartTime = 0;
  let ringFromCityId = null;
  let rafId = null;

  function computeProjection(width, height) {
    const pad = 12;
    const lonSpan = (LON_MAX - LON_MIN) * COS_FACTOR;
    const latSpan = LAT_MAX - LAT_MIN;
    const scale = Math.min((width - pad * 2) / lonSpan, (height - pad * 2) / latSpan);
    const originX = (width - lonSpan * scale) / 2;
    const originY = (height - latSpan * scale) / 2;
    return (lon, lat) => [
      originX + (lon - LON_MIN) * COS_FACTOR * scale,
      originY + (LAT_MAX - lat) * scale,
    ];
  }

  function drawFrame(now) {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!context || !width || !height) return;

    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const projection = computeProjection(width, height);
    const reduced = prefersReducedMotion();

    // Subtle editorial graticule
    context.strokeStyle = MAP.graticule;
    context.lineWidth = 0.75;
    context.setLineDash([2, 4]);
    context.beginPath();
    for (const lat of [10, 15, 20]) {
      const [, y] = projection(106, lat);
      context.moveTo(0, y);
      context.lineTo(width, y);
    }
    for (const lon of [103, 106, 109, 112]) {
      const [x] = projection(lon, 15);
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }
    context.stroke();
    context.setLineDash([]);

    // Mainland outline
    context.beginPath();
    for (const [index, [lon, lat]] of VIETNAM_MAINLAND.entries()) {
      const [x, y] = projection(lon, lat);
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fillStyle = MAP.land;
    context.strokeStyle = MAP.coast;
    context.lineWidth = 1;
    context.fill();
    context.stroke();

    // Hoang Sa & Truong Sa islands
    for (const group of VIETNAM_ISLANDS) {
      for (const [lon, lat] of group.points) {
        const [x, y] = projection(lon, lat);
        context.beginPath();
        context.arc(x, y, 1.8, 0, Math.PI * 2);
        context.fillStyle = MAP.island;
        context.fill();
        context.strokeStyle = MAP.coast;
        context.lineWidth = 0.9;
        context.stroke();
      }
    }

    // Always place and reserve Hoang Sa & Truong Sa labels first
    const occupiedBoxes = [];
    for (const label of islandLabels) {
      const group = VIETNAM_ISLANDS.find(({ id }) => id === label.dataset.island);
      if (!group) continue;
      const [rawX, rawY] = projection(...group.label);
      const halfW = label.offsetWidth / 2;
      const h = label.offsetHeight;
      const clampedX = Math.max(6 + halfW, Math.min(width - 6 - halfW, rawX));
      const clampedY = Math.max(8 + h, Math.min(height - 6, rawY));
      label.style.left = `${clampedX}px`;
      label.style.top = `${clampedY}px`;
      occupiedBoxes.push({
        left: clampedX - halfW - 4,
        right: clampedX + halfW + 4,
        top: clampedY - h - 4,
        bottom: clampedY + 4,
      });
    }

    // Intro animation timing for dots
    const introElapsed = reduced || !introStartTime ? Infinity : Math.max(0, now - introStartTime);
    let needsNextFrame = false;

    for (let i = 0; i < locations.length; i += 1) {
      const city = locations[i];
      const [x, y] = projection(city.lon, city.lat);
      const cat = aqiCategory(city.latest?.usAqi);

      let progress = 1;
      if (!reduced && introStartTime > 0) {
        const delay = i * 11;
        const raw = Math.max(0, Math.min(1, (introElapsed - delay) / 220));
        progress = easeOutCubic(raw);
        if (raw < 1) needsNextFrame = true;
      }

      if (progress <= 0) continue;

      context.save();
      context.globalAlpha = progress;
      context.beginPath();
      context.arc(x, y, 3 * (0.4 + 0.6 * progress), 0, Math.PI * 2);
      context.fillStyle = CATEGORY_DOT_COLORS[cat] || CATEGORY_DOT_COLORS.unknown;
      context.shadowColor = context.fillStyle;
      context.shadowBlur = 8;
      context.fill();
      context.shadowBlur = 0;
      context.strokeStyle = MAP.dotEdge;
      context.lineWidth = 1;
      context.stroke();
      context.restore();
    }

    // Place default & selected city labels without overlapping islands or each other
    const labelled = locations.filter((city) => city.city === selectedId || Object.hasOwn(placement, city.city));
    labelled.sort((a, b) => Number(b.city === selectedId) - Number(a.city === selectedId));

    const dyOffsets = [0, -14, 14, -26, 26, -38, 38];

    for (const city of labelled) {
      const button = markers.get(city.city);
      if (!button) continue;
      button.hidden = false;
      const pref = placement[city.city] ?? { side: city.lon > 106.5 ? 1 : -1, dy: 0 };
      const [x, y] = projection(city.lon, city.lat);
      const sideOrder = [pref.side, -pref.side];
      const btnW = button.offsetWidth || 72;
      const btnH = button.offsetHeight || 20;

      let chosen = null;
      for (const dyOffset of dyOffsets) {
        const labelY = Math.max(14, Math.min(height - 14, y + pref.dy + dyOffset));
        for (const side of sideOrder) {
          const rawLeft = side < 0 ? x - 14 - btnW : x + 14;
          const labelLeft = Math.max(4, Math.min(width - btnW - 4, rawLeft));
          const box = {
            left: labelLeft,
            right: labelLeft + btnW,
            top: labelY - btnH / 2,
            bottom: labelY + btnH / 2,
          };
          if (!occupiedBoxes.some((other) => boxesOverlap(box, other, 3))) {
            chosen = { side, labelLeft, labelY, box };
            break;
          }
        }
        if (chosen) break;
      }

      if (!chosen) {
        if (city.city === selectedId) {
          // Always show the selected city label even in extreme viewports.
          const labelY = Math.max(14, Math.min(height - 14, y + pref.dy));
          const labelLeft = Math.max(4, Math.min(width - btnW - 4, pref.side < 0 ? x - 14 - btnW : x + 14));
          chosen = {
            side: pref.side,
            labelLeft,
            labelY,
            box: { left: labelLeft, right: labelLeft + btnW, top: labelY - btnH / 2, bottom: labelY + btnH / 2 },
          };
        } else {
          button.hidden = true;
          continue;
        }
      }

      occupiedBoxes.push(chosen.box);
      button.style.left = `${chosen.labelLeft}px`;
      button.style.top = `${chosen.labelY}px`;
      const labelEdge = chosen.side < 0 ? chosen.labelLeft + btnW : chosen.labelLeft;

      context.strokeStyle = city.city === selectedId ? MAP.leaderSelected : MAP.leader;
      context.lineWidth = city.city === selectedId ? 1.4 : 0.9;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + chosen.side * 8, chosen.labelY);
      context.lineTo(labelEdge, chosen.labelY);
      context.stroke();

      const cat = aqiCategory(city.latest?.usAqi);
      const dotColor = CATEGORY_DOT_COLORS[cat] || CATEGORY_DOT_COLORS.unknown;
      context.beginPath();
      context.arc(x, y, city.city === selectedId ? 4.5 : 3.4, 0, Math.PI * 2);
      context.fillStyle = dotColor;
      context.fill();
      context.strokeStyle = MAP.dotEdge;
      context.lineWidth = 1.4;
      context.stroke();
    }

    // Selection ring (transitions smoothly between provinces)
    const selectedCity = locations.find((c) => c.city === selectedId);
    if (selectedCity) {
      const [targetX, targetY] = projection(selectedCity.lon, selectedCity.lat);
      let ringX = targetX;
      let ringY = targetY;

      if (!reduced && ringFromCityId && ringAnimStartTime > 0) {
        const fromCity = locations.find((c) => c.city === ringFromCityId);
        if (fromCity && fromCity !== selectedCity) {
          const [fromX, fromY] = projection(fromCity.lon, fromCity.lat);
          const rawT = Math.max(0, Math.min(1, (now - ringAnimStartTime) / 280));
          const eased = easeOutCubic(rawT);
          ringX = fromX + (targetX - fromX) * eased;
          ringY = fromY + (targetY - fromY) * eased;
          if (rawT < 1) {
            needsNextFrame = true;
          } else {
            ringFromCityId = null;
          }
        }
      }

      context.beginPath();
      context.arc(ringX, ringY, 12, 0, Math.PI * 2);
      context.fillStyle = MAP.ringHalo;
      context.fill();

      context.beginPath();
      context.arc(ringX, ringY, 8.5, 0, Math.PI * 2);
      context.strokeStyle = MAP.dotEdge;
      context.lineWidth = 3;
      context.stroke();

      context.beginPath();
      context.arc(ringX, ringY, 8.5, 0, Math.PI * 2);
      context.strokeStyle = MAP.ring;
      context.lineWidth = 2;
      context.stroke();
    }

    if (needsNextFrame) {
      rafId = window.requestAnimationFrame(drawFrame);
    } else {
      rafId = null;
    }
  }

  function scheduleDraw() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    rafId = window.requestAnimationFrame(drawFrame);
  }

  const observer = new ResizeObserver(scheduleDraw);
  observer.observe(container);
  document.fonts?.ready.then(scheduleDraw);

  // Every dot is selectable, not only the labelled ones: pick the nearest dot under the pointer.
  function cityAt(event) {
    const rect = container.getBoundingClientRect();
    const projection = computeProjection(container.clientWidth, container.clientHeight);
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    let best = null;
    let bestDist = 14;
    for (const city of locations) {
      const [x, y] = projection(city.lon, city.lat);
      const dist = Math.hypot(x - px, y - py);
      if (dist <= bestDist) {
        best = city;
        bestDist = dist;
      }
    }
    return best;
  }

  container.addEventListener('click', (event) => {
    if (event.target.closest('.map-marker')) return;
    const city = cityAt(event);
    if (city) onSelect(city.city);
  });
  container.addEventListener('pointermove', (event) => {
    container.classList.toggle('is-pointing', !event.target.closest('.map-marker') && Boolean(cityAt(event)));
  });
  container.addEventListener('pointerleave', () => container.classList.remove('is-pointing'));

  return function update(cities, selected, describe) {
    locations = cities;

    if (selectedId && selected && selectedId !== selected) {
      ringFromCityId = selectedId;
      ringAnimStartTime = performance.now();
    }
    prevSelectedId = selectedId;
    selectedId = selected;

    if (!hasAnimatedIntro && cities.length > 0 && !prefersReducedMotion()) {
      hasAnimatedIntro = true;
      introStartTime = performance.now();
    }

    for (const city of cities) {
      let button = markers.get(city.city);
      const showLabel = city.city === selected || Object.hasOwn(placement, city.city);
      if (!showLabel) {
        if (button) button.hidden = true;
        continue;
      }
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.id = `marker-${city.city}`;
        button.addEventListener('click', () => onSelect(city.city));
        button.append(document.createElement('span'), document.createElement('strong'));
        markers.set(city.city, button);
        layer.append(button);
      }
      const { name, value, label } = describe(city);
      button.className = `map-marker aqi-tone--${aqiCategory(city.latest?.usAqi)}`;
      button.firstChild.textContent = name;
      button.lastChild.textContent = value;
      button.setAttribute('aria-pressed', String(city.city === selected));
      button.setAttribute('aria-label', label);
    }

    if (prefersReducedMotion() || (!introStartTime && !ringFromCityId)) {
      drawFrame(performance.now());
    } else {
      scheduleDraw();
    }
  };
}
