import locations from './locations.json' with { type: 'json' };

// Fixed catalog of representative points. User input can only select known IDs.
export const CITIES = Object.freeze(locations.map((location) => Object.freeze(location)));
export const CITY_CONCURRENCY = 8;
export const AQI_ALARM_CITY_IDS = Object.freeze(['hcm', 'hanoi', 'danang', 'cantho', 'haiphong']);

export function findCity(id) {
  return CITIES.find((city) => city.id === id);
}
