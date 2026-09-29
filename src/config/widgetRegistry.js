/**
 * Widget Registry Configuration
 * Defines all available dashboard widgets with IDs, default state, and ordering.
 */

export const WIDGET_REGISTRY = [
  { id: 'w-weather', title: 'Current Weather Overview', category: 'Weather', enabled: true, order: 1 },
  { id: 'w-thermal', title: 'Human Thermal Stress Hub (WBGT / UTCI)', category: 'Heat Intelligence', enabled: true, order: 2 },
  { id: 'w-aqi', title: 'Air Quality Index (AQI Breakdown)', category: 'Environment', enabled: true, order: 3 },
  { id: 'w-compass', title: 'Live Wind Compass Direction', category: 'Weather', enabled: true, order: 4 },
  { id: 'w-hourly', title: '24-Hour Forecast & Heat Curve', category: 'Forecast', enabled: true, order: 5 },
  { id: 'w-daily', title: '7-Day Outlook & Risk Trend', category: 'Forecast', enabled: true, order: 6 },
  { id: 'w-spray', title: 'Farmer Spray Suitability Calculator', category: 'Agriculture', enabled: true, order: 7 },
  { id: 'w-irrigation', title: 'Irrigation & Soil Metrics Advisor', category: 'Agriculture', enabled: true, order: 8 },
  { id: 'w-crop', title: 'Crop Thermal Advisory', category: 'Agriculture', enabled: true, order: 9 },
  { id: 'w-travel', title: 'Travel Route & Dynamic Packing List', category: 'Travel', enabled: false, order: 10 },
  { id: 'w-road', title: 'Highway Road Surface Heat Risks', category: 'Travel', enabled: false, order: 11 },
];
