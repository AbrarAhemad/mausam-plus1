/**
 * Real Weather Service powered by Open-Meteo APIs (Free, Real-time, No API key needed)
 * Enforces race-condition protection via AbortController, Request IDs & In-Flight Promise Deduplication.
 * ZERO hardcoded/mock fallback weather data.
 */

// WMO Weather Code Translator
export function decodeWMOCode(code) {
  switch (code) {
    case 0: return { condition: 'Clear Sky / Sunny', icon: 'sun', isHeat: true };
    case 1:
    case 2: return { condition: 'Partly Cloudy', icon: 'cloud-sun', isHeat: false };
    case 3: return { condition: 'Overcast', icon: 'cloud', isHeat: false };
    case 45:
    case 48: return { condition: 'Foggy / Hazy', icon: 'fog', isHeat: false };
    case 51:
    case 53:
    case 55: return { condition: 'Drizzle', icon: 'rain-light', isHeat: false };
    case 61:
    case 63:
    case 65: return { condition: 'Rain Showers', icon: 'rain', isHeat: false };
    case 80:
    case 81:
    case 82: return { condition: 'Heavy Rain / Downpour', icon: 'rain-heavy', isHeat: false };
    case 95:
    case 96:
    case 99: return { condition: 'Thunderstorm', icon: 'thunder', isHeat: false };
    default: return { condition: 'Clear Sky', icon: 'sun', isHeat: true };
  }
}

// Wind compass converter
export function getWindCompass(degrees) {
  if (degrees === undefined || degrees === null) return 'N/A';
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round((degrees % 360) / 22.5);
  return directions[index % 16];
}

const WEATHER_CACHE_KEY_MAP = 'mausam_plus_weather_cache_map_v7';

export class WeatherService {
  constructor() {
    this.cacheMap = this.loadCacheMap();
    this.currentWeatherData = null;
    this.listeners = new Set();
    this.lastFetchTime = null;
    this.isFetching = false;
    this.error = null;
    this.fetchRequestId = 0;
    this.activeCoordsKey = null;
    this.inFlightPromises = new Map();
    this.abortController = null;

    this.initSavedLocationWeather();
  }

  initSavedLocationWeather() {
    try {
      if (typeof window === 'undefined') return;
      const savedStr = localStorage.getItem('mausam_plus_location_v3');
      if (savedStr) {
        const savedLoc = JSON.parse(savedStr);
        if (savedLoc?.latitude && savedLoc?.longitude) {
          const cached = this.getCachedWeather(savedLoc.latitude, savedLoc.longitude);
          if (cached) {
            console.log('[Weather Init] Restored cached weather on startup for:', savedLoc.city);
            this.currentWeatherData = cached;
            this.lastFetchTime = cached.fetchTimestamp || Date.now();
          } else {
            console.log('[Weather Init] Setting initial isFetching=true for:', savedLoc.city);
            this.isFetching = true;
          }
          this.fetchWeatherData(savedLoc.latitude, savedLoc.longitude);
        }
      }
    } catch (e) {
      console.error('[Weather Init] Error initializing saved location weather:', e);
    }
  }

  getCoordKey(lat, lon) {
    if (lat === undefined || lon === undefined || lat === null || lon === null) return 'default';
    return `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  }

  loadCacheMap() {
    try {
      const cached = localStorage.getItem(WEATHER_CACHE_KEY_MAP);
      return cached ? JSON.parse(cached) : {};
    } catch (e) {
      return {};
    }
  }

  saveCacheMap() {
    try {
      localStorage.setItem(WEATHER_CACHE_KEY_MAP, JSON.stringify(this.cacheMap));
    } catch (e) {
      console.error('Failed to save weather cache map:', e);
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners() {
    this.listeners.forEach(fn => fn({
      weather: this.currentWeatherData,
      lastUpdated: this.lastFetchTime,
      isFetching: this.isFetching,
      error: this.error,
    }));
  }

  getCachedWeather(lat, lon) {
    const key = this.getCoordKey(lat, lon);
    const entry = this.cacheMap[key];
    if (entry && (Date.now() - entry.timestamp < 10 * 60 * 1000)) { // 10 min cache
      return entry.data;
    }
    return null;
  }

  async fetchWeatherData(latitude, longitude, forceBypassCache = false) {
    if (latitude === undefined || longitude === undefined || latitude === null || longitude === null) {
      return null;
    }

    const key = this.getCoordKey(latitude, longitude);

    // 1. If fetch for exact same coords is ALREADY in-flight, reuse that Promise!
    if (this.inFlightPromises.has(key) && !forceBypassCache) {
      console.log(`[WEATHER SERVICE] Reusing in-flight request for coords [${key}]`);
      return this.inFlightPromises.get(key);
    }

    // 2. Check coordinate cache first (unless force bypass)
    if (!forceBypassCache) {
      const cached = this.getCachedWeather(latitude, longitude);
      if (cached) {
        console.log(`[WEATHER SERVICE] Cache Hit for coords [${key}]`);
        this.currentWeatherData = cached;
        this.lastFetchTime = cached.fetchTimestamp || Date.now();
        this.isFetching = false;
        this.error = null;
        this.notifyListeners();
        return cached;
      }
    }

    // 3. If switching to DIFFERENT coordinates, abort previous fetch for old coordinates
    if (this.activeCoordsKey && this.activeCoordsKey !== key && this.abortController) {
      console.log(`[WEATHER SERVICE] Aborting previous request for [${this.activeCoordsKey}] to fetch [${key}]`);
      this.abortController.abort();
    }

    this.activeCoordsKey = key;
    this.abortController = new AbortController();
    const reqId = ++this.fetchRequestId;

    console.log(`[WEATHER REQUEST] Request ID: ${reqId} | Lat: ${latitude} | Lng: ${longitude} | Time: ${new Date().toISOString()}`);

    this.isFetching = true;
    this.error = null;
    this.notifyListeners();

    // Create the fetch promise and register in inFlightPromises map
    const fetchPromise = (async () => {
      try {
        // Query Open-Meteo with pressure_msl (mean sea level pressure, standard hPa) and visibility
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,surface_pressure,pressure_msl,wind_speed_10m,wind_direction_10m,shortwave_radiation,visibility&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation_probability,weather_code,surface_pressure,pressure_msl,wind_speed_10m,shortwave_radiation,visibility,soil_temperature_0cm,soil_moisture_0_to_7cm,et0_fao_evapotranspiration&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto`;

        const startTime = performance.now();
        const response = await fetch(url, { signal: this.abortController.signal });
        const latencyMs = Math.round(performance.now() - startTime);

        if (!response.ok) {
          throw new Error(`Weather API HTTP ${response.status}`);
        }

        const raw = await response.json();

        // Guard against out-of-order race conditions
        if (reqId !== this.fetchRequestId) {
          console.log(`[WEATHER SERVICE] Discarding stale response for Request ID ${reqId}`);
          return null;
        }

        const current = raw.current || {};
        const hourly = raw.hourly || {};
        const daily = raw.daily || {};

        console.log(`[WEATHER RESPONSE] Request ID: ${reqId} | Status: OK | Temp: ${current.temperature_2m}°C | Humidity: ${current.relative_humidity_2m}% | Wind: ${current.wind_speed_10m}km/h | Latency: ${latencyMs}ms`);

        const weatherInfo = decodeWMOCode(current.weather_code || 0);

        // Hourly Forecast (Next 24 Hours)
        const hourlyList = (hourly.time || []).slice(0, 24).map((t, idx) => {
          const timeStr = new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
          const hTemp = typeof hourly.temperature_2m?.[idx] === 'number' ? Math.round(hourly.temperature_2m[idx] * 10) / 10 : null;
          const hHum = typeof hourly.relative_humidity_2m?.[idx] === 'number' ? Math.round(hourly.relative_humidity_2m[idx]) : null;
          const hPop = typeof hourly.precipitation_probability?.[idx] === 'number' ? Math.round(hourly.precipitation_probability[idx]) : 0;
          const hCode = hourly.weather_code?.[idx] ?? 0;
          const hWind = typeof hourly.wind_speed_10m?.[idx] === 'number' ? Math.round(hourly.wind_speed_10m[idx]) : null;
          const hSolar = typeof hourly.shortwave_radiation?.[idx] === 'number' ? Math.round(hourly.shortwave_radiation[idx]) : 0;
          
          return {
            time: timeStr,
            rawTime: t,
            temp: hTemp,
            feels: hTemp,
            humidity: hHum,
            windSpeed: hWind,
            solarRadiation: hSolar,
            pop: hPop,
            condition: decodeWMOCode(hCode).condition,
          };
        });

        // Daily Forecast (7 Days)
        const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dailyList = (daily.time || []).slice(0, 7).map((t, idx) => {
          const dObj = new Date(t);
          const dayLabel = idx === 0 ? 'Today' : daysOfWeek[dObj.getDay()];
          const maxT = typeof daily.temperature_2m_max?.[idx] === 'number' ? Math.round(daily.temperature_2m_max[idx]) : null;
          const minT = typeof daily.temperature_2m_min?.[idx] === 'number' ? Math.round(daily.temperature_2m_min[idx]) : null;
          const dCode = daily.weather_code?.[idx] ?? 0;
          const popMax = typeof daily.precipitation_probability_max?.[idx] === 'number' ? Math.round(daily.precipitation_probability_max[idx]) : 0;
          const uvMax = typeof daily.uv_index_max?.[idx] === 'number' ? Math.round(daily.uv_index_max[idx]) : null;
          const maxWind = typeof daily.wind_speed_10m_max?.[idx] === 'number' ? Math.round(daily.wind_speed_10m_max[idx]) : null;

          const afternoonHourIdx = (idx * 24) + 14;
          const dayHum = typeof hourly.relative_humidity_2m?.[afternoonHourIdx] === 'number' ? Math.round(hourly.relative_humidity_2m[afternoonHourIdx]) : null;
          const daySolar = typeof hourly.shortwave_radiation?.[afternoonHourIdx] === 'number' ? Math.round(hourly.shortwave_radiation[afternoonHourIdx]) : 0;

          return {
            day: dayLabel,
            date: t,
            maxTemp: maxT,
            minTemp: minT,
            humidity: dayHum,
            windSpeed: maxWind,
            solarRadiation: daySolar,
            uvIndex: uvMax,
            rainChance: popMax,
            condition: decodeWMOCode(dCode).condition,
          };
        });

        // Visibility: Open-Meteo returns visibility in meters
        const rawVisibilityMeters = current.visibility !== undefined && current.visibility !== null
          ? current.visibility
          : (hourly.visibility?.[0] !== undefined ? hourly.visibility[0] : null);
        
        const visibilityKm = typeof rawVisibilityMeters === 'number'
          ? Math.round((rawVisibilityMeters / 1000) * 10) / 10
          : null;

        // Rain Chance (pop)
        const currentPop = typeof hourly.precipitation_probability?.[0] === 'number'
          ? Math.round(hourly.precipitation_probability[0])
          : (typeof daily.precipitation_probability_max?.[0] === 'number' ? Math.round(daily.precipitation_probability_max[0]) : null);

        // Pressure: Prefer Mean Sea Level pressure (pressure_msl), fallback to surface_pressure
        const rawPressure = current.pressure_msl !== undefined && current.pressure_msl !== null
          ? current.pressure_msl
          : current.surface_pressure;
        const pressureHpa = typeof rawPressure === 'number' ? Math.round(rawPressure) : null;

        // Agricultural Metrics
        const soilMoistureVal = hourly.soil_moisture_0_to_7cm?.[0];
        const soilTempVal = hourly.soil_temperature_0cm?.[0];
        const et0Val = hourly.et0_fao_evapotranspiration?.[0];

        const fetchTime = Date.now();

        const processedData = {
          latitude: latitude,
          longitude: longitude,
          observationTime: current.time || new Date().toISOString(),
          fetchTimestamp: fetchTime,
          isDay: current.is_day === 1,
          temp: typeof current.temperature_2m === 'number' ? Math.round(current.temperature_2m * 10) / 10 : null,
          feelsLike: typeof current.apparent_temperature === 'number' ? Math.round(current.apparent_temperature * 10) / 10 : null,
          condition: weatherInfo.condition,
          high: typeof daily.temperature_2m_max?.[0] === 'number' ? Math.round(daily.temperature_2m_max[0]) : null,
          low: typeof daily.temperature_2m_min?.[0] === 'number' ? Math.round(daily.temperature_2m_min[0]) : null,
          humidity: typeof current.relative_humidity_2m === 'number' ? Math.round(current.relative_humidity_2m) : null,
          windSpeed: typeof current.wind_speed_10m === 'number' ? Math.round(current.wind_speed_10m) : null,
          windDirection: typeof current.wind_direction_10m === 'number' ? Math.round(current.wind_direction_10m) : null,
          windCompass: getWindCompass(current.wind_direction_10m),
          pressure: pressureHpa,
          visibility: visibilityKm,
          pop: currentPop,
          uvIndex: typeof daily.uv_index_max?.[0] === 'number' ? Math.round(daily.uv_index_max[0]) : null,
          solarRadiation: typeof current.shortwave_radiation === 'number' ? Math.round(current.shortwave_radiation) : 0,
          dewPoint: typeof hourly.dew_point_2m?.[0] === 'number' ? Math.round(hourly.dew_point_2m[0] * 10) / 10 : null,
          soilMoisture: soilMoistureVal !== undefined && soilMoistureVal !== null ? Math.round(soilMoistureVal * 100) : null,
          soilTemp: soilTempVal !== undefined && soilTempVal !== null ? Math.round(soilTempVal * 10) / 10 : null,
          evapotranspiration: et0Val !== undefined && et0Val !== null ? Math.round(et0Val * 10) / 10 : null,
          hourlyForecast: hourlyList,
          dailyForecast: dailyList,
          raw: raw,
          latencyMs: latencyMs,
          sourceApi: 'Open-Meteo Realtime Meteorological API',
        };

        this.cacheMap[key] = { timestamp: fetchTime, data: processedData };
        this.saveCacheMap();
        this.currentWeatherData = processedData;
        this.lastFetchTime = fetchTime;
        this.isFetching = false;
        this.error = null;
        this.notifyListeners();
        return processedData;

      } catch (err) {
        if (err.name === 'AbortError') {
          console.log(`[WEATHER SERVICE] Request ID ${reqId} aborted.`);
          return null;
        }
        console.error('Failed to fetch real weather data:', err);
        this.error = err.message || 'Unable to retrieve live weather data.';
        this.isFetching = false;
        this.notifyListeners();
        throw err;
      } finally {
        this.inFlightPromises.delete(key);
      }
    })();

    this.inFlightPromises.set(key, fetchPromise);
    return fetchPromise;
  }

  getWeather() {
    return this.currentWeatherData;
  }
}

export const weatherService = new WeatherService();
