import {
  aqiCategory, buildHistory, filterLocations, HOUR_MS, limitHistoryHours,
  localHourLabel, normalizeDashboard, rankLocations, summarizeOverview,
} from './dashboard-data.js';
import { createCityLocator } from './city-locator.js';

(() => {
  'use strict';

  const DATA_URL = 'data/dashboard.json';
  const LANG_STORAGE_KEY = 'vn-aqi-lang';
  const STALE_THRESHOLD_MS = 2 * 60 * 60 * 1000;
  const REFRESH_INTERVAL_MS = 10 * 60 * 1000;
  const WHO_PM25_24H = 15;
  const RANKING_COLLAPSED_COUNT = 10;
  const SPARSE_HOURLY_THRESHOLD = 6;
  const compactTrendViewport = window.matchMedia('(max-width: 639px)');

  const AQI_SCALE_TIERS = [
    { key: 'good', tick: '0' },
    { key: 'moderate', tick: '50' },
    { key: 'usg', tick: '100' },
    { key: 'unhealthy', tick: '150' },
    { key: 'very_unhealthy', tick: '200' },
    { key: 'hazardous', tick: '300+' }
  ];

  const MIX_ORDER = ['good', 'moderate', 'usg', 'unhealthy', 'very_unhealthy', 'hazardous', 'stale', 'unknown'];

  // Colours shared by the canvas-drawn charts; CSS owns everything else.
  const THEME = {
    font: 'system-ui, sans-serif',
    ink: '#0B1B2E',
    muted: '#56657A',
    grid: 'rgba(15, 35, 64, 0.07)',
    axis: 'rgba(15, 35, 64, 0.16)',
    halo: 'rgba(255, 255, 255, 0.92)',
    primary: '#0284C7',
    compare: '#C026D3',
    bar: '#7DD3FC',
    barTop: '#0EA5E9',
    peak: '#F97316',
    peakTop: '#EA580C',
    who: '#BE123C',
    thresholds: { good: '#16A34A', moderate: '#CA8A04', usg: '#EA580C', unhealthy: '#DC2626', very_unhealthy: '#9333EA' }
  };

  const AQI_META = {
    good: {
      viLabel: 'Tốt',
      enLabel: 'Good',
      viAdvice: 'Chất lượng không khí tốt, phù hợp cho mọi hoạt động ngoài trời.',
      enAdvice: 'Air quality is good; suitable for all outdoor activities.'
    },
    moderate: {
      viLabel: 'Trung bình',
      enLabel: 'Moderate',
      viAdvice: 'Chất lượng chấp nhận được; người quá nhạy cảm nên theo dõi nếu vận động mạnh.',
      enAdvice: 'Acceptable air quality; unusually sensitive people should monitor symptoms during heavy exertion.'
    },
    usg: {
      viLabel: 'Kém cho nhóm nhạy cảm',
      enLabel: 'Unhealthy for Sensitive Groups',
      viAdvice: 'Người mắc bệnh hô hấp, trẻ em và người cao tuổi nên hạn chế vận động kéo dài ngoài trời.',
      enAdvice: 'People with asthma, children and the elderly should limit prolonged outdoor exertion.'
    },
    unhealthy: {
      viLabel: 'Kém',
      enLabel: 'Unhealthy',
      viAdvice: 'Mọi người nên giảm hoạt động ngoài trời kéo dài; nhóm nhạy cảm nên ở trong nhà.',
      enAdvice: 'Everyone should reduce prolonged outdoor exertion; sensitive groups should stay indoors.'
    },
    very_unhealthy: {
      viLabel: 'Rất kém',
      enLabel: 'Very Unhealthy',
      viAdvice: 'Cảnh báo sức khỏe: tránh các hoạt động ngoài trời, đóng cửa sổ và cân nhắc máy lọc không khí.',
      enAdvice: 'Health alert: avoid outdoor activities, keep windows closed and consider air filtration.'
    },
    hazardous: {
      viLabel: 'Nguy hại',
      enLabel: 'Hazardous',
      viAdvice: 'Nguy hại khẩn cấp: ở trong nhà, tránh mọi gắng sức ngoài trời và theo dõi khuyến cáo y tế.',
      enAdvice: 'Health emergency: stay indoors, avoid all outdoor exertion and follow public-health guidance.'
    },
    unknown: {
      viLabel: 'Chưa có dữ liệu',
      enLabel: 'No data yet',
      viAdvice: 'Chưa có khuyến cáo do thiếu dữ liệu hiện tại.',
      enAdvice: 'No health advice available while current data is missing.'
    }
  };

  const STRINGS = {
    vi: {
      dashboardPageTitle: 'Chất lượng không khí Việt Nam',
      aboutPageTitle: 'Giới thiệu & Phương pháp — Chất lượng không khí Việt Nam',
      skipToContent: 'Chuyển đến nội dung chính',
      siteTitle: 'Chất lượng không khí Việt Nam',
      siteMark: 'Không khí Việt Nam',
      dashboardNav: 'Bảng tin',
      cityNav: 'Tỉnh, thành',
      historyNav: 'Xu hướng',
      methodNav: 'Phương pháp',
      dashboardSummary: 'Theo dõi US AQI và bụi mịn tại một điểm đại diện ở mỗi tỉnh, thành từ mô hình khí quyển CAMS.',
      dataSourceLine: 'Dữ liệu mô hình khí quyển CAMS từ Open-Meteo',
      chartsLoading: 'Đang tải biểu đồ…',
      chartsFailed: 'Không tải được biểu đồ. Bạn vẫn có thể xem số liệu theo giờ bên dưới.',
      statusLoading: 'Đang tải',
      statusFresh: 'Đã cập nhật',
      statusStale: 'Dữ liệu cũ',
      statusPartial: 'Thiếu một phần dữ liệu',
      statusEmpty: 'Chưa có dữ liệu',
      statusError: 'Lỗi tải dữ liệu',
      statusCached: 'Đang xem bản tải trước',
      statusFixture: 'Dữ liệu mẫu',
      statusPreview: 'Xem thử tại máy',
      partialBanner: 'Một số địa phương hoặc chỉ số chưa có dữ liệu mới. Dấu — thể hiện giá trị chưa có.',
      unknownFreshness: 'Chưa xác minh được thời điểm cập nhật của dữ liệu.',
      emptyTitle: 'Chưa có dữ liệu để hiển thị',
      emptyMessage: 'Nguồn dữ liệu chưa trả về chỉ số hợp lệ cho các địa phương. Hãy thử lại sau.',
      mapTitle: 'Bản đồ 34 điểm theo dõi',
      mapHint: 'Mỗi chấm là một điểm đại diện theo mức US AQI. Chọn điểm trên bản đồ hoặc ở bảng bên dưới.',
      mapCredit: 'Đất liền từ Natural Earth; sơ đồ vị trí gồm quần đảo Hoàng Sa và Trường Sa.',
      mapHoangSa: 'QĐ. Hoàng Sa',
      mapTruongSa: 'QĐ. Trường Sa',
      historyInspect: 'Xem từng mốc giờ',
      historyMissing: 'Thiếu bản ghi',
      historyNull: 'Chưa có AQI',
      aboutTocLabel: 'Mục lục trang',
      mainNavLabel: 'Điều hướng chính',
      langSwitchLabel: 'Chọn ngôn ngữ',
      aboutLink: 'Giới thiệu & Phương pháp',
      backToDashboard: 'Quay lại bảng tin',
      archJumpLink: 'Xem kiến trúc AWS',
      aqiScaleJumpLink: 'Bảng US AQI',
      loadingAria: 'Đang tải dữ liệu',
      loadingUpdated: 'Đang tải thời gian cập nhật…',
      updatedAt: (ts) => `Cập nhật lúc ${ts} (giờ Việt Nam)`,
      updatedUnknown: 'Chưa xác định thời gian cập nhật',
      staleDataExplanation: 'Dữ liệu chưa được cập nhật hơn 2 giờ — số liệu có thể đã cũ.',
      freshnessMore: 'Xem thêm',
      freshnessLess: 'Thu gọn',
      retryBtn: 'Thử lại',
      fetchErrorHttp: (status) => `Không thể tải dữ liệu (mã lỗi ${status}). Vui lòng thử lại.`,
      fetchErrorNetwork: 'Không thể kết nối để tải dữ liệu. Vui lòng kiểm tra mạng và thử lại.',
      fetchErrorInvalid: 'Dữ liệu trả về không hợp lệ hoặc sai phiên bản schema.',
      heroChooseLocation: 'Đổi tỉnh, thành',
      heroViewTrend: 'Xem xu hướng',
      heroAvg7dLabel: 'PM2.5 TB trong kỳ',
      heroDeltaWorse: (diff, avg) => `Cao hơn trung bình trong kỳ ${diff} điểm AQI (TB ${avg}).`,
      heroDeltaBetter: (diff, avg) => `Thấp hơn trung bình trong kỳ ${diff} điểm AQI (TB ${avg}).`,
      heroDeltaSame: (avg) => `Gần mức trung bình trong kỳ (${avg} AQI).`,
      heroDeltaUnavailable: 'Chưa đủ bản ghi để so sánh với mức trung bình.',
      heroScaleAria: (city, val, cat) => `Thước đo US AQI của ${city}: ${val} (${cat}) trên thang từ 0 đến 300+`,
      heroAqiAria: (val, cat) => `Chỉ số US AQI: ${val}, mức ${cat}`,
      locationsTitle: 'Hiện trạng 34 tỉnh, thành',
      locationsHint: 'Chọn một địa phương để xem chi tiết, khuyến cáo sức khỏe và xu hướng theo giờ.',
      nationalSummaryPrefix: (avail, total) => `${avail}/${total} địa phương có AQI khả dụng`,
      nationalHighestLabel: 'cao nhất',
      heroBandAria: 'Chất lượng không khí',
      mixTitle: 'Phân bố theo mức US AQI',
      mixCount: (n) => `${n} nơi`,
      nationalLowestLabel: 'thấp nhất',
      locationSearch: 'Tìm tỉnh, thành hoặc điểm đại diện',
      searchClear: 'Xóa tìm kiếm',
      sortGroupLabel: 'Sắp xếp danh sách',
      sortLabel: 'Sắp xếp theo',
      sortByAqi: 'AQI hiện tại',
      sortByPm25: 'PM2.5 trong kỳ',
      sortByName: 'Tên A–Z',
      locationResults: (visible, total) => `Đang hiện ${visible}/${total} địa phương`,
      locationNoResults: 'Không tìm thấy địa phương phù hợp.',
      locationNoResultsHint: 'Không tìm thấy địa phương phù hợp. Hãy thử nhập tên tỉnh không dấu (ví dụ: ha noi, da nang) hoặc xóa bộ lọc.',
      locationShowAll: (count) => `Xem tất cả ${count} địa phương`,
      locationShowTop: 'Thu gọn về Top 10',
      locationPoint: (point) => `Điểm đại diện: ${point}`,
      compareLocation: 'So sánh với',
      chartsSectionAria: 'Biểu đồ xu hướng và giờ cao điểm',
      cityStaleBadge: 'Dữ liệu cũ',
      citySelectedBadge: 'Đang xem',
      dataHourPrefix: 'Mốc mô hình: ',
      noDataTime: 'Chưa có mốc thời gian',
      noDataShort: 'Chưa có dữ liệu',
      trendTitleSingle: (city) => `Xu hướng US AQI tại ${city}`,
      trendTitleCompare: 'So sánh US AQI theo giờ',
      trendSubtitle: 'Theo giờ địa phương (UTC+7)',
      trendWindowLabel: 'Khoảng thời gian',
      trend24Hours: '24 giờ',
      trend72Hours: '3 ngày',
      trendAllHours: 'Tất cả',
      compareAll: 'So sánh địa phương',
      singleCityOnly: 'Chỉ xem địa phương đã chọn',
      trendFootnote: 'Tối đa 168 bản ghi mỗi địa phương. Khoảng đứt là giờ thiếu bản ghi hoặc thiếu AQI. Đường chấm ngang đánh dấu các ngưỡng US EPA.',
      trendSummaryEmpty: 'Chưa có chỉ số AQI theo giờ để vẽ biểu đồ.',
      trendSingleReading: (city, val, time) => `${city} có một mốc dữ liệu, ${val} US AQI lúc ${time}. Cần từ hai mốc để vẽ xu hướng.`,
      trendSummarySingle: (maxVal, maxTime, minVal, minTime, avgVal) =>
        `Cao nhất ${maxVal} lúc ${maxTime}, thấp nhất ${minVal} lúc ${minTime} và trung bình ${avgVal}.`,
      trendSummaryCompare: (topCity, topVal, topTime, selCity, selVal) =>
        `${topCity} đạt mức cao nhất, ${topVal} US AQI lúc ${topTime}.${selVal === null ? '' : ` ${selCity} đạt đỉnh ${selVal} US AQI.`}`,
      trendAriaSingle: (city) => `Biểu đồ đường xu hướng US AQI của ${city}`,
      trendAriaCompare: 'Biểu đồ đường so sánh xu hướng US AQI của hai địa phương',
      hourlyTitle: (city) => `Giờ cao điểm ô nhiễm (PM2.5) tại ${city}`,
      hourlySubtitle: 'Trung bình theo giờ từ các bản ghi hiện có (00:00–23:00)',
      hourlyFootnote: 'Đường tham chiếu WHO 2021 (15 µg/m³) là khuyến cáo cho trung bình 24 giờ, chỉ hiển thị để tham khảo; một giờ riêng lẻ vượt đường này không có nghĩa là cả ngày vượt khuyến cáo.',
      hourlySummaryEmpty: 'Chưa có đủ dữ liệu trung bình theo giờ trong ngày.',
      hourlySparseNote: (count) => `Dữ liệu mới ghi nhận ${count}/24 khung giờ — chỉ hiển thị các giờ đã có số liệu.`,
      hourlySummaryText: (peakHour, peakVal, lowHour, lowVal) =>
        `Giờ cao điểm ${peakHour} (TB ${peakVal} µg/m³), thấp nhất ${lowHour} (TB ${lowVal} µg/m³). Mốc WHO 15 µg/m³ áp dụng cho trung bình 24 giờ — xem số ngày vượt ở bảng xếp hạng.`,
      hourlyAria: (city) => `Biểu đồ cột trung bình PM2.5 theo giờ trong ngày của ${city}`,
      hourlyLegendNormal: 'TB theo giờ (µg/m³)',
      hourlyLegendPeak: 'Giờ cao điểm nhất',
      whoLineLabel: 'WHO 24h: 15 µg/m³',
      colRank: 'Hạng',
      colCity: 'Tỉnh, thành',
      colCurrentAqi: 'US AQI hiện tại',
      colCurrentPm25: 'PM2.5 hiện tại',
      colAvgPm25: 'PM2.5 TB kỳ',
      colDaysOverWho: 'Ngày vượt WHO 24h',
      daysOverWhoValue: (days) => `${days} ngày`,
      mobilePm25Now: (val) => `PM2.5: ${val}`,
      mobileAvgPm25: (val) => `TB kỳ: ${val}`,
      mobileWhoDays: (days) => `Vượt WHO: ${days}`,
      footerSource: (src) => `Nguồn dữ liệu: ${src}.`,
      footerSourceDefault: 'Nguồn dữ liệu: Open-Meteo Air Quality API (dữ liệu mô hình CAMS).',
      footerDisclaimer: 'Lưu ý: Đây là dữ liệu mô hình khí quyển (CAMS), không phải số đo trực tiếp từ trạm quan trắc mặt đất. Số liệu chỉ mang tính tham khảo thông tin môi trường, không thay thế tư vấn y tế.',
      aboutHeading: 'Giới thiệu & Phương pháp',
      aboutIntro1: 'Trang web này là sản phẩm thực hành workshop AWS dành cho sinh viên trong chương trình First Cloud AI Journey (FCAJ). Mục tiêu là cung cấp một kênh thông tin gọn nhẹ, dễ truy cập trên điện thoại giúp người dân theo dõi nhanh chất lượng không khí tại một điểm đại diện ở mỗi tỉnh, thành của Việt Nam.',
      aboutIntro2: 'Hệ thống tự động thu thập dữ liệu hàng giờ theo kiến trúc serverless trên AWS, tổng hợp chỉ số US AQI, nồng độ bụi mịn PM2.5, PM10, xu hướng 7 ngày và khung giờ ô nhiễm cao nhất trong ngày.',
      archHeading: 'Cách hệ thống hoạt động',
      archSubtitle: 'Luồng dữ liệu serverless hàng giờ từ Open-Meteo đến trình duyệt người dùng.',
      archDiagramAria: 'Sơ đồ luồng dữ liệu AWS: Open-Meteo và EventBridge Scheduler tới Lambda, S3, Athena, CloudFront và CloudWatch với SNS',
      pipe1Title: 'Lập lịch & Thu thập hàng giờ (EventBridge & AWS Lambda)',
      pipe1Desc: 'Mỗi giờ, Amazon EventBridge Scheduler kích hoạt hàm AWS Lambda gọi Open-Meteo Air Quality API cho 34 điểm đại diện, tính chỉ số US AQI và thống kê 7 ngày.',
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
      siteMark: 'Vietnam Air Quality',
      dashboardNav: 'Dashboard',
      cityNav: 'Locations',
      historyNav: 'Trends',
      methodNav: 'Methodology',
      dashboardSummary: 'Explore US AQI and particulate matter at one representative point in each of Vietnam’s 34 provinces and cities, using the CAMS model.',
      dataSourceLine: 'CAMS atmospheric model data via Open-Meteo',
      chartsLoading: 'Loading charts…',
      chartsFailed: 'Charts could not load. Hourly readings are still available below.',
      statusLoading: 'Loading',
      statusFresh: 'Updated',
      statusStale: 'Outdated data',
      statusPartial: 'Partial data',
      statusEmpty: 'No data',
      statusError: 'Could not load',
      statusCached: 'Showing last loaded data',
      statusFixture: 'Sample data',
      statusPreview: 'Local preview',
      partialBanner: 'Some locations or metrics are missing fresh data. A dash means the value is unavailable.',
      unknownFreshness: 'The update time could not be verified.',
      emptyTitle: 'No data to display yet',
      emptyMessage: 'The source has not returned usable metrics for the monitored locations. Please try again later.',
      mapTitle: '34 monitoring locations',
      mapHint: 'Each dot marks a representative point colored by US AQI. Select a point on the map or in the ranked list below.',
      mapCredit: 'Mainland from Natural Earth; locator map includes the Hoang Sa and Truong Sa archipelagos.',
      mapHoangSa: 'Hoang Sa Is.',
      mapTruongSa: 'Truong Sa Is.',
      historyInspect: 'Explore hourly readings',
      historyMissing: 'No record',
      historyNull: 'AQI unavailable',
      aboutTocLabel: 'Page sections',
      mainNavLabel: 'Main navigation',
      langSwitchLabel: 'Language selector',
      aboutLink: 'About & Methodology',
      backToDashboard: 'Back to dashboard',
      archJumpLink: 'View AWS architecture',
      aqiScaleJumpLink: 'US AQI reference',
      loadingAria: 'Loading air quality data',
      loadingUpdated: 'Loading update time…',
      updatedAt: (ts) => `Updated at ${ts} (Vietnam time)`,
      updatedUnknown: 'Update time unavailable',
      staleDataExplanation: 'Data has not been updated for more than 2 hours — readings may be outdated.',
      freshnessMore: 'Read more',
      freshnessLess: 'Show less',
      retryBtn: 'Retry',
      fetchErrorHttp: (status) => `Could not load air quality data (HTTP ${status}). Please retry.`,
      fetchErrorNetwork: 'Network error while loading air quality data. Please check your connection and retry.',
      fetchErrorInvalid: 'Received invalid data format or unsupported schema version.',
      heroChooseLocation: 'Change location',
      heroViewTrend: 'View trends',
      heroAvg7dLabel: 'Period avg PM2.5',
      heroDeltaWorse: (diff, avg) => `${diff} AQI points above the period average of ${avg}.`,
      heroDeltaBetter: (diff, avg) => `${diff} AQI points below the period average of ${avg}.`,
      heroDeltaSame: (avg) => `Close to the period average of ${avg} AQI.`,
      heroDeltaUnavailable: 'Too few readings to compare with the period average.',
      heroScaleAria: (city, val, cat) => `${city} US AQI position: ${val} (${cat}) on a 0 to 300+ scale`,
      heroAqiAria: (val, cat) => `US AQI: ${val}, ${cat}`,
      locationsTitle: 'All 34 provinces & cities',
      locationsHint: 'Select a location to see details, health advice and hourly trends.',
      nationalSummaryPrefix: (avail, total) => `${avail}/${total} locations with AQI`,
      nationalHighestLabel: 'highest',
      heroBandAria: 'Air quality',
      mixTitle: 'Split by US AQI level',
      mixCount: (n) => (n === 1 ? '1 place' : `${n} places`),
      nationalLowestLabel: 'lowest',
      locationSearch: 'Find a province, city or representative point',
      searchClear: 'Clear search',
      sortGroupLabel: 'Sort locations',
      sortLabel: 'Sort by',
      sortByAqi: 'Current AQI',
      sortByPm25: 'Period PM2.5',
      sortByName: 'Name A–Z',
      locationResults: (visible, total) => `Showing ${visible} of ${total} locations`,
      locationNoResults: 'No matching locations.',
      locationNoResultsHint: 'No matching locations found. Try searching without accents (for example: ha noi, da nang) or clear the filter.',
      locationShowAll: (count) => `Show all ${count} locations`,
      locationShowTop: 'Show Top 10',
      locationPoint: (point) => `Representative point: ${point}`,
      compareLocation: 'Compare with',
      chartsSectionAria: 'Trend and peak hours charts',
      cityStaleBadge: 'Stale data',
      citySelectedBadge: 'Selected',
      dataHourPrefix: 'Model time: ',
      noDataTime: 'No timestamp',
      noDataShort: 'No data yet',
      trendTitleSingle: (city) => `US AQI trend in ${city}`,
      trendTitleCompare: 'Hourly US AQI comparison',
      trendSubtitle: 'Local time (ICT, UTC+7)',
      trendWindowLabel: 'Time range',
      trend24Hours: '24 hours',
      trend72Hours: '3 days',
      trendAllHours: 'All data',
      compareAll: 'Compare locations',
      singleCityOnly: 'Selected location only',
      trendFootnote: 'Up to 168 records per location. Gaps indicate a missing record or AQI value. Dotted lines mark US EPA thresholds.',
      trendSummaryEmpty: 'No hourly AQI values available for this chart.',
      trendSingleReading: (city, val, time) => `Only 1 reading available for ${city}: ${val} US AQI at ${time}. At least 2 readings are needed to plot a trend.`,
      trendSummarySingle: (maxVal, maxTime, minVal, minTime, avgVal) =>
        `Peak ${maxVal} at ${maxTime}, low ${minVal} at ${minTime} and average ${avgVal}.`,
      trendSummaryCompare: (topCity, topVal, topTime, selCity, selVal) =>
        `${topCity} was highest at ${topVal} US AQI at ${topTime}.${selVal === null ? '' : ` ${selCity} peaked at ${selVal} US AQI.`}`,
      trendAriaSingle: (city) => `Line chart of US AQI for ${city}`,
      trendAriaCompare: 'Line chart comparing hourly US AQI for two locations',
      hourlyTitle: (city) => `Peak pollution hours (PM2.5) in ${city}`,
      hourlySubtitle: 'Average by hour from available records (00:00–23:00)',
      hourlyFootnote: 'The WHO 2021 line (15 µg/m³) is a guideline for the 24-hour mean, shown for reference only; a single hour above the line does not mean the whole day exceeds it.',
      hourlySummaryEmpty: 'Not enough hourly average data for this location.',
      hourlySparseNote: (count) => `Only ${count} of 24 hours recorded so far — showing available hours only.`,
      hourlySummaryText: (peakHour, peakVal, lowHour, lowVal) =>
        `Peak hour ${peakHour} (avg ${peakVal} µg/m³), lowest ${lowHour} (avg ${lowVal} µg/m³). The WHO 15 µg/m³ guideline applies to the 24-hour mean — see days over WHO in the ranked list.`,
      hourlyAria: (city) => `Bar chart of average PM2.5 by hour of day for ${city}`,
      hourlyLegendNormal: 'Hourly avg (µg/m³)',
      hourlyLegendPeak: 'Worst hour',
      whoLineLabel: 'WHO 24h: 15 µg/m³',
      colRank: 'Rank',
      colCity: 'Location',
      colCurrentAqi: 'Current US AQI',
      colCurrentPm25: 'PM2.5 now',
      colAvgPm25: 'Period PM2.5',
      colDaysOverWho: 'Days over WHO 24h',
      daysOverWhoValue: (days) => `${days} ${days === '1' ? 'day' : 'days'}`,
      mobilePm25Now: (val) => `PM2.5: ${val}`,
      mobileAvgPm25: (val) => `Avg: ${val}`,
      mobileWhoDays: (days) => `WHO: ${days}`,
      footerSource: (src) => `Data source: ${src}.`,
      footerSourceDefault: 'Data source: Open-Meteo Air Quality API (CAMS model data).',
      footerDisclaimer: 'Note: This uses atmospheric model data (CAMS), not direct ground-station measurements. Figures are for environmental reference only and are not medical advice.',
      aboutHeading: 'About & Methodology',
      aboutIntro1: 'This site is a student AWS workshop project built under the First Cloud AI Journey (FCAJ) program. It provides a fast, mobile-friendly public view of air quality at one representative point in each of Vietnam’s provinces and cities.',
      aboutIntro2: 'A serverless pipeline on AWS collects hourly data, computes US AQI, PM2.5 and PM10 metrics, tracks 7-day trends, and highlights the most polluted hours of the day.',
      archHeading: 'How the pipeline works',
      archSubtitle: 'Hourly serverless data flow from Open-Meteo to your browser.',
      archDiagramAria: 'AWS data flow diagram: Open-Meteo and EventBridge Scheduler to Lambda, S3, Athena, CloudFront, and CloudWatch with SNS',
      pipe1Title: 'Hourly schedule & ingestion (EventBridge & AWS Lambda)',
      pipe1Desc: 'Every hour, Amazon EventBridge Scheduler triggers an AWS Lambda function to query the Open-Meteo Air Quality API for 34 representative points and compute US AQI and 7-day summaries.',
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
    overview: null,
    dataMode: null,
    fetching: false,
    updateLocator: null,
    selectedCityId: null,
    chartStatus: 'idle',
    sortBy: 'aqi',
    locationsExpanded: false,
    barsRevealed: false,
    animateRows: true,
    compareAll: false,
    comparisonCityId: null,
    trendHours: null,
    trendDrawnOnce: false,
    hourlyDrawnOnce: false,
    lastFetchAt: 0,
    lastErrorKey: null,
    lastErrorStatus: null,
    trendChart: null,
    revealObserver: null,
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

  const numberFormats = new Map();

  function formatNumber(val, decimals = 0) {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return '—';
    }
    const locale = state.lang === 'en' ? 'en-US' : 'vi-VN';
    const key = locale + decimals;
    if (!numberFormats.has(key)) {
      numberFormats.set(key, new Intl.NumberFormat(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }));
    }
    return numberFormats.get(key).format(val);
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
    return aqiCategory(latest?.usAqi);
  }

  function getCategoryText(categoryKey) {
    const meta = AQI_META[categoryKey] || AQI_META.unknown;
    return {
      label: state.lang === 'en' ? meta.enLabel : meta.viLabel,
      advice: state.lang === 'en' ? meta.enAdvice : meta.viAdvice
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

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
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

  function renderDataStatus() {
    const updatedEl = document.getElementById('last-updated');
    const freshness = document.getElementById('freshness-details');
    const badge = document.getElementById('data-status-badge');
    const sample = document.getElementById('fixture-status');
    const now = Date.now();
    const genMs = parseIsoUtcMs(state.data?.generatedAt);
    const knownTime = genMs !== null && genMs <= now;
    const stale = !knownTime || now - genMs > STALE_THRESHOLD_MS;
    const hasData = state.overview && !state.overview.empty;
    let label = 'Fresh';
    if (state.lastErrorKey) label = hasData ? 'Cached' : 'Error';
    else if (!state.data) label = 'Loading';
    else if (!hasData) label = 'Empty';
    else if (stale) label = 'Stale';
    else if (state.overview.partial) label = 'Partial';

    updatedEl.textContent = knownTime
      ? t('updatedAt', formatUtcToVietnamTime(genMs))
      : t(state.data || state.lastErrorKey ? 'updatedUnknown' : 'loadingUpdated');
    badge.dataset.state = label.toLowerCase();
    badge.textContent = t(`status${label}`);
    sample.classList.toggle('is-hidden', !state.dataMode);
    sample.textContent = t(state.dataMode === 'fixture' ? 'statusFixture' : 'statusPreview');
    freshness.hidden = !hasData || !stale;
    if (freshness.hidden) freshness.open = false;
    document.getElementById('freshness-message').textContent = t(knownTime ? 'staleDataExplanation' : 'unknownFreshness');
    document.getElementById('partial-banner').classList.toggle('is-hidden', !hasData || !state.overview.partial);
  }

  function showErrorState(errorKey, status = null) {
    state.lastErrorKey = errorKey;
    state.lastErrorStatus = status;

    const loadingEl = document.getElementById('loading-state');
    const contentEl = document.getElementById('dashboard-content');
    const fallbackEl = document.getElementById('fallback-header');
    const errorEl = document.getElementById('error-banner');
    const errorMsgEl = document.getElementById('error-message');

    if (loadingEl) {
      loadingEl.setAttribute('aria-busy', 'false');
      loadingEl.classList.add('is-hidden');
    }
    if ((!state.overview || state.overview.empty) && contentEl) {
      contentEl.classList.add('is-hidden');
      document.getElementById('city-hero')?.classList.add('is-hidden');
      if (fallbackEl) fallbackEl.classList.remove('is-hidden');
      document.getElementById('empty-state').classList.add('is-hidden');
    }
    if (errorMsgEl) {
      errorMsgEl.textContent = status !== null ? t(errorKey, status) : t(errorKey);
    }
    if (errorEl) {
      errorEl.classList.remove('is-hidden');
    }
    renderDataStatus();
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

  // ?location= wins; otherwise the first city with a current reading.
  function cityIdFromUrl(cities) {
    const linkedId = new URLSearchParams(window.location.search).get('location');
    const linked = cities.find((city) => city.city === linkedId);
    const firstAvailable = cities.find((city) => city.latest?.usAqi != null && !city.stale);
    return (linked ?? firstAvailable ?? cities[0])?.city ?? null;
  }

  // Section links add history entries, so Back/Forward can change ?location=.
  function restoreCityFromUrl() {
    if (!state.data) return;
    const cityId = cityIdFromUrl(state.data.cities);
    if (!cityId || cityId === state.selectedCityId) return;
    state.selectedCityId = cityId;
    renderDashboard();
  }

  function selectCity(cityId) {
    if (!state.data || state.selectedCityId === cityId) return;
    state.selectedCityId = cityId;
    const url = new URL(window.location.href);
    url.searchParams.set('location', cityId);
    window.history.replaceState(window.history.state, '', url);
    renderDashboard();
  }

  function openCityDetail(cityId) {
    selectCity(cityId);
    document.getElementById('lead-headline').focus({ preventScroll: true });
    document.querySelector('.hero-band').scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function mapAqiToScalePercent(aqi) {
    if (typeof aqi !== 'number' || !Number.isFinite(aqi)) return null;
    const v = Math.max(0, aqi);
    let raw;
    if (v <= 50) raw = (v / 50) * (100 / 6);
    else if (v <= 100) raw = (100 / 6) + ((v - 50) / 50) * (100 / 6);
    else if (v <= 150) raw = (200 / 6) + ((v - 100) / 50) * (100 / 6);
    else if (v <= 200) raw = (300 / 6) + ((v - 150) / 50) * (100 / 6);
    else if (v <= 300) raw = (400 / 6) + ((v - 200) / 100) * (100 / 6);
    else raw = (500 / 6) + Math.min(100 / 6, ((v - 300) / 100) * (100 / 6));
    return Math.max(1.5, Math.min(98.5, raw));
  }

  function renderAqiScale(scaleEl, aqiValue, cityName, categoryLabel) {
    if (!scaleEl) return;
    let axis = scaleEl.querySelector('.aqi-axis');
    let pin = scaleEl.querySelector('.aqi-axis__pin');
    if (!axis) {
      axis = el('div', 'aqi-axis');
      axis.setAttribute('role', 'img');
      for (const tier of AQI_SCALE_TIERS) {
        const item = el('span', 'aqi-axis__item');
        item.append(el('span', 'aqi-axis__band aqi-axis__band--' + tier.key), el('span', '', tier.tick));
        item.setAttribute('aria-hidden', 'true');
        axis.append(item);
      }
      pin = el('span', 'aqi-axis__pin');
      axis.append(pin);
      scaleEl.replaceChildren(axis);
    }
    axis.setAttribute('aria-label', t('heroScaleAria', cityName, aqiValue === null ? '—' : formatNumber(aqiValue), categoryLabel));
    const pct = mapAqiToScalePercent(aqiValue);
    if (pct === null) {
      pin.classList.add('is-hidden');
    } else {
      pin.classList.remove('is-hidden');
      pin.style.left = `${pct.toFixed(2)}%`;
    }
  }

  function renderLead() {
    const specimenEl = document.getElementById('lead-specimen');
    const headlineEl = document.getElementById('lead-headline');
    const standfirstEl = document.getElementById('lead-standfirst');
    const aqiWrapEl = document.getElementById('hero-aqi');
    const observedEl = document.getElementById('hero-observed');
    const catEl = document.getElementById('hero-category');
    const scaleEl = document.getElementById('hero-scale');
    const pm25El = document.getElementById('hero-pm25');
    const pm10El = document.getElementById('hero-pm10');
    const avgPm25El = document.getElementById('hero-avg-pm25');
    if (!specimenEl || !state.data) return;

    const selected = getSelectedCity();
    if (!selected) return;

    const latest = selected.latest;
    const category = resolveCategory(latest);
    const catText = getCategoryText(category);
    const cityName = getCityName(selected);
    const hasAqi = latest && typeof latest.usAqi === 'number' && Number.isFinite(latest.usAqi);

    specimenEl.className = `lead-specimen aqi-tone--${category}`;
    document.body.dataset.tone = category;

    headlineEl.textContent = cityName;
    const picker = document.getElementById('hero-location');
    if (picker.lang !== state.lang || !picker.options.length) {
      const names = new Intl.Collator(state.lang);
      const sorted = [...state.data.cities].sort((a, b) => names.compare(getCityName(a), getCityName(b)));
      picker.replaceChildren(...sorted.map((city) => new Option(getCityName(city), city.city)));
      picker.lang = state.lang;
    }
    picker.value = selected.city;

    if (standfirstEl) {
      const stats = getSeriesStats(selected.series);
      let deltaSentence = t('heroDeltaUnavailable');
      if (hasAqi && stats && Number.isFinite(stats.avgVal)) {
        const diff = Math.round(latest.usAqi - stats.avgVal);
        const avgStr = formatNumber(stats.avgVal, 0);
        if (diff > 5) {
          deltaSentence = t('heroDeltaWorse', formatNumber(diff, 0), avgStr);
        } else if (diff < -5) {
          deltaSentence = t('heroDeltaBetter', formatNumber(Math.abs(diff), 0), avgStr);
        } else {
          deltaSentence = t('heroDeltaSame', avgStr);
        }
      }
      standfirstEl.textContent = hasAqi ? `${deltaSentence} ${catText.advice}` : catText.advice;
    }

    if (aqiWrapEl) {
      aqiWrapEl.setAttribute(
        'aria-label',
        t('heroAqiAria', hasAqi ? formatNumber(latest.usAqi, 0) : '—', catText.label)
      );
    }
    // Always show the actual reading, including during a location change.
    document.getElementById('hero-aqi-real').textContent = hasAqi ? formatNumber(latest.usAqi) : '—';

    if (catEl) {
      const swatch = el('span', 'aqi-swatch');
      swatch.setAttribute('aria-hidden', 'true');
      catEl.replaceChildren(swatch, el('span', '', catText.label));
    }

    const point = state.lang === 'en' ? selected.pointEn : selected.point;
    const pointEl = document.getElementById('hero-point');
    if (pointEl) {
      pointEl.textContent = point ? t('locationPoint', point) : t('heroBandAria');
    }

    if (observedEl) {
      const obsText = latest && latest.tsLocal
        ? `${t('dataHourPrefix')}${formatLocalShort(latest.tsLocal)}`
        : t('noDataTime');
      observedEl.textContent = selected.stale ? `${obsText} (${t('cityStaleBadge')})` : obsText;
    }

    renderAqiScale(scaleEl, hasAqi ? latest.usAqi : null, cityName, catText.label);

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

  function renderLocatorAndSummary() {
    const summaryEl = document.getElementById('national-summary');
    if (summaryEl && state.overview && state.data) {
      const { available, highest, lowest } = state.overview;
      const total = state.data.cities.length;
      const nodes = [document.createTextNode(t('nationalSummaryPrefix', formatNumber(available), formatNumber(total)))];

      if (highest) {
        nodes.push(document.createTextNode(` — ${t('nationalHighestLabel')} `));
        const hiBtn = el('button', 'inline-city-link', `${getCityName(highest)} (${formatNumber(highest.latest.usAqi)})`);
        hiBtn.type = 'button';
        hiBtn.id = 'summary-highest';
        hiBtn.addEventListener('click', () => openCityDetail(highest.city));
        nodes.push(hiBtn);
      }
      if (lowest && lowest !== highest) {
        nodes.push(document.createTextNode(`, ${t('nationalLowestLabel')} `));
        const loBtn = el('button', 'inline-city-link', `${getCityName(lowest)} (${formatNumber(lowest.latest.usAqi)})`);
        loBtn.type = 'button';
        loBtn.id = 'summary-lowest';
        loBtn.addEventListener('click', () => openCityDetail(lowest.city));
        nodes.push(loBtn);
      }
      nodes.push(document.createTextNode('.'));
      summaryEl.replaceChildren(...nodes);
    }

    renderNationalMix();

    if (state.updateLocator && state.data) {
      state.updateLocator(state.data.cities, state.selectedCityId, (city) => {
        const name = getCityName(city);
        const aqi = city.latest?.usAqi;
        const value = aqi == null ? '—' : formatNumber(aqi);
        const level = aqi == null ? t('noDataShort') : `${value} US AQI, ${getCategoryText(resolveCategory(city.latest)).label}`;
        return { name, value, label: `${name}, ${level}${city.stale ? `, ${t('cityStaleBadge')}` : ''}` };
      });
    }
  }

  function renderNationalMix() {
    const mix = document.getElementById('national-mix');
    if (!mix || !state.data) return;
    const bar = mix.querySelector('.mix__bar');
    const legend = mix.querySelector('.mix__legend');
    const counts = new Map(MIX_ORDER.map((key) => [key, 0]));
    for (const city of state.data.cities) {
      const key = city.stale ? 'stale' : resolveCategory(city.latest);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const segments = [];
    const items = [];
    for (const key of MIX_ORDER) {
      const count = counts.get(key);
      if (!count) continue;
      const seg = el('span', `mix__seg aqi-tone--${key}`);
      seg.style.flexGrow = String(count);
      segments.push(seg);
      const item = el('li', `mix__item aqi-tone--${key}`);
      const swatch = el('span', 'aqi-swatch');
      swatch.setAttribute('aria-hidden', 'true');
      item.append(swatch, el('span', 'mix__label', key === 'stale' ? t('cityStaleBadge') : getCategoryText(key).label), el('strong', 'mix__count', t('mixCount', formatNumber(count))));
      items.push(item);
    }
    bar.replaceChildren(...segments);
    legend.replaceChildren(...items);
  }

  function renderLocationsTable() {
    const table = document.getElementById('locations-table');
    const tbody = document.getElementById('locations-body');
    const searchInput = document.getElementById('location-search');
    const clearBtn = document.getElementById('location-clear');
    const emptyBox = document.getElementById('location-empty');
    const moreBtn = document.getElementById('locations-more');
    const resultsEl = document.getElementById('location-results');
    if (!tbody || !table || !state.data) return;

    const selected = getSelectedCity();
    const query = searchInput ? searchInput.value.trim() : '';
    if (clearBtn) {
      clearBtn.classList.toggle('is-hidden', query.length === 0);
    }

    for (const [key, btnId] of [['aqi', 'sort-aqi'], ['pm25', 'sort-pm25'], ['name', 'sort-name']]) {
      const btn = document.getElementById(btnId);
      if (btn) btn.setAttribute('aria-pressed', String(state.sortBy === key));
    }

    for (const header of table.querySelectorAll('[data-sort-column]')) {
      const column = header.dataset.sortColumn;
      if (column === state.sortBy) header.setAttribute('aria-sort', column === 'name' ? 'ascending' : 'descending');
      else header.removeAttribute('aria-sort');
    }
    const sortedAll = rankLocations(state.data.cities, state.sortBy, state.lang);

    const filtered = query
      ? (() => {
          const matchedSet = new Set(filterLocations(state.data.cities, query));
          return sortedAll.filter((entry) => matchedSet.has(entry.city));
        })()
      : sortedAll;

    const visibleRows = query || state.locationsExpanded
      ? filtered
      : filtered.slice(0, RANKING_COLLAPSED_COUNT);

    if (!query && !state.locationsExpanded && selected) {
      const selectedEntry = filtered.find((entry) => entry.city === selected);
      if (selectedEntry && !visibleRows.includes(selectedEntry)) {
        visibleRows.push(selectedEntry);
      }
    }

    if (moreBtn) {
      moreBtn.hidden = Boolean(query) || filtered.length <= RANKING_COLLAPSED_COUNT;
      moreBtn.setAttribute('aria-expanded', String(state.locationsExpanded));
      moreBtn.textContent = state.locationsExpanded
        ? t('locationShowTop')
        : t('locationShowAll', filtered.length);
    }

    if (resultsEl) {
      resultsEl.textContent = visibleRows.length
        ? t('locationResults', formatNumber(visibleRows.length), formatNumber(state.data.cities.length))
        : t('locationNoResults');
    }
    if (emptyBox) {
      emptyBox.classList.toggle('is-hidden', visibleRows.length > 0);
    }

    if (state.barsRevealed || prefersReducedMotion()) {
      table.classList.add('is-bars-visible');
    }

    // Unobserve rows removed by a quick filter before their reveal callback ran.
    if (state.revealObserver) {
      for (const row of tbody.children) state.revealObserver.unobserve(row);
    }
    tbody.replaceChildren();
    // Rows fly in on first render, re-sort and expand; plain re-renders (selection, search) stay still.
    const animateRows = state.animateRows && Boolean(state.revealObserver);
    state.animateRows = false;

    visibleRows.forEach(({ city, rank }, rowIdx) => {
      const isSelected = selected && selected.city === city.city;
      const latest = city.latest;
      const category = resolveCategory(latest);
      const catText = getCategoryText(category);
      const hasAqi = latest && typeof latest.usAqi === 'number' && Number.isFinite(latest.usAqi);
      const aqiVal = hasAqi ? formatNumber(latest.usAqi, 0) : '—';
      const pm25NowVal = latest && typeof latest.pm2_5 === 'number' && Number.isFinite(latest.pm2_5)
        ? `${formatNumber(latest.pm2_5, 1)} µg/m³`
        : '—';
      const avgPm25Val = city.avgPm25 !== null ? `${formatNumber(city.avgPm25, 1)} µg/m³` : '—';
      const whoVal = city.daysOverWho24h === null ? '—' : t('daysOverWhoValue', formatNumber(city.daysOverWho24h));

      const tr = el('tr', `loc-row aqi-tone--${category}${isSelected ? ' loc-row--selected' : ''}`);
      tr.setAttribute('role', 'row');
      if (animateRows) tr.dataset.reveal = 'up';
      tr.addEventListener('click', (event) => {
        if (event.target.closest('button')) return;
        openCityDetail(city.city);
      });

      // Rank cell
      const rankTd = el('td', 'cell-rank');
      rankTd.setAttribute('role', 'cell');
      const rankSpan = el(
        'span',
        rank === 1 ? 'rank-num rank-num--top' : 'rank-num',
        rank === null ? '—' : formatNumber(rank, 0)
      );
      rankTd.appendChild(rankSpan);
      tr.appendChild(rankTd);

      // City interactive button cell
      const cityTd = el('td', 'cell-city');
      cityTd.setAttribute('role', 'cell');
      const btn = el('button', 'loc-row__btn');
      btn.type = 'button';
      btn.id = `loc-${city.city}`;
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      btn.addEventListener('click', () => openCityDetail(city.city));

      btn.appendChild(el('span', 'loc-row__name', getCityName(city)));
      const point = state.lang === 'en' ? city.pointEn : city.point;
      if (point || isSelected || city.stale) {
        const sub = el('span', 'loc-row__sub');
        if (point) sub.appendChild(el('span', '', point));
        if (isSelected) sub.appendChild(el('span', 'loc-row__state', t('citySelectedBadge')));
        if (city.stale) sub.appendChild(el('span', 'loc-row__stale', t('cityStaleBadge')));
        btn.appendChild(sub);
      }
      cityTd.appendChild(btn);
      tr.appendChild(cityTd);

      // AQI bar + numeric + category cell
      const aqiTd = el('td', `cell-aqi aqi-tone--${category}`);
      aqiTd.setAttribute('role', 'cell');
      const barCell = el('div', 'aqi-bar-cell');
      const barTrack = el('span', 'aqi-bar-track');
      barTrack.setAttribute('aria-hidden', 'true');
      const barFill = el('span', 'aqi-bar-fill');
      const barPct = hasAqi ? Math.max(3, Math.min(100, (latest.usAqi / 300) * 100)) : 0;
      barFill.style.setProperty('--bar-pct', `${barPct.toFixed(1)}%`);
      barFill.style.setProperty('--bar-delay', `${Math.min(rowIdx, 10) * 18}ms`);
      barTrack.appendChild(barFill);

      const readout = el('span', 'aqi-bar-readout');
      const swatch = el('span', 'aqi-swatch');
      swatch.setAttribute('aria-hidden', 'true');
      readout.append(
        swatch,
        el('span', 'aqi-bar-num', aqiVal),
        el('span', 'aqi-bar-cat', catText.label)
      );

      barCell.append(barTrack, readout);
      aqiTd.appendChild(barCell);

      // Compact mobile line-2 summary
      const mobileMeta = el('div', 'cell-mobile-meta');
      mobileMeta.append(
        el('span', '', t('mobilePm25Now', pm25NowVal)),
        el('span', '', t('mobileAvgPm25', avgPm25Val)),
        el('span', '', t('mobileWhoDays', whoVal))
      );
      aqiTd.appendChild(mobileMeta);
      tr.appendChild(aqiTd);

      // Desktop numeric cells
      const pm25Td = el('td', 'cell-num', pm25NowVal);
      const avgTd = el('td', 'cell-num', avgPm25Val);
      const whoTd = el('td', 'cell-num', whoVal);
      tr.append(pm25Td, avgTd, whoTd);
      for (const cell of [pm25Td, avgTd, whoTd]) cell.setAttribute('role', 'cell');

      tbody.appendChild(tr);
      if (animateRows) state.revealObserver.observe(tr);
    });
  }

  // Scroll-triggered entrances: [data-reveal="up|left|right|zoom"] fly in once, staggered per batch.
  function setupReveal() {
    if (prefersReducedMotion() || typeof window.IntersectionObserver !== 'function') {
      document.querySelectorAll('[data-reveal]').forEach((node) => node.classList.add('is-revealed'));
      return;
    }
    document.documentElement.classList.add('motion-ok');
    const reveal = (node, delay) => {
      state.revealObserver.unobserve(node);
      node.style.setProperty('--reveal-delay', `${delay}ms`);
      node.classList.add('is-revealed');
      // Hand the element back to its own transitions (hover lift etc.) once it has landed.
      window.setTimeout(() => {
        node.removeAttribute('data-reveal');
        node.style.removeProperty('--reveal-delay');
      }, delay + 400);
    };
    state.revealObserver = new window.IntersectionObserver((entries) => {
      let batch = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal(entry.target, Math.min(batch, 5) * 25 + (Number(entry.target.dataset.revealDelay) || 0) / 2);
        batch += 1;
      }
    }, { threshold: 0.01, rootMargin: '0px 0px 100px 0px' });
    document.querySelectorAll('[data-reveal]').forEach((node) => state.revealObserver.observe(node));

    // Content at the very bottom may never cross the trigger line: release it at the end of the page.
    window.addEventListener('scroll', () => {
      if (window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 4) return;
      document.querySelectorAll('[data-reveal]:not(.is-revealed)').forEach((node, i) => {
        if (node.getBoundingClientRect().top < window.innerHeight) reveal(node, Math.min(i, 5) * 25);
      });
    }, { passive: true });
  }

  function setupSectionNav() {
    if (!window.IntersectionObserver) return;
    const sections = [
      ['.hero-band', '#main-content'],
      ['#locations-section', '#locations-heading'],
      ['#history', '#history'],
    ].map(([selector, href]) => ({
      node: document.querySelector(selector),
      link: document.querySelector(`.header-nav a[href="${href}"]`),
    }));
    // The first section still visible below the sticky header owns the highlight.
    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      const active = sections.find(({ node }) => visible.has(node));
      if (!active) return;
      for (const section of sections) {
        if (section === active) section.link.setAttribute('aria-current', 'location');
        else section.link.removeAttribute('aria-current');
      }
    }, { rootMargin: '-128px 0px 0px' });
    for (const { node } of sections) observer.observe(node);
  }

  function setupBarsObserver() {
    const table = document.getElementById('locations-table');
    if (!table) return;
    if (prefersReducedMotion() || typeof window.IntersectionObserver !== 'function') {
      state.barsRevealed = true;
      table.classList.add('is-bars-visible');
      return;
    }
    const io = new window.IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          state.barsRevealed = true;
          table.classList.add('is-bars-visible');
          io.disconnect();
          break;
        }
      }
    }, { threshold: 0.08 });
    io.observe(table);
  }

  const aqiThresholdPlugin = {
    id: 'aqiThresholdLines',
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea || !scales || !scales.y) return;

      const thresholds = [
        { value: 50, color: THEME.thresholds.good, text: '50' },
        { value: 100, color: THEME.thresholds.moderate, text: '100' },
        { value: 150, color: THEME.thresholds.usg, text: '150' },
        { value: 200, color: THEME.thresholds.unhealthy, text: '200' },
        { value: 300, color: THEME.thresholds.very_unhealthy, text: '300' }
      ];

      ctx.save();
      ctx.font = `600 11px ${THEME.font}`;
      ctx.textBaseline = 'bottom';

      thresholds.forEach((th) => {
        const y = scales.y.getPixelForValue(th.value);
        if (y < chartArea.top + 8 || y > chartArea.bottom - 6) {
          return;
        }

        ctx.beginPath();
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = th.color;
        ctx.globalAlpha = 0.65;
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right, y);
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
        ctx.fillStyle = th.color;
        ctx.fillText(th.text, chartArea.left + 4, y - 3);
      });

      ctx.restore();
    }
  };

  const directEndLabelsPlugin = {
    id: 'directEndLabels',
    afterDatasetsDraw(chart) {
      const { ctx, chartArea, data } = chart;
      if (!chartArea || !data || !data.datasets.length) return;

      const entries = [];
      data.datasets.forEach((ds, idx) => {
        const meta = chart.getDatasetMeta(idx);
        if (!meta || meta.hidden || !meta.data.length) return;
        for (let i = meta.data.length - 1; i >= 0; i -= 1) {
          const pt = ds.data[i];
          const elem = meta.data[i];
          if (pt && pt.y !== null && elem && Number.isFinite(elem.x) && Number.isFinite(elem.y)) {
            entries.push({
              label: ds.label,
              value: formatNumber(pt.y, 0),
              color: ds.borderColor,
              x: elem.x,
              y: elem.y
            });
            break;
          }
        }
      });

      if (!entries.length) return;

      // De-collide labels vertically when comparing two series
      entries.sort((a, b) => a.y - b.y);
      const minGap = 16;
      for (let i = 1; i < entries.length; i += 1) {
        if (entries[i].y - entries[i - 1].y < minGap) {
          entries[i].y = Math.min(chartArea.bottom - 6, entries[i - 1].y + minGap);
        }
      }

      ctx.save();
      ctx.font = `600 11px ${THEME.font}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      entries.forEach((entry) => {
        const text = data.datasets.length > 1 ? `${entry.label} (${entry.value})` : `${entry.label}: ${entry.value}`;
        const y = Math.max(chartArea.top + 8, Math.min(chartArea.bottom - 8, entry.y));
        const x = Math.max(chartArea.left, Math.min(chartArea.right + 6, entry.x + 6, chart.width - ctx.measureText(text).width - 2));
        ctx.strokeStyle = THEME.halo;
        ctx.lineWidth = 3;
        ctx.strokeText(text, x, y);
        ctx.fillStyle = entry.color;
        ctx.fillText(text, x, y);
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
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = THEME.who;
      ctx.moveTo(chartArea.left, y);
      ctx.lineTo(chartArea.right, y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.font = `600 11px ${THEME.font}`;
      ctx.textBaseline = 'bottom';
      ctx.textAlign = 'right';
      const labelY = Math.max(chartArea.top + 14, y - 4);
      const labelX = chartArea.right - 2;

      ctx.strokeStyle = THEME.halo;
      ctx.lineWidth = 4;
      ctx.strokeText(label, labelX, labelY);
      ctx.fillStyle = THEME.who;
      ctx.fillText(label, labelX, labelY);
      ctx.restore();
    }
  };

  function verticalGradient(chart, stops) {
    const { ctx, chartArea } = chart;
    if (!chartArea) return stops[stops.length - 1][1];
    const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    return gradient;
  }

  function trendAreaFill(context) {
    return verticalGradient(context.chart, [[0, 'rgba(14, 165, 233, 0)'], [1, 'rgba(14, 165, 233, 0.22)']]);
  }

  function hourlyBarFill(isPeak) {
    return (context) => verticalGradient(context.chart, isPeak
      ? [[0, '#FDBA74'], [1, THEME.peakTop]]
      : [[0, '#BAE6FD'], [1, THEME.barTop]]);
  }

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
      count,
      maxVal,
      maxTime,
      minVal,
      minTime,
      avgVal: sum / count
    };
  }

  function renderHistoryReader({ times, traces }) {
    const reader = document.getElementById('history-reader');
    const range = document.getElementById('history-hour');
    const clock = document.getElementById('history-time');
    const values = document.getElementById('history-values');
    reader.classList.toggle('is-hidden', times.length === 0);
    if (!times.length) return;

    range.max = String(times.length - 1);
    range.value = range.max;
    const showReading = () => {
      const time = times[Number(range.value)];
      const label = formatUtcToVietnamTime(time);
      clock.textContent = label;
      range.setAttribute('aria-valuetext', label);
      values.replaceChildren(...traces.map((trace) => {
        const aqi = trace.values.get(time);
        const result = !trace.values.has(time) ? t('historyMissing')
          : aqi === null ? t('historyNull') : `${formatNumber(aqi)} US AQI`;
        const entry = el('span', 'history-reader__value');
        entry.append(el('span', '', getCityName(trace.city)), el('strong', '', result));
        return entry;
      }));
      const chart = state.trendChart;
      if (chart) {
        const active = traces.flatMap((trace, datasetIndex) => {
          if (trace.values.get(time) == null) return [];
          const idx = chart.data.datasets[datasetIndex]?.data.findIndex((point) => point.x === time && point.y !== null) ?? -1;
          return idx >= 0 ? [{ datasetIndex, index: idx }] : [];
        });
        chart.setActiveElements(active);
        chart.update('none');
      }
    };
    range.oninput = showReading;
    showReading();
  }

  function renderTrendChart() {
    const canvas = document.getElementById('trend-chart');
    const headingEl = document.getElementById('trend-heading');
    const summaryEl = document.getElementById('trend-summary');
    const toggleBtn = document.getElementById('compare-toggle');
    const emptyEl = document.getElementById('trend-empty');
    const chartBox = document.getElementById('trend-chart-box');
    if (!canvas || !state.data) return;

    const selected = getSelectedCity();
    if (!selected) return;

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', state.compareAll ? 'true' : 'false');
      toggleBtn.textContent = state.compareAll ? t('singleCityOnly') : t('compareAll');
    }

    const controls = document.getElementById('chart-comparison');
    controls.hidden = !state.compareAll;
    const displayedCities = [selected];
    if (state.compareAll) {
      const select = document.getElementById('compare-location');
      const others = state.data.cities.filter((city) => city !== selected);
      const other = others.find((city) => city.city === state.comparisonCityId)
        ?? others.find((city) => !city.stale && city.latest?.usAqi != null)
        ?? others[0];
      if (other) {
        select.replaceChildren(...others.map((city) => new Option(getCityName(city), city.city)));
        select.value = other.city;
        state.comparisonCityId = other.city;
        displayedCities.push(other);
      }
    }

    if (headingEl) {
      headingEl.textContent = state.compareAll
        ? t('trendTitleCompare')
        : t('trendTitleSingle', getCityName(selected));
    }

    canvas.setAttribute(
      'aria-label',
      state.compareAll ? t('trendAriaCompare') : t('trendAriaSingle', getCityName(selected))
    );

    const windowedCities = limitHistoryHours(displayedCities, state.trendHours);
    const history = buildHistory(windowedCities);
    const validPoints = history.traces.flatMap((trace) => trace.points.filter((pt) => pt.y !== null));
    const nonNullTimes = [...new Set(validPoints.map((pt) => pt.x))].sort((a, b) => a - b);

    if (summaryEl) {
      if (nonNullTimes.length < 2) {
        summaryEl.textContent = '';
      } else if (state.compareAll) {
        let bestCity = null;
        let bestStats = null;
        windowedCities.forEach((c) => {
          const st = getSeriesStats(c.series);
          if (st && (!bestStats || st.maxVal > bestStats.maxVal)) {
            bestStats = st;
            bestCity = c;
          }
        });
        const selStats = bestCity === windowedCities[0] ? null : getSeriesStats(windowedCities[0].series);
        if (bestStats && bestCity) {
          summaryEl.textContent = t(
            'trendSummaryCompare',
            getCityName(bestCity),
            formatNumber(bestStats.maxVal, 0),
            formatLocalShort(bestStats.maxTime),
            getCityName(selected),
            selStats ? formatNumber(selStats.maxVal, 0) : null
          );
        } else {
          summaryEl.textContent = t('trendSummaryEmpty');
        }
      } else {
        const stats = getSeriesStats(windowedCities[0].series);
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

    if (state.trendChart) {
      state.trendChart.destroy();
      state.trendChart = null;
    }

    const canDrawLine = nonNullTimes.length >= 2 && typeof window.Chart === 'function';
    chartBox.classList.toggle('is-hidden', !canDrawLine);

    if (nonNullTimes.length === 0) {
      emptyEl.textContent = t('trendSummaryEmpty');
      emptyEl.classList.remove('is-hidden');
    } else if (nonNullTimes.length === 1) {
      const singlePt = validPoints[0];
      const singleCity = history.traces.find((tr) => tr.points.includes(singlePt))?.city || selected;
      emptyEl.textContent = t(
        'trendSingleReading',
        getCityName(singleCity),
        formatNumber(singlePt.y, 0),
        formatUtcToVietnamTime(singlePt.x)
      );
      emptyEl.classList.remove('is-hidden');
    } else {
      emptyEl.classList.add('is-hidden');
    }

    // The reader walks every elapsed hour so missing records and null AQI stay inspectable.
    renderHistoryReader(history);

    if (!canDrawLine) return;

    const first = nonNullTimes[0];
    const last = nonNullTimes.at(-1);
    const maxYVal = validPoints.reduce((acc, pt) => Math.max(acc, pt.y), 0);
    const datasets = history.traces.map(({ city, points }) => {
      const isSelectedCity = city.city === selected.city;
      const color = isSelectedCity ? THEME.primary : THEME.compare;
      const trimmed = points.filter((pt) => pt.x >= first && pt.x <= last);

      return {
        label: getCityName(city),
        data: trimmed,
        borderColor: color,
        backgroundColor: isSelectedCity ? trendAreaFill : color,
        pointBackgroundColor: color,
        pointBorderColor: '#fff',
        fill: isSelectedCity ? 'origin' : false,
        borderWidth: isSelectedCity ? 2.6 : 2,
        borderDash: isSelectedCity ? [] : [5, 4],
        pointStyle: isSelectedCity ? 'circle' : 'rectRot',
        pointRadius: trimmed.map((point, index) => point.y !== null
          && (trimmed.length <= 24 || index === trimmed.length - 1 || (trimmed[index - 1]?.y == null && trimmed[index + 1]?.y == null)) ? 3 : 0),
        pointHoverRadius: 5,
        spanGaps: false,
        tension: 0.32,
        cubicInterpolationMode: 'monotone'
      };
    });

    const isNarrow = compactTrendViewport.matches;
    const span = Math.max(HOUR_MS, last - first);
    const dayMs = 24 * HOUR_MS;
    const localOffset = 7 * HOUR_MS;
    const daily = span >= 2 * dayMs;
    const tickUnit = daily ? dayMs : HOUR_MS;
    const targetTicks = isNarrow ? 4 : 6;
    const interval = Math.max(1, Math.ceil(span / tickUnit / targetTicks)) * tickUnit;
    const animDuration = prefersReducedMotion() ? 0 : (state.trendDrawnOnce ? 150 : 300);
    state.trendDrawnOnce = true;

    state.trendChart = new window.Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: {
            right: isNarrow ? 10 : 132
          }
        },
        animation: animDuration ? { duration: animDuration, easing: 'easeOutQuart' } : false,
        interaction: {
          mode: 'nearest',
          axis: 'x',
          intersect: false
        },
        plugins: {
          legend: {
            display: isNarrow && state.compareAll,
            labels: { boxWidth: 20, color: THEME.muted, font: { size: 11, family: THEME.font } },
            onClick: null,
          },
          tooltip: {
            callbacks: {
              title(items) {
                if (!items || !items.length) return '';
                return formatUtcToVietnamTime(items[0].parsed.x);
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
            type: 'linear',
            min: first,
            max: last,
            afterBuildTicks(scale) {
              const aligned = Math.ceil((first + localOffset) / interval) * interval - localOffset;
              const ticks = [];
              for (let value = aligned; value <= last; value += interval) ticks.push({ value });
              scale.ticks = ticks.length >= 2 ? ticks : [{ value: first }, { value: last }];
            },
            grid: {
              display: false
            },
            border: {
              color: THEME.axis
            },
            ticks: {
              autoSkip: true,
              maxRotation: 0,
              maxTicksLimit: isNarrow ? 4 : 6,
              color: THEME.muted,
              font: { size: 11, family: THEME.font },
              callback(value) {
                const local = localHourLabel(value);
                return daily ? `${local.slice(8, 10)}/${local.slice(5, 7)}` : formatLocalTick(local);
              }
            }
          },
          y: {
            beginAtZero: true,
            suggestedMax: Math.max(110, Math.ceil((maxYVal + 15) / 25) * 25),
            grid: {
              color: THEME.grid
            },
            border: {
              display: false
            },
            ticks: {
              color: THEME.muted,
              font: { size: 11, family: THEME.font },
              callback(value) {
                return formatNumber(value, 0);
              }
            }
          }
        }
      },
      plugins: isNarrow ? [aqiThresholdPlugin] : [aqiThresholdPlugin, directEndLabelsPlugin]
    });
  }

  function renderHourlyChart() {
    const canvas = document.getElementById('hourly-chart');
    const headingEl = document.getElementById('hourly-heading');
    const summaryEl = document.getElementById('hourly-summary');
    const sparseNoteEl = document.getElementById('hourly-sparse-note');
    const emptyEl = document.getElementById('hourly-empty');
    const chartBox = document.getElementById('hourly-chart-box');
    if (!canvas || !state.data) return;

    const selected = getSelectedCity();
    if (!selected) return;

    if (headingEl) {
      headingEl.textContent = t('hourlyTitle', getCityName(selected));
    }
    canvas.setAttribute('aria-label', t('hourlyAria', getCityName(selected)));

    const allEntries = Array.from({ length: 24 }, (_, h) => {
      const raw = selected.hourlyAvgPm25[h];
      return {
        hour: h,
        label: `${pad2(h)}:00`,
        value: typeof raw === 'number' && Number.isFinite(raw) ? raw : null
      };
    });

    const validEntries = allEntries.filter((entry) => entry.value !== null);
    let maxVal = -Infinity;
    let maxHour = -1;
    let minVal = Infinity;
    let minHour = -1;

    validEntries.forEach((entry) => {
      if (entry.value > maxVal) {
        maxVal = entry.value;
        maxHour = entry.hour;
      }
      if (entry.value < minVal) {
        minVal = entry.value;
        minHour = entry.hour;
      }
    });

    if (summaryEl) {
      if (validEntries.length === 0) {
        summaryEl.textContent = t('hourlySummaryEmpty');
      } else {
        summaryEl.textContent = t(
          'hourlySummaryText',
          `${pad2(maxHour)}:00`,
          formatNumber(maxVal, 1),
          `${pad2(minHour)}:00`,
          formatNumber(minVal, 1)
        );
      }
    }

    if (state.hourlyChart) {
      state.hourlyChart.destroy();
      state.hourlyChart = null;
    }

    const isEmpty = validEntries.length === 0;
    const isSparse = validEntries.length > 0 && validEntries.length < SPARSE_HOURLY_THRESHOLD;
    emptyEl.textContent = t('hourlySummaryEmpty');
    emptyEl.classList.toggle('is-hidden', !isEmpty);
    sparseNoteEl.textContent = isSparse ? t('hourlySparseNote', formatNumber(validEntries.length, 0)) : '';
    sparseNoteEl.classList.toggle('is-hidden', !isSparse);
    chartBox.classList.toggle('is-hidden', isEmpty || typeof window.Chart !== 'function');

    if (isEmpty || typeof window.Chart !== 'function') {
      return;
    }

    const plotted = isSparse ? validEntries : allEntries;
    const labels = plotted.map((entry) => entry.label);
    const values = plotted.map((entry) => entry.value);
    const animDuration = prefersReducedMotion() ? 0 : (state.hourlyDrawnOnce ? 150 : 300);
    state.hourlyDrawnOnce = true;

    state.hourlyChart = new window.Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: t('hourlyLegendNormal'),
            data: values,
            backgroundColor: (context) => hourlyBarFill(plotted[context.dataIndex]?.hour === maxHour)(context),
            borderWidth: 0,
            borderRadius: { topLeft: 6, topRight: 6 },
            borderSkipped: 'bottom',
            maxBarThickness: 22
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: animDuration ? { duration: animDuration, easing: 'easeOutQuart' } : false,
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
                const entry = plotted[items[0].dataIndex];
                const base = items[0].label;
                return entry && entry.hour === maxHour ? `${base} — ${t('hourlyLegendPeak')}` : base;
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
            border: {
              color: THEME.axis
            },
            ticks: {
              autoSkip: !isSparse,
              maxRotation: 0,
              maxTicksLimit: 8,
              color: THEME.muted,
              font: { size: 11, family: THEME.font },
              callback(value, index) {
                const lbl = this.getLabelForValue(value);
                if (isSparse) return lbl;
                return index % 3 === 0 ? `${lbl.slice(0, 2)}h` : '';
              }
            }
          },
          y: {
            beginAtZero: true,
            suggestedMax: Math.max(18, Math.ceil(maxVal * 1.15)),
            grid: {
              color: THEME.grid
            },
            border: {
              display: false
            },
            ticks: {
              color: THEME.muted,
              font: { size: 11, family: THEME.font },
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

  function renderFooterSource() {
    const sourceEl = document.getElementById('footer-source');
    if (!sourceEl) return;
    if (state.data && state.data.source) {
      sourceEl.textContent = t('footerSource', state.data.source);
    } else {
      sourceEl.textContent = t('footerSourceDefault');
    }
  }

  // Keep Chart.js off the initial request path. Always read the latest selection
  // when the script finishes, even if the user changed city while it loaded.
  function renderCharts() {
    if (state.chartStatus === 'idle' || !state.data || state.overview.empty) return;
    const status = document.getElementById('chart-status');
    if (status) {
      status.hidden = state.chartStatus === 'ready';
      status.textContent = status.hidden ? '' : t(state.chartStatus === 'loading' ? 'chartsLoading' : 'chartsFailed');
    }
    if (state.chartStatus === 'loading') return;
    renderTrendChart();
    renderHourlyChart();
  }

  function setupCharts() {
    const history = document.getElementById('history');
    let observer;
    function load() {
      if (state.chartStatus !== 'idle') return;
      observer?.disconnect();
      state.chartStatus = 'loading';
      renderCharts();
      const script = document.createElement('script');
      script.src = 'assets/vendor/chart.umd.min.js';
      script.onload = script.onerror = () => {
        state.chartStatus = typeof window.Chart === 'function' ? 'ready' : 'failed';
        renderCharts();
      };
      document.head.append(script);
    }
    if (location.hash === '#history' || !window.IntersectionObserver) {
      load();
      return;
    }
    observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) load();
    }, { rootMargin: '700px 0px' });
    observer.observe(history);
    history.addEventListener('focusin', load, { once: true });
    document.querySelectorAll('a[href="#history"]').forEach(link => {
      link.addEventListener('click', load, { once: true });
    });
  }

  function renderDashboard() {
    const loadingEl = document.getElementById('loading-state');
    const contentEl = document.getElementById('dashboard-content');
    const fallbackEl = document.getElementById('fallback-header');
    const emptyEl = document.getElementById('empty-state');
    const focusedId = document.activeElement?.id;

    renderDataStatus();
    renderFooterSource();

    if (!state.data) {
      return;
    }

    if (loadingEl) {
      loadingEl.setAttribute('aria-busy', 'false');
      loadingEl.classList.add('is-hidden');
    }
    const empty = state.overview.empty;
    const showingDashboard = !empty && contentEl.classList.contains('is-hidden');
    emptyEl.classList.toggle('is-hidden', !empty || Boolean(state.lastErrorKey));
    contentEl.classList.toggle('is-hidden', empty);
    document.getElementById('city-hero')?.classList.toggle('is-hidden', empty);
    if (fallbackEl) {
      fallbackEl.classList.toggle('is-hidden', !empty);
    }
    if (empty) return;

    renderLead();
    renderLocatorAndSummary();
    renderLocationsTable();
    renderCharts();
    if (showingDashboard) {
      const section = window.location.hash.slice(1);
      if (section === 'history' || section === 'locations-heading') {
        document.getElementById(section)?.scrollIntoView({ block: 'start' });
      }
    }
    if (focusedId && document.activeElement === document.body) {
      document.getElementById(focusedId)?.focus({ preventScroll: true });
    }
  }

  async function fetchDashboard() {
    if (state.fetching) return;
    state.fetching = true;
    try {
      let response;
      try {
        response = await window.fetch(DATA_URL, { headers: { Accept: 'application/json' } });
      } catch {
        showErrorState('fetchErrorNetwork');
        return;
      }
      if (!response.ok) {
        showErrorState('fetchErrorHttp', response.status);
        return;
      }
      let validated;
      try {
        validated = normalizeDashboard(await response.json());
      } catch {
        showErrorState('fetchErrorInvalid');
        return;
      }
      if (!validated) {
        showErrorState('fetchErrorInvalid');
        return;
      }

      state.data = validated;
      state.overview = summarizeOverview(validated.cities);
      const mode = response.headers.get('X-AQI-Data-Mode');
      state.dataMode = mode === 'fixture' || mode === 'preview' ? mode : null;
      state.lastFetchAt = Date.now();
      state.selectedCityId ??= cityIdFromUrl(validated.cities);

      clearErrorState();
      renderDashboard();
    } finally {
      state.fetching = false;
    }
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

  function setSortBy(nextSort) {
    if (state.sortBy === nextSort) return;
    state.sortBy = nextSort;
    state.animateRows = true;
    renderLocationsTable();
  }

  function init() {
    applyStaticI18n();

    const btnVi = document.getElementById('lang-vi');
    const btnEn = document.getElementById('lang-en');
    if (btnVi) btnVi.addEventListener('click', () => setLanguage('vi'));
    if (btnEn) btnEn.addEventListener('click', () => setLanguage('en'));

    setupReveal();

    if (document.body.getAttribute('data-page') !== 'dashboard') {
      return;
    }

    state.updateLocator = createCityLocator(document.getElementById('locator-area'), selectCity);
    window.addEventListener('popstate', restoreCityFromUrl);
    if (document.querySelector('.header-nav a[href="#main-content"]')) setupSectionNav();
    setupBarsObserver();
    setupCharts();
    compactTrendViewport.addEventListener('change', () => {
      if (state.trendChart) renderTrendChart();
    });
    document.getElementById('hero-location').addEventListener('change', (event) => selectCity(event.currentTarget.value));

    const searchInput = document.getElementById('location-search');
    const clearSearch = () => {
      searchInput.value = '';
      renderLocationsTable();
      searchInput.focus();
    };
    searchInput.addEventListener('input', renderLocationsTable);
    searchInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing || !searchInput.value.trim()) return;
      const matches = document.querySelectorAll('#locations-body .loc-row__btn');
      if (matches.length === 1) matches[0].click();
    });
    document.getElementById('location-clear').addEventListener('click', clearSearch);
    document.getElementById('location-empty-reset').addEventListener('click', clearSearch);

    document.getElementById('sort-aqi').addEventListener('click', () => setSortBy('aqi'));
    document.getElementById('sort-pm25').addEventListener('click', () => setSortBy('pm25'));
    document.getElementById('sort-name').addEventListener('click', () => setSortBy('name'));

    document.getElementById('locations-more').addEventListener('click', () => {
      state.locationsExpanded = !state.locationsExpanded;
      state.animateRows = true;
      renderLocationsTable();
    });

    document.getElementById('compare-location').addEventListener('change', (event) => {
      state.comparisonCityId = event.currentTarget.value;
      renderTrendChart();
    });
    const rangeControls = document.querySelectorAll('#trend-window [data-hours]');
    for (const button of rangeControls) {
      button.addEventListener('click', () => {
        const hours = Number(button.dataset.hours) || null;
        if (hours === state.trendHours) return;
        state.trendHours = hours;
        for (const option of rangeControls) option.setAttribute('aria-pressed', String(option === button));
        renderTrendChart();
      });
    }

    function retry() {
      clearErrorState();
      if (!state.overview || state.overview.empty) {
        const loadingEl = document.getElementById('loading-state');
        loadingEl.setAttribute('aria-busy', 'true');
        loadingEl.classList.remove('is-hidden');
        document.getElementById('empty-state').classList.add('is-hidden');
      }
      fetchDashboard();
    }
    document.getElementById('retry-btn').addEventListener('click', retry);
    document.getElementById('empty-retry').addEventListener('click', retry);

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
        renderDataStatus();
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
