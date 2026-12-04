(() => {
  'use strict';

  const DATA_URL = 'data/dashboard.json';
  const LANG_STORAGE_KEY = 'vn-aqi-lang';
  const STALE_THRESHOLD_MS = 2 * 60 * 60 * 1000;
  const REFRESH_INTERVAL_MS = 10 * 60 * 1000;
  const WHO_PM25_24H = 15;

  const CITY_LINE_COLORS = {
    hcm: '#0F6B5E',
    hanoi: '#C81E1E',
    danang: '#B45309',
    cantho: '#7E22CE',
    haiphong: '#1F2937'
  };
  const FALLBACK_LINE_COLORS = ['#0F6B5E', '#C81E1E', '#B45309', '#7E22CE', '#1F2937'];

  const AQI_SCALE_TIERS = [
    { key: 'good', max: 50, tick: '0' },
    { key: 'moderate', max: 100, tick: '50' },
    { key: 'usg', max: 150, tick: '100' },
    { key: 'unhealthy', max: 200, tick: '150' },
    { key: 'very_unhealthy', max: 300, tick: '200' },
    { key: 'hazardous', max: 400, tick: '300+' }
  ];

  const AQI_META = {
    good: {
      viLabel: 'Tốt',
      enLabel: 'Good',
      viAdvice: 'Chất lượng không khí tốt, phù hợp cho mọi hoạt động ngoài trời.',
      enAdvice: 'Air quality is good; suitable for all outdoor activities.',
      viShortAdvice: 'Phù hợp mọi hoạt động ngoài trời.',
      enShortAdvice: 'Suitable for all outdoor activities.'
    },
    moderate: {
      viLabel: 'Trung bình',
      enLabel: 'Moderate',
      viAdvice: 'Chất lượng chấp nhận được; người quá nhạy cảm nên theo dõi nếu vận động mạnh.',
      enAdvice: 'Acceptable air quality; unusually sensitive people should monitor symptoms during heavy exertion.',
      viShortAdvice: 'Chấp nhận được; nhóm nhạy cảm cần lưu ý.',
      enShortAdvice: 'Acceptable; unusually sensitive people take care.'
    },
    usg: {
      viLabel: 'Kém cho nhóm nhạy cảm',
      enLabel: 'Unhealthy for Sensitive Groups',
      viAdvice: 'Người mắc bệnh hô hấp, trẻ em và người cao tuổi nên hạn chế vận động kéo dài ngoài trời.',
      enAdvice: 'People with asthma, children and the elderly should limit prolonged outdoor exertion.',
      viShortAdvice: 'Nhóm nhạy cảm hạn chế vận động lâu ngoài trời.',
      enShortAdvice: 'Sensitive groups: limit prolonged outdoor exertion.'
    },
    unhealthy: {
      viLabel: 'Kém',
      enLabel: 'Unhealthy',
      viAdvice: 'Mọi người nên giảm hoạt động ngoài trời kéo dài; nhóm nhạy cảm nên ở trong nhà.',
      enAdvice: 'Everyone should reduce prolonged outdoor exertion; sensitive groups should stay indoors.',
      viShortAdvice: 'Giảm vận động ngoài trời; nhóm nhạy cảm ở trong nhà.',
      enShortAdvice: 'Reduce outdoor exertion; sensitive groups stay indoors.'
    },
    very_unhealthy: {
      viLabel: 'Rất kém',
      enLabel: 'Very Unhealthy',
      viAdvice: 'Cảnh báo sức khỏe: tránh các hoạt động ngoài trời, đóng cửa sổ và cân nhắc máy lọc không khí.',
      enAdvice: 'Health alert: avoid outdoor activities, keep windows closed and consider air filtration.',
      viShortAdvice: 'Tránh ra ngoài, đóng cửa sổ, dùng máy lọc khí.',
      enShortAdvice: 'Avoid outdoors, close windows, use air filtration.'
    },
    hazardous: {
      viLabel: 'Nguy hại',
      enLabel: 'Hazardous',
      viAdvice: 'Nguy hại khẩn cấp: ở trong nhà, tránh mọi gắng sức ngoài trời và theo dõi khuyến cáo y tế.',
      enAdvice: 'Health emergency: stay indoors, avoid all outdoor exertion and follow public-health guidance.',
      viShortAdvice: 'Ở trong nhà, tránh mọi gắng sức ngoài trời.',
      enShortAdvice: 'Stay indoors and avoid all outdoor exertion.'
    },
    unknown: {
      viLabel: 'Chưa có dữ liệu',
      enLabel: 'No data yet',
      viAdvice: 'Chưa có khuyến cáo do thiếu dữ liệu hiện tại.',
      enAdvice: 'No health advice available while current data is missing.',
      viShortAdvice: 'Chưa có khuyến cáo.',
      enShortAdvice: 'No advice available.'
    }
  };

  const STRINGS = {
    vi: {
      dashboardPageTitle: 'Chất lượng không khí Việt Nam',
      aboutPageTitle: 'Giới thiệu & Phương pháp — Chất lượng không khí Việt Nam',
      skipToContent: 'Chuyển đến nội dung chính',
      siteTitle: 'Chất lượng không khí Việt Nam',
      aboutBrandSub: 'Thông tin dự án & phương pháp đo lường',
      mainNavLabel: 'Điều hướng chính',
      langSwitchLabel: 'Chọn ngôn ngữ',
      aboutLink: 'Giới thiệu & Phương pháp',
      backToDashboard: '← Quay lại bảng tin',
      loadingAria: 'Đang tải dữ liệu',
      loadingUpdated: 'Đang tải thời gian cập nhật…',
      updatedAt: (ts) => `Cập nhật lúc ${ts} (giờ Việt Nam)`,
      updatedUnknown: 'Chưa xác định thời gian cập nhật',
      staleBanner: 'Dữ liệu chưa được cập nhật hơn 2 giờ — số liệu có thể đã cũ.',
      retryBtn: 'Thử lại',
      fetchErrorHttp: (status) => `Không thể tải dữ liệu (mã lỗi ${status}). Vui lòng thử lại.`,
      fetchErrorNetwork: 'Không thể kết nối để tải dữ liệu. Vui lòng kiểm tra mạng và thử lại.',
      fetchErrorInvalid: 'Dữ liệu trả về không hợp lệ hoặc sai phiên bản schema.',
      heroKicker: 'Không khí hiện tại',
      heroAvg7dLabel: 'PM2.5 trung bình 7 ngày',
      heroDeltaWorse: (diff, avg) => `Cao hơn thường ngày: +${diff} AQI so với trung bình 7 ngày (${avg}).`,
      heroDeltaBetter: (diff, avg) => `Trong lành hơn thường ngày: thấp hơn ${diff} AQI so với trung bình 7 ngày (${avg}).`,
      heroDeltaSame: (avg) => `Gần mức thường ngày (trung bình 7 ngày là ${avg} AQI).`,
      heroDeltaUnavailable: 'Chưa đủ dữ liệu chuỗi 7 ngày để so sánh với thường ngày.',
      heroScaleAria: (city, val, cat) => `Thước đo US AQI của ${city}: ${val} (${cat}) trên thang từ 0 đến 300+`,
      citiesSectionTitle: 'Hiện trạng theo thành phố',
      citiesSectionHint: 'Chọn một thành phố để xem xu hướng 7 ngày và giờ cao điểm bên dưới.',
      chartsSectionAria: 'Biểu đồ xu hướng và giờ cao điểm',
      cityStaleBadge: 'Dữ liệu cũ',
      citySelectedBadge: 'Đang xem',
      dataHourPrefix: 'Giờ đo: ',
      noDataTime: 'Chưa có giờ đo',
      noDataShort: 'Chưa có dữ liệu',
      trendTitleSingle: (city) => `Xu hướng US AQI 7 ngày — ${city}`,
      trendTitleCompare: 'So sánh xu hướng US AQI 7 ngày (5 thành phố)',
      trendSubtitle: 'Theo giờ địa phương (UTC+7)',
      compareAll: 'So sánh 5 thành phố',
      singleCityOnly: 'Chỉ xem 1 thành phố',
      trendFootnote: 'Đường nét đứt thể hiện ngưỡng US EPA: 50 (Tốt), 100 (Trung bình), 150 (Kém cho nhóm nhạy cảm), 200 (Kém). Khoảng trống là giờ thiếu dữ liệu.',
      trendSummaryEmpty: 'Chưa có đủ dữ liệu chuỗi thời gian 7 ngày.',
      trendSummarySingle: (maxVal, maxTime, minVal, minTime, avgVal) =>
        `Cao nhất ${maxVal} lúc ${maxTime}; thấp nhất ${minVal} lúc ${minTime}; trung bình ${avgVal}.`,
      trendSummaryCompare: (topCity, topVal, topTime, selCity, selVal) =>
        `Cao nhất toàn hệ thống là ${topCity} (${topVal} lúc ${topTime}); đỉnh của ${selCity} là ${selVal}.`,
      trendAriaSingle: (city) => `Biểu đồ đường xu hướng US AQI 7 ngày của ${city}`,
      trendAriaCompare: 'Biểu đồ đường so sánh xu hướng US AQI 7 ngày của 5 thành phố',
      hourlyTitle: (city) => `Giờ cao điểm ô nhiễm (PM2.5) — ${city}`,
      hourlySubtitle: 'Trung bình theo giờ trong ngày (0h–23h, 7 ngày qua)',
      hourlyFootnote: 'Đường tham chiếu WHO 2021 (15 µg/m³) là khuyến cáo cho trung bình 24 giờ, chỉ hiển thị để tham khảo; một giờ riêng lẻ vượt đường này không có nghĩa là cả ngày vượt khuyến cáo.',
      hourlySummaryEmpty: 'Chưa có đủ dữ liệu trung bình theo giờ trong ngày.',
      hourlySummaryText: (peakHour, peakVal, lowHour, lowVal, overCount, validCount) =>
        `Giờ cao điểm ${peakHour} (TB ${peakVal} µg/m³), thấp nhất ${lowHour} (TB ${lowVal} µg/m³). Mốc WHO 15 µg/m³ áp dụng cho trung bình 24 giờ — xem số ngày vượt ở bảng xếp hạng.`,
      hourlyAria: (city) => `Biểu đồ cột trung bình PM2.5 theo giờ trong ngày của ${city}`,
      hourlyLegendNormal: 'TB theo giờ (µg/m³)',
      hourlyLegendPeak: 'Giờ cao điểm nhất',
      whoLineLabel: 'WHO 24h: 15 µg/m³',
      rankingTitle: 'Xếp hạng thành phố (7 ngày qua)',
      rankingSubtitle: 'Sắp xếp theo nồng độ PM2.5 trung bình 7 ngày giảm dần. Nhấn tên thành phố để xem biểu đồ.',
      colRank: 'Hạng',
      colCity: 'Thành phố',
      colAvgPm25: 'PM2.5 TB 7 ngày',
      colDaysOverWho: 'Ngày vượt ngưỡng WHO 24h',
      daysOverWhoValue: (days, total) => `${days}/${total} ngày vượt WHO`,
      footerSource: (src) => `Nguồn dữ liệu: ${src}.`,
      footerSourceDefault: 'Nguồn dữ liệu: Open-Meteo Air Quality API (dữ liệu mô hình CAMS).',
      footerDisclaimer: 'Lưu ý: Đây là dữ liệu mô hình khí quyển (CAMS), không phải số đo trực tiếp từ trạm quan trắc mặt đất. Số liệu chỉ mang tính tham khảo thông tin môi trường, không thay thế tư vấn y tế.',
      aboutHeading: 'Giới thiệu & Phương pháp',
      aboutIntro1: 'Trang web này là sản phẩm thực hành workshop AWS dành cho sinh viên trong chương trình First Cloud AI Journey (FCAJ). Mục tiêu là cung cấp một kênh thông tin gọn nhẹ, dễ truy cập trên điện thoại giúp người dân theo dõi nhanh chất lượng không khí tại 5 thành phố lớn của Việt Nam.',
      aboutIntro2: 'Hệ thống tự động thu thập dữ liệu hàng giờ theo kiến trúc serverless trên AWS, tổng hợp chỉ số US AQI, nồng độ bụi mịn PM2.5, PM10, xu hướng 7 ngày và khung giờ ô nhiễm cao nhất trong ngày.',
      workshopReportLink: 'Workshop report',
      archHeading: 'Cách hệ thống hoạt động',
      archDiagramAria: 'Sơ đồ luồng dữ liệu AWS: Open-Meteo tới Lambda, S3, Athena, CloudFront và CloudWatch với SNS',
      pipe1Title: 'Thu thập tự động hàng giờ (AWS Lambda)',
      pipe1Desc: 'Mỗi giờ, một hàm AWS Lambda gọi Open-Meteo Air Quality API để lấy dữ liệu mới nhất cho 5 thành phố và tính chỉ số US AQI cùng thống kê 7 ngày.',
      pipe2Title: 'Lưu trữ & Phân tích (Amazon S3 & Athena)',
      pipe2Desc: 'Lịch sử dữ liệu được lưu trong Amazon S3 và truy vấn phân tích bằng Amazon Athena để phục vụ thống kê dài hạn.',
      pipe3Title: 'Phân phối tĩnh bảo mật (Amazon CloudFront)',
      pipe3Desc: 'Trang web tĩnh và tệp dashboard.json được phân phối qua HTTPS bởi Amazon CloudFront từ S3 bucket riêng tư với chính sách CSP nghiêm ngặt.',
      pipe4Title: 'Giám sát & Cảnh báo (CloudWatch & SNS)',
      pipe4Desc: 'Amazon CloudWatch giám sát trạng thái vận hành pipeline và gửi email cảnh báo qua Amazon SNS khi xảy ra lỗi thu thập dữ liệu.',
      limitsHeading: 'Giới hạn của dữ liệu',
      limit1: 'Dữ liệu sử dụng là kết quả mô hình khí quyển (Copernicus Atmosphere Monitoring Service — CAMS) qua Open-Meteo, không phải số đo trực tiếp từ trạm quan trắc mặt đất chính thức.',
      limit2: 'Giá trị mô hình phản ánh mức trung bình theo ô lưới khu vực nên có thể chênh lệch so với số đo tại từng tuyến đường hoặc trạm quan trắc địa phương.',
      limit3: 'Thông tin chỉ mang tính chất tham khảo cộng đồng và học tập, không thay thế khuyến cáo chính thức của cơ quan chức năng hay tư vấn y tế chuyên môn.',
      aqiScaleHeading: 'Bảng phân loại chỉ số US AQI',
      colRange: 'Khoảng US AQI',
      colLevel: 'Mức độ',
      colAdvice: 'Khuyến cáo sức khỏe'
    },
    en: {
      dashboardPageTitle: 'Vietnam Air Quality',
      aboutPageTitle: 'About & Methodology — Vietnam Air Quality',
      skipToContent: 'Skip to main content',
      siteTitle: 'Vietnam Air Quality',
      aboutBrandSub: 'Project overview & data methodology',
      mainNavLabel: 'Main navigation',
      langSwitchLabel: 'Language selector',
      aboutLink: 'About & Methodology',
      backToDashboard: '← Back to dashboard',
      loadingAria: 'Loading air quality data',
      loadingUpdated: 'Loading update time…',
      updatedAt: (ts) => `Updated at ${ts} (Vietnam time)`,
      updatedUnknown: 'Update time unavailable',
      staleBanner: 'Data has not been updated for more than 2 hours — readings may be outdated.',
      retryBtn: 'Retry',
      fetchErrorHttp: (status) => `Could not load air quality data (HTTP ${status}). Please retry.`,
      fetchErrorNetwork: 'Network error while loading air quality data. Please check your connection and retry.',
      fetchErrorInvalid: 'Received invalid data format or unsupported schema version.',
      heroKicker: 'Air quality right now',
      heroAvg7dLabel: '7-day avg PM2.5',
      heroDeltaWorse: (diff, avg) => `Worse than usual: +${diff} AQI above the 7-day average (${avg}).`,
      heroDeltaBetter: (diff, avg) => `Better than usual: ${diff} AQI below the 7-day average (${avg}).`,
      heroDeltaSame: (avg) => `Near usual levels (7-day average is ${avg} AQI).`,
      heroDeltaUnavailable: 'Not enough 7-day data to compare with usual levels.',
      heroScaleAria: (city, val, cat) => `${city} US AQI position: ${val} (${cat}) on a 0 to 300+ scale`,
      citiesSectionTitle: 'Current status by city',
      citiesSectionHint: 'Select a city to inspect its 7-day trend and peak pollution hours below.',
      chartsSectionAria: 'Trend and peak hours charts',
      cityStaleBadge: 'Stale data',
      citySelectedBadge: 'Selected',
      dataHourPrefix: 'Observed: ',
      noDataTime: 'No timestamp',
      noDataShort: 'No data yet',
      trendTitleSingle: (city) => `7-day US AQI trend — ${city}`,
      trendTitleCompare: '7-day US AQI comparison (all 5 cities)',
      trendSubtitle: 'Local time (ICT, UTC+7)',
      compareAll: 'Compare all 5 cities',
      singleCityOnly: 'Selected city only',
      trendFootnote: 'Dashed guide lines mark US EPA thresholds: 50 (Good), 100 (Moderate), 150 (Unhealthy for Sensitive Groups), 200 (Unhealthy). Gaps indicate missing hours.',
      trendSummaryEmpty: 'Not enough 7-day time-series data available.',
      trendSummarySingle: (maxVal, maxTime, minVal, minTime, avgVal) =>
        `Peak ${maxVal} at ${maxTime}; lowest ${minVal} at ${minTime}; average ${avgVal}.`,
      trendSummaryCompare: (topCity, topVal, topTime, selCity, selVal) =>
        `Highest overall is ${topCity} (${topVal} at ${topTime}); ${selCity} peak is ${selVal}.`,
      trendAriaSingle: (city) => `Line chart of 7-day US AQI trend for ${city}`,
      trendAriaCompare: 'Line chart comparing 7-day US AQI trends across 5 cities',
      hourlyTitle: (city) => `Peak pollution hours (PM2.5) — ${city}`,
      hourlySubtitle: '7-day average by hour of day (00:00–23:00)',
      hourlyFootnote: 'The WHO 2021 line (15 µg/m³) is a guideline for the 24-hour mean, shown for reference only; a single hour above the line does not mean the whole day exceeds it.',
      hourlySummaryEmpty: 'Not enough hourly average data for this city.',
      hourlySummaryText: (peakHour, peakVal, lowHour, lowVal, overCount, validCount) =>
        `Peak hour ${peakHour} (avg ${peakVal} µg/m³), lowest ${lowHour} (avg ${lowVal} µg/m³). The WHO 15 µg/m³ guideline applies to the 24-hour mean — see days over WHO in the ranking.`,
      hourlyAria: (city) => `Bar chart of average PM2.5 by hour of day for ${city}`,
      hourlyLegendNormal: 'Hourly avg (µg/m³)',
      hourlyLegendPeak: 'Worst hour',
      whoLineLabel: 'WHO 24h: 15 µg/m³',
      rankingTitle: 'City ranking (past 7 days)',
      rankingSubtitle: 'Sorted by 7-day average PM2.5 descending. Select a city name to inspect its charts.',
      colRank: 'Rank',
      colCity: 'City',
      colAvgPm25: '7-day avg PM2.5',
      colDaysOverWho: 'Days over WHO 24h',
      daysOverWhoValue: (days, total) => `${days}/${total} days over WHO`,
      footerSource: (src) => `Data source: ${src}.`,
      footerSourceDefault: 'Data source: Open-Meteo Air Quality API (CAMS model data).',
      footerDisclaimer: 'Note: This uses atmospheric model data (CAMS), not direct ground-station measurements. Figures are for environmental reference only and are not medical advice.',
      aboutHeading: 'About & Methodology',
      aboutIntro1: 'This site is a student AWS workshop project built under the First Cloud AI Journey (FCAJ) program. It provides a fast, mobile-friendly public view of air quality across 5 major Vietnamese cities.',
      aboutIntro2: 'A serverless pipeline on AWS collects hourly data, computes US AQI, PM2.5 and PM10 metrics, tracks 7-day trends, and highlights the most polluted hours of the day.',
      workshopReportLink: 'Workshop report',
      archHeading: 'How the pipeline works',
      archDiagramAria: 'AWS data flow diagram: Open-Meteo to Lambda, S3, Athena, CloudFront, and CloudWatch with SNS',
      pipe1Title: 'Hourly automated ingestion (AWS Lambda)',
      pipe1Desc: 'Every hour, an AWS Lambda function queries the Open-Meteo Air Quality API for 5 cities and computes US AQI and 7-day summaries.',
      pipe2Title: 'Storage & analysis (Amazon S3 & Athena)',
      pipe2Desc: 'Historical records are archived in Amazon S3 and queried with Amazon Athena for longer-term environmental analysis.',
      pipe3Title: 'Secure static delivery (Amazon CloudFront)',
      pipe3Desc: 'The static site and dashboard.json are served over HTTPS via Amazon CloudFront from a private S3 bucket with a strict Content-Security-Policy.',
      pipe4Title: 'Monitoring & alerts (CloudWatch & SNS)',
      pipe4Desc: 'Amazon CloudWatch monitors pipeline health and sends email notifications via Amazon SNS if an ingestion run fails.',
      limitsHeading: 'Data limitations',
      limit1: 'Values come from atmospheric model output (Copernicus Atmosphere Monitoring Service — CAMS) via Open-Meteo, not official ground monitoring stations.',
      limit2: 'Gridded model estimates represent regional averages and can differ from street-level monitors or official station readings.',
      limit3: 'All figures are provided for public reference and educational purposes only, not as official advisories or medical advice.',
      aqiScaleHeading: 'US AQI Category Reference',
      colRange: 'US AQI Range',
      colLevel: 'Category',
      colAdvice: 'Health Advice'
    }
  };

  const state = {
    lang: readStoredLang(),
    data: null,
    selectedCityId: null,
    compareAll: false,
    lastFetchAt: 0,
    lastErrorKey: null,
    lastErrorStatus: null,
    trendChart: null,
    hourlyChart: null
  };

  function readStoredLang() {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' || saved === 'vi' ? saved : 'vi';
    } catch {
      return 'vi';
    }
  }

  function writeStoredLang(lang) {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures in private browsing or restricted contexts.
    }
  }

  function t(key, ...args) {
    const dict = STRINGS[state.lang] || STRINGS.vi;
    const entry = dict[key];
    if (typeof entry === 'function') {
      return entry(...args);
    }
    return entry !== undefined ? entry : key;
  }

  function formatNumber(val, decimals = 0) {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return '—';
    }
    const locale = state.lang === 'en' ? 'en-US' : 'vi-VN';
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(val);
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function parseIsoUtcMs(isoStr) {
    if (typeof isoStr !== 'string' || !isoStr.trim()) {
      return null;
    }
    const ms = Date.parse(isoStr);
    return Number.isFinite(ms) ? ms : null;
  }

  function formatUtcToVietnamTime(ms) {
    if (!Number.isFinite(ms)) {
      return null;
    }
    const vn = new Date(ms + 7 * 60 * 60 * 1000);
    const hh = pad2(vn.getUTCHours());
    const mm = pad2(vn.getUTCMinutes());
    const dd = pad2(vn.getUTCDate());
    const mo = pad2(vn.getUTCMonth() + 1);
    const yyyy = vn.getUTCFullYear();
    return `${hh}:${mm} ${dd}/${mo}/${yyyy}`;
  }

  function parseLocalIso(ts) {
    if (typeof ts !== 'string') {
      return null;
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(ts.trim());
    if (!match) {
      return null;
    }
    return {
      year: match[1],
      month: match[2],
      day: match[3],
      hour: match[4],
      minute: match[5]
    };
  }

  function formatLocalShort(ts) {
    const p = parseLocalIso(ts);
    if (!p) {
      return '—';
    }
    return `${p.hour}:${p.minute} ${p.day}/${p.month}`;
  }

  function formatLocalTick(ts) {
    const p = parseLocalIso(ts);
    if (!p) {
      return ts || '';
    }
    if (p.hour === '00' && p.minute === '00') {
      return `${p.day}/${p.month}`;
    }
    return `${p.day}/${p.month} ${p.hour}h`;
  }

  function resolveCategory(latest) {
    if (!latest || typeof latest !== 'object') {
      return 'unknown';
    }
    if (typeof latest.category === 'string' && Object.prototype.hasOwnProperty.call(AQI_META, latest.category)) {
      return latest.category;
    }
    const aqi = latest.usAqi;
    if (typeof aqi !== 'number' || !Number.isFinite(aqi)) {
      return 'unknown';
    }
    if (aqi <= 50) return 'good';
    if (aqi <= 100) return 'moderate';
    if (aqi <= 150) return 'usg';
    if (aqi <= 200) return 'unhealthy';
    if (aqi <= 300) return 'very_unhealthy';
    return 'hazardous';
  }

  function getCategoryText(categoryKey) {
    const meta = AQI_META[categoryKey] || AQI_META.unknown;
    return {
      label: state.lang === 'en' ? meta.enLabel : meta.viLabel,
      advice: state.lang === 'en' ? meta.enAdvice : meta.viAdvice,
      shortAdvice: state.lang === 'en' ? meta.enShortAdvice : meta.viShortAdvice
    };
  }

  function getCityName(city) {
    if (!city) return '—';
    if (state.lang === 'en') {
      return city.nameEn || city.name || city.city || '—';
    }
    return city.name || city.nameEn || city.city || '—';
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = text;
    }
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        node.setAttribute(k, String(v));
      });
    }
    return node;
  }

  function validateDashboardData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }
    if (raw.schemaVersion !== 1) {
      return null;
    }
    if (!Array.isArray(raw.cities) || raw.cities.length === 0) {
      return null;
    }

    const cities = raw.cities
      .filter((c) => c && typeof c === 'object')
      .map((c, idx) => ({
        city: typeof c.city === 'string' && c.city ? c.city : `city-${idx}`,
        name: typeof c.name === 'string' ? c.name : '',
        nameEn: typeof c.nameEn === 'string' ? c.nameEn : '',
        stale: Boolean(c.stale),
        updatedAt: typeof c.updatedAt === 'string' ? c.updatedAt : null,
        latest: c.latest && typeof c.latest === 'object' ? c.latest : null,
        series: Array.isArray(c.series) ? c.series : [],
        hourlyAvgPm25: Array.isArray(c.hourlyAvgPm25) ? c.hourlyAvgPm25 : [],
        avgPm25: typeof c.avgPm25 === 'number' && Number.isFinite(c.avgPm25) ? c.avgPm25 : null,
        daysOverWho24h: typeof c.daysOverWho24h === 'number' && Number.isFinite(c.daysOverWho24h) ? c.daysOverWho24h : null
      }));

    if (cities.length === 0) {
      return null;
    }

    return {
      schemaVersion: 1,
      generatedAt: typeof raw.generatedAt === 'string' ? raw.generatedAt : null,
      source: typeof raw.source === 'string' && raw.source.trim() ? raw.source.trim() : null,
      windowDays: typeof raw.windowDays === 'number' && Number.isFinite(raw.windowDays) && raw.windowDays > 0 ? raw.windowDays : 7,
      cities
    };
  }

  function applyStaticI18n() {
    document.documentElement.lang = state.lang;
    const page = document.body.getAttribute('data-page');
    document.title = page === 'about' ? t('aboutPageTitle') : t('dashboardPageTitle');

    const btnVi = document.getElementById('lang-vi');
    const btnEn = document.getElementById('lang-en');
    if (btnVi && btnEn) {
      btnVi.setAttribute('aria-pressed', state.lang === 'vi' ? 'true' : 'false');
      btnEn.setAttribute('aria-pressed', state.lang === 'en' ? 'true' : 'false');
    }

    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (key) {
        node.textContent = t(key);
      }
    });

    document.querySelectorAll('[data-i18n-aria-label]').forEach((node) => {
      const key = node.getAttribute('data-i18n-aria-label');
      if (key) {
        node.setAttribute('aria-label', t(key));
      }
    });

    document.querySelectorAll('[data-aqi-label]').forEach((node) => {
      const cat = node.getAttribute('data-aqi-label');
      if (cat && AQI_META[cat]) {
        node.textContent = getCategoryText(cat).label;
      }
    });

    document.querySelectorAll('[data-aqi-advice]').forEach((node) => {
      const cat = node.getAttribute('data-aqi-advice');
      if (cat && AQI_META[cat]) {
        node.textContent = getCategoryText(cat).advice;
      }
    });
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function updateHeaderAndStaleBanner() {
    const updatedEl = document.getElementById('last-updated');
    const staleEl = document.getElementById('stale-banner');
    if (!updatedEl || !staleEl) return;

    if (!state.data) {
      updatedEl.textContent = state.lastErrorKey ? t('updatedUnknown') : t('loadingUpdated');
      staleEl.classList.add('is-hidden');
      return;
    }

    const genMs = parseIsoUtcMs(state.data.generatedAt);
    const formatted = formatUtcToVietnamTime(genMs);
    updatedEl.textContent = formatted ? t('updatedAt', formatted) : t('updatedUnknown');

    const isStale = genMs === null || (Date.now() - genMs > STALE_THRESHOLD_MS);
    staleEl.classList.toggle('is-hidden', !isStale);
  }

  function showErrorState(errorKey, status = null) {
    state.lastErrorKey = errorKey;
    state.lastErrorStatus = status;

    const loadingEl = document.getElementById('loading-state');
    const contentEl = document.getElementById('dashboard-content');
    const errorEl = document.getElementById('error-banner');
    const errorMsgEl = document.getElementById('error-message');

    if (loadingEl) {
      loadingEl.setAttribute('aria-busy', 'false');
      loadingEl.classList.add('is-hidden');
    }
    if (!state.data && contentEl) {
      contentEl.classList.add('is-hidden');
    }
    if (errorMsgEl) {
      errorMsgEl.textContent = status !== null ? t(errorKey, status) : t(errorKey);
    }
    if (errorEl) {
      errorEl.classList.remove('is-hidden');
    }
    updateHeaderAndStaleBanner();
  }

  function clearErrorState() {
    state.lastErrorKey = null;
    state.lastErrorStatus = null;
    const errorEl = document.getElementById('error-banner');
    if (errorEl) {
      errorEl.classList.add('is-hidden');
    }
  }

  function getSelectedCity() {
    if (!state.data || !state.data.cities.length) return null;
    const found = state.data.cities.find((c) => c.city === state.selectedCityId);
    return found || state.data.cities[0];
  }

  function selectCity(cityId) {
    if (!state.data) return;
    if (state.selectedCityId === cityId) return;
    state.selectedCityId = cityId;
    renderDashboard();
  }

  function mapAqiToScaleX(aqi) {
    if (typeof aqi !== 'number' || !Number.isFinite(aqi)) return null;
    const v = Math.max(0, aqi);
    let rawX;
    if (v <= 50) rawX = (v / 50) * 100;
    else if (v <= 100) rawX = 100 + ((v - 50) / 50) * 100;
    else if (v <= 150) rawX = 200 + ((v - 100) / 50) * 100;
    else if (v <= 200) rawX = 300 + ((v - 150) / 50) * 100;
    else if (v <= 300) rawX = 400 + ((v - 200) / 100) * 100;
    else rawX = 500 + Math.min(100, ((v - 300) / 100) * 100);
    return Math.max(8, Math.min(592, Math.round(rawX)));
  }

  function buildHeroScaleSvg(aqiValue, cityName, categoryLabel) {
    const svg = svgEl('svg', {
      class: 'aqi-scale-svg',
      viewBox: '0 0 600 42',
      role: 'img',
      'aria-label': t(
        'heroScaleAria',
        cityName,
        typeof aqiValue === 'number' && Number.isFinite(aqiValue) ? formatNumber(aqiValue, 0) : '—',
        categoryLabel
      )
    });

    AQI_SCALE_TIERS.forEach((tier, idx) => {
      const x = idx * 100;
      const w = idx === AQI_SCALE_TIERS.length - 1 ? 100 : 98;
      svg.appendChild(svgEl('rect', {
        class: `aqi-scale-svg__seg aqi-scale-svg__seg--${tier.key}`,
        x,
        y: 12,
        width: w,
        height: 10,
        rx: 2
      }));

      const tickText = svgEl('text', {
        class: 'aqi-scale-svg__tick',
        x: idx === 0 ? 0 : x,
        y: 38,
        'text-anchor': idx === 0 ? 'start' : 'middle'
      });
      tickText.textContent = tier.tick;
      svg.appendChild(tickText);
    });

    const markerX = mapAqiToScaleX(aqiValue);
    if (markerX !== null) {
      svg.appendChild(svgEl('circle', {
        class: 'aqi-scale-svg__marker',
        cx: markerX,
        cy: 17,
        r: 7.5
      }));
      svg.appendChild(svgEl('circle', {
        class: 'aqi-scale-svg__marker-dot',
        cx: markerX,
        cy: 17,
        r: 2.5
      }));
    }

    return svg;
  }

  function renderHero() {
    const heroEl = document.getElementById('city-hero');
    const nameEl = document.getElementById('hero-city-name');
    const observedEl = document.getElementById('hero-observed');
    const aqiEl = document.getElementById('hero-aqi');
    const catEl = document.getElementById('hero-category');
    const deltaEl = document.getElementById('hero-delta');
    const adviceEl = document.getElementById('hero-advice');
    const scaleEl = document.getElementById('hero-scale');
    const pm25El = document.getElementById('hero-pm25');
    const pm10El = document.getElementById('hero-pm10');
    const avgPm25El = document.getElementById('hero-avg-pm25');
    if (!heroEl || !state.data) return;

    const selected = getSelectedCity();
    if (!selected) return;

    const latest = selected.latest;
    const category = resolveCategory(latest);
    const catText = getCategoryText(category);
    const cityName = getCityName(selected);
    const hasAqi = latest && typeof latest.usAqi === 'number' && Number.isFinite(latest.usAqi);

    heroEl.className = `hero hero--${category}`;
    if (nameEl) nameEl.textContent = cityName;

    if (observedEl) {
      const obsText = latest && latest.tsLocal
        ? `${t('dataHourPrefix')}${formatLocalShort(latest.tsLocal)}`
        : t('noDataTime');
      observedEl.textContent = selected.stale ? `${obsText} (${t('cityStaleBadge')})` : obsText;
    }

    if (aqiEl) aqiEl.textContent = hasAqi ? formatNumber(latest.usAqi, 0) : '—';

    if (catEl) {
      catEl.replaceChildren(
        el('span', 'aqi-swatch'),
        el('span', '', catText.label)
      );
      catEl.firstChild.setAttribute('aria-hidden', 'true');
    }

    if (deltaEl) {
      const stats = getSeriesStats(selected.series);
      deltaEl.className = 'hero__delta';
      if (hasAqi && stats && Number.isFinite(stats.avgVal)) {
        const diff = Math.round(latest.usAqi - stats.avgVal);
        const avgStr = formatNumber(stats.avgVal, 0);
        if (diff > 5) {
          deltaEl.classList.add('hero__delta--worse');
          deltaEl.textContent = t('heroDeltaWorse', formatNumber(diff, 0), avgStr);
        } else if (diff < -5) {
          deltaEl.classList.add('hero__delta--better');
          deltaEl.textContent = t('heroDeltaBetter', formatNumber(Math.abs(diff), 0), avgStr);
        } else {
          deltaEl.classList.add('hero__delta--same');
          deltaEl.textContent = t('heroDeltaSame', avgStr);
        }
      } else {
        deltaEl.classList.add('hero__delta--same');
        deltaEl.textContent = t('heroDeltaUnavailable');
      }
    }

    if (adviceEl) adviceEl.textContent = catText.advice;

    if (scaleEl) {
      scaleEl.replaceChildren(
        buildHeroScaleSvg(hasAqi ? latest.usAqi : null, cityName, catText.label)
      );
    }

    if (pm25El) {
      pm25El.textContent = latest && typeof latest.pm2_5 === 'number' && Number.isFinite(latest.pm2_5)
        ? `${formatNumber(latest.pm2_5, 1)} µg/m³`
        : '—';
    }
    if (pm10El) {
      pm10El.textContent = latest && typeof latest.pm10 === 'number' && Number.isFinite(latest.pm10)
        ? `${formatNumber(latest.pm10, 1)} µg/m³`
        : '—';
    }
    if (avgPm25El) {
      avgPm25El.textContent = selected.avgPm25 !== null
        ? `${formatNumber(selected.avgPm25, 1)} µg/m³`
        : '—';
    }
  }

  function renderCityCards() {
    const container = document.getElementById('city-cards');
    if (!container || !state.data) return;
    container.replaceChildren();

    const selected = getSelectedCity();

    state.data.cities.forEach((city) => {
      const isSelected = selected && selected.city === city.city;
      const latest = city.latest;
      const category = resolveCategory(latest);
      const catText = getCategoryText(category);
      const aqiVal = latest && typeof latest.usAqi === 'number' && Number.isFinite(latest.usAqi)
        ? formatNumber(latest.usAqi, 0)
        : '—';
      const pm25Val = latest && typeof latest.pm2_5 === 'number' && Number.isFinite(latest.pm2_5)
        ? `${formatNumber(latest.pm2_5, 1)} µg/m³`
        : '—';
      const pm10Val = latest && typeof latest.pm10 === 'number' && Number.isFinite(latest.pm10)
        ? `${formatNumber(latest.pm10, 1)} µg/m³`
        : '—';

      const card = el('button', `city-card city-card--${category}`);
      card.type = 'button';
      card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      card.addEventListener('click', () => selectCity(city.city));

      const top = el('div', 'city-card__top');
      top.appendChild(el('h3', 'city-card__name', getCityName(city)));

      const statusWrap = el('div', 'city-card__status');
      if (city.stale) {
        statusWrap.appendChild(el('span', 'city-card__stale', t('cityStaleBadge')));
      }
      if (isSelected) {
        statusWrap.appendChild(el('span', 'city-card__selected', t('citySelectedBadge')));
      }
      if (statusWrap.childNodes.length > 0) {
        top.appendChild(statusWrap);
      }
      card.appendChild(top);

      const aqiRow = el('div', 'city-card__aqi-row');
      aqiRow.appendChild(el('span', 'city-card__aqi', aqiVal));
      aqiRow.appendChild(el('span', 'city-card__unit', 'US AQI'));
      card.appendChild(aqiRow);

      const catRow = el('div', 'city-card__category');
      const swatch = el('span', 'aqi-swatch');
      swatch.setAttribute('aria-hidden', 'true');
      catRow.appendChild(swatch);
      catRow.appendChild(el('span', '', catText.label));
      card.appendChild(catRow);

      const scaleBar = el('div', 'city-card__scale');
      scaleBar.setAttribute('aria-hidden', 'true');
      AQI_SCALE_TIERS.forEach((tier) => {
        const segClass = tier.key === category
          ? `city-card__scale-seg city-card__scale-seg--active city-card__scale-seg--${tier.key}`
          : 'city-card__scale-seg';
        scaleBar.appendChild(el('span', segClass));
      });
      card.appendChild(scaleBar);

      const metrics = el('div', 'city-card__metrics');
      const pm25Item = el('div', 'city-card__metric');
      pm25Item.appendChild(el('span', 'city-card__metric-label', 'PM2.5'));
      pm25Item.appendChild(el('span', 'city-card__metric-val', pm25Val));
      metrics.appendChild(pm25Item);

      const pm10Item = el('div', 'city-card__metric');
      pm10Item.appendChild(el('span', 'city-card__metric-label', 'PM10'));
      pm10Item.appendChild(el('span', 'city-card__metric-val', pm10Val));
      metrics.appendChild(pm10Item);
      card.appendChild(metrics);

      const timeStr = latest && latest.tsLocal
        ? `${t('dataHourPrefix')}${formatLocalShort(latest.tsLocal)}`
        : t('noDataTime');
      card.appendChild(el('p', 'city-card__time', timeStr));

      card.appendChild(el('p', 'city-card__advice', catText.shortAdvice));

      container.appendChild(card);
    });
  }

  const aqiThresholdPlugin = {
    id: 'aqiThresholdLines',
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea || !scales || !scales.y) return;

      const thresholds = [
        { value: 50, color: '#15803D', text: '50' },
        { value: 100, color: '#A16207', text: '100' },
        { value: 150, color: '#C2410C', text: '150' },
        { value: 200, color: '#B91C1C', text: '200' },
        { value: 300, color: '#7A102B', text: '300' }
      ];

      ctx.save();
      ctx.font = '600 11px "Be Vietnam Pro", sans-serif';
      ctx.textBaseline = 'middle';

      thresholds.forEach((th) => {
        const y = scales.y.getPixelForValue(th.value);
        if (y < chartArea.top + 4 || y > chartArea.bottom - 4) {
          return;
        }

        ctx.beginPath();
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = th.color;
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right, y);
        ctx.stroke();

        const labelW = ctx.measureText(th.text).width + 10;
        const boxX = chartArea.right - labelW - 4;
        const boxY = y - 9;

        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(boxX, boxY, labelW, 18);
        ctx.fillStyle = th.color;
        ctx.fillText(th.text, boxX + 5, y);
      });

      ctx.restore();
    }
  };

  const whoReferenceLinePlugin = {
    id: 'whoReferenceLine',
    afterDatasetsDraw(chart, args, pluginOptions) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea || !scales || !scales.y) return;

      const y = scales.y.getPixelForValue(WHO_PM25_24H);
      if (y < chartArea.top || y > chartArea.bottom) {
        return;
      }

      const label = (pluginOptions && pluginOptions.label) || 'WHO 24h: 15 µg/m³';

      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#991B1B';
      ctx.moveTo(chartArea.left, y);
      ctx.lineTo(chartArea.right, y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
      const padX = 7;
      const textWidth = ctx.measureText(label).width;
      const boxW = textWidth + padX * 2;
      const boxH = 20;
      const boxX = chartArea.right - boxW - 4;
      const boxY = Math.max(chartArea.top + 2, y - boxH - 4);

      ctx.fillStyle = 'rgba(253, 236, 236, 0.95)';
      ctx.strokeStyle = '#C81E1E';
      ctx.lineWidth = 1;
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.fillStyle = '#691111';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, boxX + padX, boxY + boxH / 2);
      ctx.restore();
    }
  };

  function getSeriesStats(series) {
    let maxVal = -Infinity;
    let maxTime = null;
    let minVal = Infinity;
    let minTime = null;
    let sum = 0;
    let count = 0;

    series.forEach((pt) => {
      if (!pt || typeof pt.usAqi !== 'number' || !Number.isFinite(pt.usAqi)) {
        return;
      }
      const v = pt.usAqi;
      sum += v;
      count += 1;
      if (v > maxVal) {
        maxVal = v;
        maxTime = pt.t;
      }
      if (v < minVal) {
        minVal = v;
        minTime = pt.t;
      }
    });

    if (count === 0) {
      return null;
    }
    return {
      maxVal,
      maxTime,
      minVal,
      minTime,
      avgVal: sum / count
    };
  }

  function renderTrendChart() {
    const canvas = document.getElementById('trend-chart');
    const headingEl = document.getElementById('trend-heading');
    const summaryEl = document.getElementById('trend-summary');
    const toggleBtn = document.getElementById('compare-toggle');
    if (!canvas || !state.data) return;

    const selected = getSelectedCity();
    if (!selected) return;

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', state.compareAll ? 'true' : 'false');
      toggleBtn.textContent = state.compareAll ? t('singleCityOnly') : t('compareAll');
    }

    const displayedCities = state.compareAll ? state.data.cities : [selected];

    if (headingEl) {
      headingEl.textContent = state.compareAll
        ? t('trendTitleCompare')
        : t('trendTitleSingle', getCityName(selected));
    }

    canvas.setAttribute(
      'aria-label',
      state.compareAll ? t('trendAriaCompare') : t('trendAriaSingle', getCityName(selected))
    );

    const timeSet = new Set();
    displayedCities.forEach((city) => {
      city.series.forEach((pt) => {
        if (pt && typeof pt.t === 'string' && pt.t) {
          timeSet.add(pt.t);
        }
      });
    });
    const labels = Array.from(timeSet).sort();

    if (summaryEl) {
      if (state.compareAll) {
        let bestCity = null;
        let bestStats = null;
        state.data.cities.forEach((c) => {
          const st = getSeriesStats(c.series);
          if (st && (!bestStats || st.maxVal > bestStats.maxVal)) {
            bestStats = st;
            bestCity = c;
          }
        });
        const selStats = getSeriesStats(selected.series);
        if (bestStats && bestCity) {
          summaryEl.textContent = t(
            'trendSummaryCompare',
            getCityName(bestCity),
            formatNumber(bestStats.maxVal, 0),
            formatLocalShort(bestStats.maxTime),
            getCityName(selected),
            selStats ? formatNumber(selStats.maxVal, 0) : '—'
          );
        } else {
          summaryEl.textContent = t('trendSummaryEmpty');
        }
      } else {
        const stats = getSeriesStats(selected.series);
        if (stats) {
          summaryEl.textContent = t(
            'trendSummarySingle',
            formatNumber(stats.maxVal, 0),
            formatLocalShort(stats.maxTime),
            formatNumber(stats.minVal, 0),
            formatLocalShort(stats.minTime),
            formatNumber(stats.avgVal, 0)
          );
        } else {
          summaryEl.textContent = t('trendSummaryEmpty');
        }
      }
    }

    if (typeof window.Chart !== 'function') {
      return;
    }

    const datasets = displayedCities.map((city, idx) => {
      const valueByTime = new Map();
      city.series.forEach((pt) => {
        if (pt && typeof pt.t === 'string') {
          const v = typeof pt.usAqi === 'number' && Number.isFinite(pt.usAqi) ? pt.usAqi : null;
          valueByTime.set(pt.t, v);
        }
      });

      const color = state.compareAll
        ? (CITY_LINE_COLORS[city.city] || FALLBACK_LINE_COLORS[idx % FALLBACK_LINE_COLORS.length])
        : '#0F6B5E';

      const isSelectedCity = city.city === selected.city;

      return {
        label: getCityName(city),
        data: labels.map((ts) => (valueByTime.has(ts) ? valueByTime.get(ts) : null)),
        borderColor: color,
        backgroundColor: state.compareAll ? color : 'rgba(15, 107, 94, 0.10)',
        fill: !state.compareAll,
        borderWidth: state.compareAll && !isSelectedCity ? 2 : 2.5,
        pointRadius: labels.length <= 24 ? 3 : 0,
        pointHoverRadius: 5,
        spanGaps: false,
        tension: 0.2
      };
    });

    if (state.trendChart) {
      state.trendChart.destroy();
      state.trendChart = null;
    }

    const isNarrow = window.innerWidth < 640;

    state.trendChart = new window.Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion() ? false : { duration: 250 },
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            display: state.compareAll,
            position: 'bottom',
            labels: {
              usePointStyle: true,
              boxWidth: 10,
              color: '#14201B',
              font: { size: 12, family: '"Be Vietnam Pro", sans-serif' }
            }
          },
          tooltip: {
            callbacks: {
              title(items) {
                if (!items || !items.length) return '';
                return formatLocalShort(items[0].label);
              },
              label(ctx) {
                const v = ctx.parsed.y;
                const valStr = v === null || !Number.isFinite(v) ? '—' : formatNumber(v, 0);
                return `${ctx.dataset.label}: ${valStr} US AQI`;
              }
            }
          }
        },
        scales: {
          x: {
            type: 'category',
            grid: {
              display: false
            },
            ticks: {
              autoSkip: true,
              maxRotation: 0,
              maxTicksLimit: isNarrow ? 5 : 8,
              color: '#4A5B53',
              font: { size: 11, family: '"Be Vietnam Pro", sans-serif' },
              callback(value) {
                const raw = this.getLabelForValue(value);
                return formatLocalTick(raw);
              }
            }
          },
          y: {
            beginAtZero: true,
            suggestedMax: 160,
            grid: {
              color: '#DDE3DE'
            },
            ticks: {
              color: '#4A5B53',
              font: { size: 11, family: '"Be Vietnam Pro", sans-serif' },
              callback(value) {
                return formatNumber(value, 0);
              }
            }
          }
        }
      },
      plugins: [aqiThresholdPlugin]
    });
  }

  function renderHourlyChart() {
    const canvas = document.getElementById('hourly-chart');
    const headingEl = document.getElementById('hourly-heading');
    const summaryEl = document.getElementById('hourly-summary');
    if (!canvas || !state.data) return;

    const selected = getSelectedCity();
    if (!selected) return;

    if (headingEl) {
      headingEl.textContent = t('hourlyTitle', getCityName(selected));
    }
    canvas.setAttribute('aria-label', t('hourlyAria', getCityName(selected)));

    const hours = Array.from({ length: 24 }, (_, h) => `${pad2(h)}:00`);
    const values = hours.map((_, h) => {
      const raw = selected.hourlyAvgPm25[h];
      return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
    });

    let maxVal = -Infinity;
    let maxIdx = -1;
    let minVal = Infinity;
    let minIdx = -1;
    let overCount = 0;
    let validCount = 0;

    values.forEach((v, idx) => {
      if (v === null) return;
      validCount += 1;
      if (v > WHO_PM25_24H) overCount += 1;
      if (v > maxVal) {
        maxVal = v;
        maxIdx = idx;
      }
      if (v < minVal) {
        minVal = v;
        minIdx = idx;
      }
    });

    if (summaryEl) {
      if (validCount === 0) {
        summaryEl.textContent = t('hourlySummaryEmpty');
      } else {
        summaryEl.textContent = t(
          'hourlySummaryText',
          hours[maxIdx],
          formatNumber(maxVal, 1),
          hours[minIdx],
          formatNumber(minVal, 1),
          formatNumber(overCount, 0),
          formatNumber(validCount, 0)
        );
      }
    }

    if (typeof window.Chart !== 'function') {
      return;
    }

    const barColors = values.map((_, idx) => (idx === maxIdx ? '#C81E1E' : 'rgba(15, 107, 94, 0.72)'));
    const barBorders = values.map((_, idx) => (idx === maxIdx ? '#691111' : '#0F6B5E'));

    if (state.hourlyChart) {
      state.hourlyChart.destroy();
      state.hourlyChart = null;
    }

    state.hourlyChart = new window.Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: hours,
        datasets: [
          {
            label: t('hourlyLegendNormal'),
            data: values,
            backgroundColor: barColors,
            borderColor: barBorders,
            borderWidth: 1,
            borderRadius: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion() ? false : { duration: 250 },
        plugins: {
          legend: {
            display: false
          },
          whoReferenceLine: {
            label: t('whoLineLabel')
          },
          tooltip: {
            callbacks: {
              title(items) {
                if (!items || !items.length) return '';
                const idx = items[0].dataIndex;
                const base = items[0].label;
                return idx === maxIdx ? `${base} — ${t('hourlyLegendPeak')}` : base;
              },
              label(ctx) {
                const v = ctx.parsed.y;
                if (v === null || !Number.isFinite(v)) {
                  return `${t('hourlyLegendNormal')}: —`;
                }
                return `${formatNumber(v, 1)} µg/m³`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              autoSkip: true,
              maxRotation: 0,
              maxTicksLimit: 8,
              color: '#4A5B53',
              font: { size: 11, family: '"Be Vietnam Pro", sans-serif' },
              callback(value, index) {
                const lbl = this.getLabelForValue(value);
                return index % 3 === 0 ? lbl.slice(0, 2) + 'h' : '';
              }
            }
          },
          y: {
            beginAtZero: true,
            suggestedMax: 22,
            grid: {
              color: '#DDE3DE'
            },
            ticks: {
              color: '#4A5B53',
              font: { size: 11, family: '"Be Vietnam Pro", sans-serif' },
              callback(value) {
                return formatNumber(value, 0);
              }
            }
          }
        }
      },
      plugins: [whoReferenceLinePlugin]
    });
  }

  function renderRankingTable() {
    const tbody = document.getElementById('ranking-body');
    if (!tbody || !state.data) return;
    tbody.replaceChildren();

    const selected = getSelectedCity();
    const windowDays = state.data.windowDays || 7;

    const sorted = [...state.data.cities].sort((a, b) => {
      const aVal = a.avgPm25;
      const bVal = b.avgPm25;
      if (aVal === null && bVal === null) return 0;
      if (aVal === null) return 1;
      if (bVal === null) return -1;
      return bVal - aVal;
    });

    sorted.forEach((city, idx) => {
      const isSelected = selected && selected.city === city.city;
      const tr = el('tr', isSelected ? 'ranking-row--selected' : '');

      const rankTd = el('td');
      const rankNum = el('span', idx === 0 && city.avgPm25 !== null ? 'rank-num rank-num--top' : 'rank-num', formatNumber(idx + 1, 0));
      rankTd.appendChild(rankNum);
      tr.appendChild(rankTd);

      const cityTd = el('td');
      const cityBtn = el('button', 'table-city-btn', getCityName(city));
      cityBtn.type = 'button';
      cityBtn.addEventListener('click', () => {
        selectCity(city.city);
        const heroEl = document.getElementById('city-hero') || document.getElementById('trend-heading');
        if (heroEl && typeof heroEl.scrollIntoView === 'function') {
          heroEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
        }
      });
      cityTd.appendChild(cityBtn);
      tr.appendChild(cityTd);

      const pm25Td = el('td');
      pm25Td.textContent = city.avgPm25 !== null ? `${formatNumber(city.avgPm25, 1)} µg/m³` : '—';
      tr.appendChild(pm25Td);

      const whoTd = el('td');
      if (city.daysOverWho24h !== null) {
        const isHigh = city.daysOverWho24h >= Math.ceil(windowDays * 0.7);
        const wrap = el('span', isHigh ? 'who-days who-days--high' : 'who-days');
        const bar = el('span', 'who-days__bar');
        bar.setAttribute('aria-hidden', 'true');
        for (let d = 0; d < windowDays; d += 1) {
          let segClass = 'who-days__seg';
          if (d < city.daysOverWho24h) {
            segClass += isHigh ? ' who-days__seg--high' : ' who-days__seg--filled';
          }
          bar.appendChild(el('span', segClass));
        }
        wrap.appendChild(bar);
        wrap.appendChild(el('span', '', t('daysOverWhoValue', formatNumber(city.daysOverWho24h, 0), formatNumber(windowDays, 0))));
        whoTd.appendChild(wrap);
      } else {
        whoTd.textContent = '—';
      }
      tr.appendChild(whoTd);

      tbody.appendChild(tr);
    });
  }

  function renderFooterSource() {
    const sourceEl = document.getElementById('footer-source');
    if (!sourceEl) return;
    if (state.data && state.data.source) {
      sourceEl.textContent = t('footerSource', state.data.source);
    } else {
      sourceEl.textContent = t('footerSourceDefault');
    }
  }

  function renderDashboard() {
    const loadingEl = document.getElementById('loading-state');
    const contentEl = document.getElementById('dashboard-content');

    updateHeaderAndStaleBanner();
    renderFooterSource();

    if (!state.data) {
      return;
    }

    if (loadingEl) {
      loadingEl.setAttribute('aria-busy', 'false');
      loadingEl.classList.add('is-hidden');
    }
    if (contentEl) contentEl.classList.remove('is-hidden');

    renderHero();
    renderCityCards();
    renderTrendChart();
    renderHourlyChart();
    renderRankingTable();
  }

  async function fetchDashboard() {
    let response;
    try {
      response = await window.fetch(DATA_URL, {
        headers: { Accept: 'application/json' }
      });
    } catch {
      showErrorState('fetchErrorNetwork');
      return;
    }

    if (!response.ok) {
      showErrorState('fetchErrorHttp', response.status);
      return;
    }

    let rawJson;
    try {
      rawJson = await response.json();
    } catch {
      showErrorState('fetchErrorInvalid');
      return;
    }

    const validated = validateDashboardData(rawJson);
    if (!validated) {
      showErrorState('fetchErrorInvalid');
      return;
    }

    state.data = validated;
    state.lastFetchAt = Date.now();
    if (!state.selectedCityId || !validated.cities.some((c) => c.city === state.selectedCityId)) {
      state.selectedCityId = validated.cities[0].city;
    }

    clearErrorState();
    renderDashboard();
  }

  function setLanguage(lang) {
    if (lang !== 'vi' && lang !== 'en') return;
    if (state.lang === lang) return;
    state.lang = lang;
    writeStoredLang(lang);
    applyStaticI18n();

    if (state.lastErrorKey) {
      const errorMsgEl = document.getElementById('error-message');
      if (errorMsgEl) {
        errorMsgEl.textContent = state.lastErrorStatus !== null
          ? t(state.lastErrorKey, state.lastErrorStatus)
          : t(state.lastErrorKey);
      }
    }

    if (document.body.getAttribute('data-page') === 'dashboard') {
      renderDashboard();
    }
  }

  function init() {
    applyStaticI18n();

    const btnVi = document.getElementById('lang-vi');
    const btnEn = document.getElementById('lang-en');
    if (btnVi) btnVi.addEventListener('click', () => setLanguage('vi'));
    if (btnEn) btnEn.addEventListener('click', () => setLanguage('en'));

    if (document.body.getAttribute('data-page') !== 'dashboard') {
      return;
    }

    const retryBtn = document.getElementById('retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        clearErrorState();
        if (!state.data) {
          const loadingEl = document.getElementById('loading-state');
          if (loadingEl) {
            loadingEl.setAttribute('aria-busy', 'true');
            loadingEl.classList.remove('is-hidden');
          }
        }
        fetchDashboard();
      });
    }

    const compareBtn = document.getElementById('compare-toggle');
    if (compareBtn) {
      compareBtn.addEventListener('click', () => {
        state.compareAll = !state.compareAll;
        renderTrendChart();
      });
    }

    fetchDashboard();

    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchDashboard();
      }
    }, REFRESH_INTERVAL_MS);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        updateHeaderAndStaleBanner();
        if (Date.now() - state.lastFetchAt >= REFRESH_INTERVAL_MS) {
          fetchDashboard();
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
