// Fixed list of monitored cities. URLs are never accepted from outside input.
export const CITIES = Object.freeze([
  { id: 'hcm', name: 'TP. Hồ Chí Minh', nameEn: 'Ho Chi Minh City', lat: 10.8231, lon: 106.6297 },
  { id: 'hanoi', name: 'Hà Nội', nameEn: 'Hanoi', lat: 21.0285, lon: 105.8542 },
  { id: 'danang', name: 'Đà Nẵng', nameEn: 'Da Nang', lat: 16.0544, lon: 108.2022 },
  { id: 'cantho', name: 'Cần Thơ', nameEn: 'Can Tho', lat: 10.0452, lon: 105.7469 },
  { id: 'haiphong', name: 'Hải Phòng', nameEn: 'Hai Phong', lat: 20.8449, lon: 106.6881 },
]);

export function findCity(id) {
  return CITIES.find((c) => c.id === id);
}
