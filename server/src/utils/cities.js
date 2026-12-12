export const INDIAN_CITIES = [
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.08, lng: 72.88, labelPosition: 'left' },
  { city: 'Delhi', state: 'Delhi', lat: 28.61, lng: 77.21, labelPosition: 'right' },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.97, lng: 77.59, labelPosition: 'right' },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.39, lng: 78.49, labelPosition: 'right' },
  { city: 'Pune', state: 'Maharashtra', lat: 18.52, lng: 73.86, labelPosition: 'bottom' },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.08, lng: 80.27, labelPosition: 'right' },
  { city: 'Kolkata', state: 'West Bengal', lat: 22.57, lng: 88.36, labelPosition: 'right' },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.02, lng: 72.57, labelPosition: 'left' },
  { city: 'Jaipur', state: 'Rajasthan', lat: 26.91, lng: 75.79, labelPosition: 'left' },
  { city: 'Surat', state: 'Gujarat', lat: 21.17, lng: 72.83, labelPosition: 'left' },
  { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.85, lng: 80.95, labelPosition: 'right' },
  { city: 'Kochi', state: 'Kerala', lat: 9.93, lng: 76.27, labelPosition: 'left' },
  { city: 'Chandigarh', state: 'Chandigarh', lat: 30.73, lng: 76.78, labelPosition: 'top' },
  { city: 'Indore', state: 'Madhya Pradesh', lat: 22.72, lng: 75.86, labelPosition: 'bottom' },
  { city: 'Nagpur', state: 'Maharashtra', lat: 21.15, lng: 79.09, labelPosition: 'right' },
];

export const CITY_COORDINATES = Object.fromEntries(
  INDIAN_CITIES.map(({ city, state, lat, lng, labelPosition }) => [
    city.toLowerCase(),
    { city, state, lat, lng, labelPosition },
  ])
);

export function getCityMeta(cityName) {
  if (!cityName) return null;
  return CITY_COORDINATES[String(cityName).trim().toLowerCase()] || null;
}
