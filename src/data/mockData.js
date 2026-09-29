/**
 * Comprehensive Mock Data Engine for MAUSAM+
 * Indian Metropolitan & Regional Cities, Hyperlocal GIS Wards, Agricultural Data, Travel Routes.
 */

export const CITIES_DATA = {
  Nagpur: {
    name: 'Nagpur',
    state: 'Maharashtra',
    lat: 21.1458,
    lng: 79.0882,
    temp: 42.5,
    condition: 'Sunny / Extreme Heatwave',
    high: 44.2,
    low: 29.8,
    humidity: 34,
    windSpeed: 14,
    windDirection: 295, // NW
    windCompass: 'NW',
    pressure: 1006,
    uvIndex: 11, // Extreme
    solarRadiation: 940,
    soilMoisture: 18, // %
    evapotranspiration: 7.8, // mm/day
    dewPoint: 21.4,
    aqi: 142,
    aqiStatus: 'Moderate',
    pm25: 48,
    pm10: 110,
    no2: 24,
    o3: 62,
    co: 1.1,
    heatwaveActive: true,
    heatwaveNotice: 'Severe heatwave alert in effect across Vidarbha region. Peak temperatures reaching 44°C between 12:00 PM and 4:30 PM.',
    
    hourlyForecast: [
      { time: '06:00', temp: 31, feels: 33, wbgt: 25.1, pop: 0, condition: 'Sunny' },
      { time: '09:00', temp: 36, feels: 39, wbgt: 28.4, pop: 0, condition: 'Sunny' },
      { time: '12:00', temp: 42, feels: 46, wbgt: 31.8, pop: 5, condition: 'Severe Heat' },
      { time: '15:00', temp: 44, feels: 48, wbgt: 33.2, pop: 5, condition: 'Extreme Heat' },
      { time: '18:00', temp: 39, feels: 42, wbgt: 29.5, pop: 10, condition: 'Clear Sky' },
      { time: '21:00', temp: 34, feels: 37, wbgt: 27.2, pop: 0, condition: 'Warm Night' },
      { time: '00:00', temp: 32, feels: 34, wbgt: 26.0, pop: 0, condition: 'Clear' },
    ],

    dailyForecast: [
      { day: 'Today', maxTemp: 44, minTemp: 30, wbgtMax: 33.2, risk: 'EXTREME', condition: 'Heatwave', rainChance: 5 },
      { day: 'Tue', maxTemp: 45, minTemp: 31, wbgtMax: 34.0, risk: 'EXTREME', condition: 'Severe Heat', rainChance: 0 },
      { day: 'Wed', maxTemp: 43, minTemp: 29, wbgtMax: 32.1, risk: 'HIGH', condition: 'Sunny', rainChance: 10 },
      { day: 'Thu', maxTemp: 41, minTemp: 28, wbgtMax: 30.5, risk: 'HIGH', condition: 'Partly Cloudy', rainChance: 20 },
      { day: 'Fri', maxTemp: 39, minTemp: 27, wbgtMax: 29.0, risk: 'CAUTION', condition: 'Dust Storm', rainChance: 35 },
      { day: 'Sat', maxTemp: 38, minTemp: 26, wbgtMax: 28.2, risk: 'CAUTION', condition: 'Thunderstorm', rainChance: 60 },
      { day: 'Sun', maxTemp: 37, minTemp: 25, wbgtMax: 27.5, risk: 'NORMAL', condition: 'Light Rain', rainChance: 70 },
    ],

    wards: [
      { id: 'ngp-1', name: 'Dharampeth Ward 12', lat: 21.1415, lng: 79.0620, heatIndex: 47.5, wbgt: 32.8, treeCoverPct: 22, popDensity: 14200, riskLevel: 'HIGH', coolingCenters: 4, waterKiosks: 9, hospitalBeds: 45 },
      { id: 'ngp-2', name: 'Sitabuldi Central Ward 4', lat: 21.1460, lng: 79.0850, heatIndex: 51.2, wbgt: 34.5, treeCoverPct: 6, popDensity: 28500, riskLevel: 'EXTREME', coolingCenters: 2, waterKiosks: 14, hospitalBeds: 90 },
      { id: 'ngp-3', name: 'Mahal Heritage Ward 8', lat: 21.1430, lng: 79.1020, heatIndex: 49.8, wbgt: 33.9, treeCoverPct: 9, popDensity: 32100, riskLevel: 'EXTREME', coolingCenters: 3, waterKiosks: 11, hospitalBeds: 60 },
      { id: 'ngp-4', name: 'Lakadganj Ward 15', lat: 21.1550, lng: 79.1180, heatIndex: 48.3, wbgt: 33.1, treeCoverPct: 11, popDensity: 21000, riskLevel: 'HIGH', coolingCenters: 3, waterKiosks: 8, hospitalBeds: 30 },
      { id: 'ngp-5', name: 'Mangalwari North Ward 2', lat: 21.1820, lng: 79.0790, heatIndex: 44.5, wbgt: 30.2, treeCoverPct: 18, popDensity: 11500, riskLevel: 'CAUTION', coolingCenters: 5, waterKiosks: 7, hospitalBeds: 25 },
      { id: 'ngp-6', name: 'Mihan Tech Hub Zone', lat: 21.0600, lng: 79.0400, heatIndex: 43.1, wbgt: 29.5, treeCoverPct: 35, popDensity: 5200, riskLevel: 'NORMAL', coolingCenters: 6, waterKiosks: 15, hospitalBeds: 120 },
    ],

    sprayWindow: {
      status: 'Unsafe Afternoon / Optimal Early Morning',
      hours: [
        { hour: '05:00 - 08:00', recommendation: 'OPTIMAL', wind: 6, temp: 30, hum: 55, reason: 'Low wind, high humidity, safe for foliar spray.' },
        { hour: '08:00 - 11:00', recommendation: 'MARGINAL', wind: 11, temp: 36, hum: 40, reason: 'Rising temp causes rapid chemical evaporation.' },
        { hour: '11:00 - 17:00', recommendation: 'UNSAFE', wind: 18, temp: 43, hum: 30, reason: 'Severe heat stress & high wind drift. Do NOT spray.' },
        { hour: '17:00 - 19:30', recommendation: 'MARGINAL', wind: 9, temp: 38, hum: 38, reason: 'Cooling down, evening spray acceptable.' },
      ]
    },

    cropAdvisories: [
      { crop: 'Cotton (Kapas)', advisory: 'Apply light drip irrigation immediately during evening hours. Avoid nitrogenous fertilizers during extreme heat wave.', status: 'High Alert' },
      { crop: 'Nagpur Orange (Citrus)', advisory: 'Cover young plant basins with paddy straw mulch. Ensure 30-35 liters/tree irrigation daily.', status: 'Critical Mulching' },
      { crop: 'Soybean / Pulses', advisory: 'Monitor for bollworm & whitefly infestation post evening spray window.', status: 'Normal' },
    ]
  },

  'New Delhi': {
    name: 'New Delhi',
    state: 'Delhi NCR',
    lat: 28.6139,
    lng: 77.2090,
    temp: 43.8,
    condition: 'Dust Haze & Heatwave',
    high: 45.1,
    low: 31.0,
    humidity: 28,
    windSpeed: 18,
    windDirection: 270,
    windCompass: 'W',
    pressure: 1004,
    uvIndex: 12,
    solarRadiation: 980,
    soilMoisture: 14,
    evapotranspiration: 8.5,
    dewPoint: 19.8,
    aqi: 285,
    aqiStatus: 'Poor',
    pm25: 124,
    pm10: 240,
    no2: 45,
    o3: 88,
    co: 2.3,
    heatwaveActive: true,
    heatwaveNotice: 'Red Alert: Severe heatwave conditions with gusty Loo winds across Delhi NCR. Stay indoors during afternoon.',
    
    hourlyForecast: [
      { time: '06:00', temp: 32, feels: 34, wbgt: 26.0, pop: 0, condition: 'Hazy' },
      { time: '09:00', temp: 38, feels: 41, wbgt: 29.8, pop: 0, condition: 'Sunny' },
      { time: '12:00', temp: 43, feels: 47, wbgt: 33.1, pop: 0, condition: 'Extreme Heat' },
      { time: '15:00', temp: 45, feels: 49, wbgt: 34.6, pop: 0, condition: 'Severe Loo' },
      { time: '18:00', temp: 40, feels: 43, wbgt: 30.5, pop: 10, condition: 'Dust Storm' },
      { time: '21:00', temp: 36, feels: 39, wbgt: 28.1, pop: 0, condition: 'Warm Night' },
      { time: '00:00', temp: 33, feels: 35, wbgt: 26.8, pop: 0, condition: 'Hazy' },
    ],

    dailyForecast: [
      { day: 'Today', maxTemp: 45, minTemp: 31, wbgtMax: 34.6, risk: 'EXTREME', condition: 'Loo Heatwave', rainChance: 0 },
      { day: 'Tue', maxTemp: 46, minTemp: 32, wbgtMax: 35.2, risk: 'EXTREME', condition: 'Severe Heat', rainChance: 0 },
      { day: 'Wed', maxTemp: 44, minTemp: 30, wbgtMax: 33.0, risk: 'EXTREME', condition: 'Dust Haze', rainChance: 10 },
      { day: 'Thu', maxTemp: 42, minTemp: 29, wbgtMax: 31.4, risk: 'HIGH', condition: 'Partly Cloudy', rainChance: 20 },
      { day: 'Fri', maxTemp: 40, minTemp: 28, wbgtMax: 29.8, risk: 'HIGH', condition: 'Thunderstorm', rainChance: 40 },
      { day: 'Sat', maxTemp: 38, minTemp: 27, wbgtMax: 28.5, risk: 'CAUTION', condition: 'Light Rain', rainChance: 65 },
      { day: 'Sun', maxTemp: 37, minTemp: 26, wbgtMax: 27.6, risk: 'NORMAL', condition: 'Showers', rainChance: 80 },
    ],

    wards: [
      { id: 'del-1', name: 'Connaught Place Zone 1', lat: 28.6315, lng: 77.2167, heatIndex: 50.1, wbgt: 34.1, treeCoverPct: 15, popDensity: 22000, riskLevel: 'EXTREME', coolingCenters: 5, waterKiosks: 20, hospitalBeds: 150 },
      { id: 'del-2', name: 'Chandni Chowk Old Delhi', lat: 28.6506, lng: 77.2303, heatIndex: 53.4, wbgt: 35.8, treeCoverPct: 3, popDensity: 45000, riskLevel: 'EXTREME', coolingCenters: 2, waterKiosks: 15, hospitalBeds: 80 },
      { id: 'del-3', name: 'Dwarka Sub-City Zone 8', lat: 28.5921, lng: 77.0460, heatIndex: 46.2, wbgt: 31.5, treeCoverPct: 24, popDensity: 13500, riskLevel: 'HIGH', coolingCenters: 8, waterKiosks: 18, hospitalBeds: 110 },
      { id: 'del-4', name: 'Rohini Sector 16', lat: 28.7320, lng: 77.1180, heatIndex: 47.9, wbgt: 32.7, treeCoverPct: 12, popDensity: 26000, riskLevel: 'HIGH', coolingCenters: 4, waterKiosks: 12, hospitalBeds: 70 },
    ],

    sprayWindow: {
      status: 'Unsafe Afternoon',
      hours: [
        { hour: '05:00 - 07:30', recommendation: 'OPTIMAL', wind: 5, temp: 31, hum: 50, reason: 'Early morning mild winds.' },
        { hour: '07:30 - 18:00', recommendation: 'UNSAFE', wind: 20, temp: 44, hum: 25, reason: 'Strong dry Loo winds & heat cause chemical drift.' },
        { hour: '18:00 - 20:00', recommendation: 'MARGINAL', wind: 12, temp: 39, hum: 35, reason: 'Dust clearing, moderate evening window.' }
      ]
    },

    cropAdvisories: [
      { crop: 'Zaid Crops / Vegetables', advisory: 'Frequent micro-sprinkler irrigation required to prevent blossom drop.', status: 'Critical' },
      { crop: 'Paddy Seedlings', advisory: 'Maintain standing water (3-5 cm) in nursery beds to protect young roots from soil overheating.', status: 'High Alert' },
    ]
  },

  Mumbai: {
    name: 'Mumbai',
    state: 'Maharashtra',
    lat: 19.0760,
    lng: 72.8777,
    temp: 35.2,
    condition: 'Humid & Muggy Heat',
    high: 36.5,
    low: 28.5,
    humidity: 78,
    windSpeed: 16,
    windDirection: 240,
    windCompass: 'WSW',
    pressure: 1009,
    uvIndex: 10,
    solarRadiation: 860,
    soilMoisture: 32,
    evapotranspiration: 5.2,
    dewPoint: 26.8,
    aqi: 95,
    aqiStatus: 'Satisfactory',
    pm25: 32,
    pm10: 68,
    no2: 18,
    o3: 42,
    co: 0.8,
    heatwaveActive: false,
    heatwaveNotice: 'High humidity caution: Heat Index feels like 46°C due to 78% coastal moisture.',
    
    hourlyForecast: [
      { time: '06:00', temp: 29, feels: 35, wbgt: 27.5, pop: 10, condition: 'Humid' },
      { time: '09:00', temp: 32, feels: 41, wbgt: 30.2, pop: 10, condition: 'Sunny' },
      { time: '12:00', temp: 35, feels: 46, wbgt: 33.4, pop: 20, condition: 'Humid Heat' },
      { time: '15:00', temp: 36, feels: 47, wbgt: 33.8, pop: 15, condition: 'Muggy' },
      { time: '18:00', temp: 33, feels: 42, wbgt: 30.8, pop: 10, condition: 'Breezy' },
      { time: '21:00', temp: 31, feels: 38, wbgt: 29.0, pop: 5, condition: 'Warm Coastal' },
      { time: '00:00', temp: 30, feels: 36, wbgt: 28.1, pop: 5, condition: 'Humid' },
    ],

    dailyForecast: [
      { day: 'Today', maxTemp: 36, minTemp: 28, wbgtMax: 33.8, risk: 'HIGH', condition: 'Humid Heat', rainChance: 15 },
      { day: 'Tue', maxTemp: 36, minTemp: 29, wbgtMax: 34.0, risk: 'HIGH', condition: 'Muggy', rainChance: 20 },
      { day: 'Wed', maxTemp: 35, minTemp: 28, wbgtMax: 33.1, risk: 'HIGH', condition: 'Partly Cloudy', rainChance: 30 },
      { day: 'Thu', maxTemp: 34, minTemp: 27, wbgtMax: 31.8, risk: 'CAUTION', condition: 'Coastal Breeze', rainChance: 40 },
      { day: 'Fri', maxTemp: 33, minTemp: 27, wbgtMax: 30.5, risk: 'CAUTION', condition: 'Humid Showers', rainChance: 55 },
      { day: 'Sat', maxTemp: 32, minTemp: 26, wbgtMax: 29.2, risk: 'NORMAL', condition: 'Thunderstorms', rainChance: 75 },
      { day: 'Sun', maxTemp: 31, minTemp: 26, wbgtMax: 28.5, risk: 'NORMAL', condition: 'Heavy Rain', rainChance: 85 },
    ],

    wards: [
      { id: 'mum-1', name: 'Dadar Commercial Hub', lat: 19.0178, lng: 72.8478, heatIndex: 47.8, wbgt: 33.6, treeCoverPct: 10, popDensity: 38000, riskLevel: 'HIGH', coolingCenters: 6, waterKiosks: 25, hospitalBeds: 200 },
      { id: 'mum-2', name: 'Dharavi Central Zone', lat: 19.0400, lng: 72.8500, heatIndex: 51.5, wbgt: 35.1, treeCoverPct: 2, popDensity: 95000, riskLevel: 'EXTREME', coolingCenters: 3, waterKiosks: 18, hospitalBeds: 75 },
      { id: 'mum-3', name: 'Bandra West Coastal', lat: 19.0600, lng: 72.8300, heatIndex: 43.5, wbgt: 30.4, treeCoverPct: 20, popDensity: 19000, riskLevel: 'CAUTION', coolingCenters: 4, waterKiosks: 12, hospitalBeds: 90 },
      { id: 'mum-4', name: 'Andheri East Industrial', lat: 19.1190, lng: 72.8690, heatIndex: 48.9, wbgt: 33.9, treeCoverPct: 8, popDensity: 42000, riskLevel: 'EXTREME', coolingCenters: 5, waterKiosks: 22, hospitalBeds: 130 },
    ],

    sprayWindow: {
      status: 'Marginal Due to High Humidity',
      hours: [
        { hour: '06:00 - 09:00', recommendation: 'OPTIMAL', wind: 8, temp: 30, hum: 82, reason: 'Gentle sea breeze, suitable for horticulture.' },
        { hour: '09:00 - 16:00', recommendation: 'MARGINAL', wind: 16, temp: 35, hum: 75, reason: 'High temperature index and humidity reduce spray absorption efficiency.' },
        { hour: '16:00 - 19:00', recommendation: 'OPTIMAL', wind: 10, temp: 32, hum: 80, reason: 'Cooling evening onshore breeze.' }
      ]
    },

    cropAdvisories: [
      { crop: 'Horticulture & Coconut', advisory: 'Check for fungal rust development due to combined 35°C temp and 78% RH.', status: 'Fungicide Warning' },
      { crop: 'Vegetables (Konkan Belt)', advisory: 'Ensure adequate drainage before early pre-monsoon showers.', status: 'Normal' },
    ]
  },

  Pune: {
    name: 'Pune',
    state: 'Maharashtra',
    lat: 18.5204,
    lng: 73.8567,
    temp: 38.6,
    condition: 'Sunny / Warm Breeze',
    high: 40.2,
    low: 24.5,
    humidity: 42,
    windSpeed: 12,
    windDirection: 260,
    windCompass: 'W',
    pressure: 1011,
    uvIndex: 11,
    solarRadiation: 910,
    soilMoisture: 22,
    evapotranspiration: 6.8,
    dewPoint: 21.0,
    aqi: 110,
    aqiStatus: 'Moderate',
    pm25: 42,
    pm10: 88,
    no2: 22,
    o3: 54,
    co: 0.9,
    heatwaveActive: false,
    heatwaveNotice: 'Moderate heat stress warning. Afternoon temperatures peaking above 40°C.',
    
    hourlyForecast: [
      { time: '06:00', temp: 26, feels: 27, wbgt: 21.5, pop: 0, condition: 'Pleasant' },
      { time: '09:00', temp: 32, feels: 34, wbgt: 25.8, pop: 0, condition: 'Sunny' },
      { time: '12:00', temp: 38, feels: 41, wbgt: 29.8, pop: 5, condition: 'Hot' },
      { time: '15:00', temp: 40, feels: 43, wbgt: 31.0, pop: 10, condition: 'Peak Heat' },
      { time: '18:00', temp: 35, feels: 37, wbgt: 26.5, pop: 10, condition: 'Clear' },
      { time: '21:00', temp: 30, feels: 31, wbgt: 23.8, pop: 0, condition: 'Cool Breeze' },
      { time: '00:00', temp: 27, feels: 28, wbgt: 22.1, pop: 0, condition: 'Clear' },
    ],

    dailyForecast: [
      { day: 'Today', maxTemp: 40, minTemp: 24, wbgtMax: 31.0, risk: 'HIGH', condition: 'Hot & Clear', rainChance: 5 },
      { day: 'Tue', maxTemp: 41, minTemp: 25, wbgtMax: 31.8, risk: 'HIGH', condition: 'Sunny', rainChance: 5 },
      { day: 'Wed', maxTemp: 39, minTemp: 24, wbgtMax: 30.0, risk: 'CAUTION', condition: 'Partly Cloudy', rainChance: 15 },
      { day: 'Thu', maxTemp: 38, minTemp: 23, wbgtMax: 28.9, risk: 'CAUTION', condition: 'Evening Clouds', rainChance: 25 },
      { day: 'Fri', maxTemp: 36, minTemp: 23, wbgtMax: 27.5, risk: 'NORMAL', condition: 'Thunderstorm', rainChance: 45 },
      { day: 'Sat', maxTemp: 35, minTemp: 22, wbgtMax: 26.8, risk: 'NORMAL', condition: 'Rain Showers', rainChance: 65 },
      { day: 'Sun', maxTemp: 34, minTemp: 22, wbgtMax: 26.0, risk: 'NORMAL', condition: 'Light Rain', rainChance: 60 },
    ],

    wards: [
      { id: 'pne-1', name: 'Shivajinagar Ward 6', lat: 18.5314, lng: 73.8446, heatIndex: 42.1, wbgt: 29.8, treeCoverPct: 26, popDensity: 16500, riskLevel: 'CAUTION', coolingCenters: 5, waterKiosks: 12, hospitalBeds: 120 },
      { id: 'pne-2', name: 'Hadapsar Industrial Zone', lat: 18.5089, lng: 73.9260, heatIndex: 46.5, wbgt: 32.1, treeCoverPct: 10, popDensity: 29000, riskLevel: 'HIGH', coolingCenters: 3, waterKiosks: 10, hospitalBeds: 80 },
    ],

    sprayWindow: {
      status: 'Optimal Morning & Evening',
      hours: [
        { hour: '06:00 - 10:00', recommendation: 'OPTIMAL', wind: 7, temp: 29, hum: 60, reason: 'Ideal temp and low wind speed.' },
        { hour: '10:00 - 16:30', recommendation: 'MARGINAL', wind: 14, temp: 39, hum: 38, reason: 'High heat index.' },
        { hour: '16:30 - 19:30', recommendation: 'OPTIMAL', wind: 8, temp: 33, hum: 48, reason: 'Cooling evening breeze.' }
      ]
    },

    cropAdvisories: [
      { crop: 'Sugarcane', advisory: 'Maintain trash mulching in ratoon crop to conserve soil moisture.', status: 'Active' },
      { crop: 'Pomegranate / Grape', advisory: 'Apply kaolin spray (5%) to protect fruit canopy from sun scald.', status: 'Sun Scald Protection' }
    ]
  },

  Jaipur: {
    name: 'Jaipur',
    state: 'Rajasthan',
    lat: 26.9124,
    lng: 75.7873,
    temp: 44.5,
    condition: 'Arid Desert Heatwave',
    high: 46.0,
    low: 32.0,
    humidity: 22,
    windSpeed: 20,
    windDirection: 280,
    windCompass: 'W',
    pressure: 1002,
    uvIndex: 12,
    solarRadiation: 995,
    soilMoisture: 10,
    evapotranspiration: 9.2,
    dewPoint: 17.5,
    aqi: 210,
    aqiStatus: 'Poor',
    pm25: 98,
    pm10: 195,
    no2: 32,
    o3: 75,
    co: 1.8,
    heatwaveActive: true,
    heatwaveNotice: 'Severe Arid Heatwave: WBGT exceeding 34°C. High risk of solar stroke for outdoor workers.',
    
    hourlyForecast: [
      { time: '06:00', temp: 33, feels: 35, wbgt: 26.5, pop: 0, condition: 'Sunny' },
      { time: '09:00', temp: 40, feels: 43, wbgt: 30.8, pop: 0, condition: 'Hot' },
      { time: '12:00', temp: 44, feels: 48, wbgt: 33.8, pop: 0, condition: 'Severe Heat' },
      { time: '15:00', temp: 46, feels: 50, wbgt: 35.1, pop: 0, condition: 'Extreme Loo' },
      { time: '18:00', temp: 42, feels: 44, wbgt: 31.2, pop: 5, condition: 'Dusty Sky' },
      { time: '21:00', temp: 37, feels: 39, wbgt: 28.5, pop: 0, condition: 'Hot Night' },
      { time: '00:00', temp: 34, feels: 36, wbgt: 27.1, pop: 0, condition: 'Clear' },
    ],

    dailyForecast: [
      { day: 'Today', maxTemp: 46, minTemp: 32, wbgtMax: 35.1, risk: 'EXTREME', condition: 'Severe Heatwave', rainChance: 0 },
      { day: 'Tue', maxTemp: 46, minTemp: 33, wbgtMax: 35.5, risk: 'EXTREME', condition: 'Desert Heat', rainChance: 0 },
      { day: 'Wed', maxTemp: 45, minTemp: 31, wbgtMax: 34.0, risk: 'EXTREME', condition: 'Sunny', rainChance: 0 },
      { day: 'Thu', maxTemp: 43, minTemp: 30, wbgtMax: 32.2, risk: 'HIGH', condition: 'Dust Storm', rainChance: 15 },
      { day: 'Fri', maxTemp: 41, minTemp: 29, wbgtMax: 30.5, risk: 'HIGH', condition: 'Partly Cloudy', rainChance: 25 },
      { day: 'Sat', maxTemp: 39, minTemp: 28, wbgtMax: 29.0, risk: 'CAUTION', condition: 'Thunderstorm', rainChance: 45 },
      { day: 'Sun', maxTemp: 38, minTemp: 27, wbgtMax: 28.2, risk: 'CAUTION', condition: 'Light Rain', rainChance: 50 },
    ],

    wards: [
      { id: 'jpr-1', name: 'Pink City Walled Ward 3', lat: 26.9220, lng: 75.8230, heatIndex: 52.8, wbgt: 35.2, treeCoverPct: 4, popDensity: 41000, riskLevel: 'EXTREME', coolingCenters: 3, waterKiosks: 16, hospitalBeds: 95 },
      { id: 'jpr-2', name: 'Malviya Nagar Sector 4', lat: 26.8520, lng: 75.8130, heatIndex: 46.8, wbgt: 32.0, treeCoverPct: 22, popDensity: 14500, riskLevel: 'HIGH', coolingCenters: 6, waterKiosks: 14, hospitalBeds: 110 },
    ],

    sprayWindow: {
      status: 'Unsafe Afternoon',
      hours: [
        { hour: '04:30 - 07:30', recommendation: 'OPTIMAL', wind: 7, temp: 32, hum: 45, reason: 'Safe pre-dawn/dawn spray window.' },
        { hour: '07:30 - 18:30', recommendation: 'UNSAFE', wind: 22, temp: 45, hum: 20, reason: 'High desert winds and extreme thermal evaporation.' }
      ]
    },

    cropAdvisories: [
      { crop: 'Mustard / Bajra', advisory: 'Irrigate field crops at night. Apply zinc sulfate spray to bolster drought resistance.', status: 'Night Irrigation' }
    ]
  }
};

export const TRAVEL_ROUTES = [
  {
    id: 'route-1',
    name: 'Mumbai to Pune Expressway (NH 48)',
    origin: 'Mumbai',
    destination: 'Pune',
    distanceKm: 148,
    driveTimeHrs: '2h 45m',
    weatherHazard: 'High Asphalt Heat & Coastal Humidity',
    surfaceTempC: 54,
    asphaltMeltRisk: 'Moderate',
    visibilityKm: 10,
    packingItems: [
      'ORS & Electrolyte Hydration Pack (2L/person)',
      'Breathable Cotton Wear & UV Arm Sleeves',
      'Wide Brim Hat & Polarized Sunglasses',
      'High-SPF 50+ Sunscreen Lotion',
      'Portable Car Windshield Shade',
      'Light Waterproof Jacket (Pre-Monsoon)'
    ],
    waypoints: [
      { name: 'Navi Mumbai', temp: 36, condition: 'Humid Heat', hazard: 'High Traffic Urban Heat Island' },
      { name: 'Lonavala Ghats', temp: 31, condition: 'Pleasant Breeze', hazard: 'Sudden Fog / Mist' },
      { name: 'Kamshet', temp: 35, condition: 'Sunny', hazard: 'Clear Road' },
      { name: 'Pune Bypass', temp: 38, condition: 'Hot Sky', hazard: 'High Tire Blowout Risk' },
    ]
  },
  {
    id: 'route-2',
    name: 'Delhi to Jaipur Highway (NH 48)',
    origin: 'New Delhi',
    destination: 'Jaipur',
    distanceKm: 280,
    driveTimeHrs: '4h 30m',
    weatherHazard: 'Severe Loo Winds & Extreme Thermal Stress',
    surfaceTempC: 62,
    asphaltMeltRisk: 'CRITICAL HIGH',
    visibilityKm: 4,
    packingItems: [
      'Cold Water Flask (4L/person)',
      'Emergency Heat Exhaustion First Aid Kit',
      'Car Engine Coolant Check & Spare Water',
      'UV Shield Window Covers',
      'Dust Mask (PM2.5 protection during Loo dust storm)'
    ],
    waypoints: [
      { name: 'Gurugram', temp: 43, condition: 'Severe Heat', hazard: 'Urban Dust Haze' },
      { name: 'Rewari', temp: 44, condition: 'Loo Winds', hazard: 'Crosswind Hazard' },
      { name: 'Kotputli', temp: 45, condition: 'Extreme Heat', hazard: 'Asphalt Melt Risk' },
      { name: 'Shahpura', temp: 44, condition: 'Hot Dusty', hazard: 'Low Visibility' },
    ]
  },
  {
    id: 'route-3',
    name: 'Nagpur to Hyderabad Expressway (NH 44)',
    origin: 'Nagpur',
    destination: 'Hyderabad',
    distanceKm: 500,
    driveTimeHrs: '7h 15m',
    weatherHazard: 'Central India Heatwave Corridor',
    surfaceTempC: 58,
    asphaltMeltRisk: 'HIGH',
    visibilityKm: 8,
    packingItems: [
      'Thermal Insulated Water Jugs',
      'ORS / Coconut Water Packets',
      'Light Breathable Clothing',
      'Emergency Tire Pressure Gauge (Prevent Heat Blowouts)',
      'First Aid Gel for Heat Rash'
    ],
    waypoints: [
      { name: 'Hinganghat', temp: 43, condition: 'Extreme Heat', hazard: 'Severe Sun' },
      { name: 'Adilabad', temp: 44, condition: 'Severe Loo', hazard: 'Heatwave Corridor' },
      { name: 'Kamareddy', temp: 41, condition: 'Hot', hazard: 'Clear' },
    ]
  }
];
