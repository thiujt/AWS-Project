import { VIETNAM_MAINLAND } from './vietnam-outline.js';
import { aqiCategory } from './dashboard-data.js';

const placement = {
  hanoi: { side: -1, dy: -17 },
  haiphong: { side: 1, dy: 13 },
  danang: { side: 1, dy: 0 },
  hcm: { side: 1, dy: -9 },
  cantho: { side: -1, dy: 8 },
};

export function createCityLocator(container, onSelect) {
  const canvas = container.querySelector('canvas');
  const layer = container.querySelector('.map-markers');
  const context = canvas.getContext('2d');
  const markers = new Map();
  let locations = [];

  function draw() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!context || !width || !height) return;
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const scale = (height - 26) / 15.6;
    const projection = (lon, lat) => [width * 0.5 + (lon - 106.15) * scale * 0.96, 13 + (23.75 - lat) * scale];
    context.strokeStyle = '#c8dde1';
    context.lineWidth = 0.75;
    context.setLineDash([2, 4]);
    context.beginPath();
    for (const lat of [10, 15, 20]) {
      const [, y] = projection(106, lat);
      context.moveTo(0, y);
      context.lineTo(width, y);
    }
    for (const lon of [103, 106, 109]) {
      const [x] = projection(lon, 15);
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }
    context.stroke();
    context.setLineDash([]);

    context.beginPath();
    for (const [index, [lon, lat]] of VIETNAM_MAINLAND.entries()) {
      const [x, y] = projection(lon, lat);
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fillStyle = '#c6e4db';
    context.strokeStyle = '#6c9e97';
    context.lineWidth = 1.1;
    context.fill();
    context.stroke();

    for (const city of locations) {
      const button = markers.get(city.city);
      const { side, dy } = placement[city.city];
      const [x, y] = projection(city.lon, city.lat);
      const labelY = Math.max(22, Math.min(height - 22, y + dy));
      const labelLeft = Math.max(5, Math.min(width - button.offsetWidth - 5, side < 0 ? x - 17 - button.offsetWidth : x + 17));
      button.style.left = `${labelLeft}px`;
      button.style.top = `${labelY}px`;
      const labelEdge = side < 0 ? labelLeft + button.offsetWidth : labelLeft;
      context.strokeStyle = '#557c83';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + side * 10, labelY);
      context.lineTo(labelEdge, labelY);
      context.stroke();
      context.beginPath();
      context.arc(x, y, 4, 0, Math.PI * 2);
      context.fillStyle = '#144853';
      context.fill();
      context.strokeStyle = '#fff';
      context.lineWidth = 1.4;
      context.stroke();
    }
  }

  const observer = new ResizeObserver(draw);
  observer.observe(container);
  document.fonts?.ready.then(draw);

  return function update(cities, selected, describe) {
    locations = cities;
    for (const city of cities) {
      let button = markers.get(city.city);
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
    draw();
  };
}
