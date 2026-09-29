import React, { useState, useEffect } from 'react';
import { 
  Sun, 
  Cloud,
  CloudSun,
  CloudRain,
  Wind, 
  Droplets, 
  Gauge, 
  Flame, 
  ShieldAlert, 
  Compass, 
  Clock, 
  Calendar, 
  MapPin, 
  Activity, 
  RefreshCw,
  Eye,
  Umbrella,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { weatherService } from '../../services/weatherService';
import { airQualityService } from '../../services/airQualityService';
import { locationService } from '../../services/locationService';
import { calculateHeatIndex, calculateWBGT, calculateUTCI, getThermalStressLevel, calculateHydrationNeeds } from '../../services/heatStressService';
import { translations, translateWeatherCondition, translateThermalRisk } from '../../utils/translations';

export default function DefaultDashboard({ activeLang, onOpenGIS, onNavigateTab }) {
  const t = translations[activeLang] || translations.en;
  
  const [weatherState, setWeatherState] = useState({
    weather: weatherService.getWeather(),
    lastUpdated: weatherService.lastFetchTime,
    isFetching: weatherService.isFetching,
    error: weatherService.error,
  });

  const [aqiData, setAqiData] = useState(airQualityService.getAQI());
  const [location, setLocation] = useState(locationService.getCurrentLocation());
  const [localTime, setLocalTime] = useState('');
  const [minutesAgoText, setMinutesAgoText] = useState('just now');
  const [deviceHeading, setDeviceHeading] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const unsubW = weatherService.subscribe(({ weather: w, lastUpdated, isFetching, error }) => {
      setWeatherState({ weather: w, lastUpdated, isFetching, error });
    });
    const unsubA = airQualityService.subscribe((a) => setAqiData(a));
    const unsubL = locationService.subscribe(({ location: l }) => setLocation(l));

    // Local Clock Timer
    const timer = setInterval(() => {
      const now = new Date();
      if (location?.timezone) {
        try {
          setLocalTime(now.toLocaleTimeString([], { timeZone: location.timezone, hour: '2-digit', minute: '2-digit' }));
        } catch (e) {
          setLocalTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }
      } else {
        setLocalTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    }, 1000);

    // Auto-refresh weather every 5 minutes
    const autoRefreshInterval = setInterval(() => {
      if (location?.latitude && location?.longitude) {
        console.log('[DefaultDashboard] Auto-refreshing weather data...');
        weatherService.fetchWeatherData(location.latitude, location.longitude, true);
        airQualityService.fetchAQIData(location.latitude, location.longitude);
      }
    }, 5 * 60 * 1000);

    // Device Compass Sensor
    const handleOrientation = (e) => {
      if (e.alpha !== null) setDeviceHeading(Math.round(e.alpha));
    };
    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation, true);
    }

    return () => {
      unsubW(); unsubA(); unsubL();
      clearInterval(timer);
      clearInterval(autoRefreshInterval);
      if (window.DeviceOrientationEvent) {
        window.removeEventListener('deviceorientation', handleOrientation, true);
      }
    };
  }, [location]);

  // Dynamic "Updated X min ago" calculator
  useEffect(() => {
    const updateTimeAgo = () => {
      const ts = weatherState.lastUpdated || weatherState.weather?.fetchTimestamp;
      if (!ts) {
        setMinutesAgoText('just now');
        return;
      }
      const elapsedMin = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
      if (elapsedMin < 1) {
        setMinutesAgoText('just now');
      } else if (elapsedMin === 1) {
        setMinutesAgoText('1 min ago');
      } else {
        setMinutesAgoText(`${elapsedMin} min ago`);
      }
    };

    updateTimeAgo();
    const timeAgoInterval = setInterval(updateTimeAgo, 20000);
    return () => clearInterval(timeAgoInterval);
  }, [weatherState.lastUpdated, weatherState.weather?.fetchTimestamp]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    if (location?.latitude && location?.longitude) {
      await weatherService.fetchWeatherData(location.latitude, location.longitude, true); // force bypass cache
      await airQualityService.fetchAQIData(location.latitude, location.longitude);
    }
    setIsRefreshing(false);
  };

  const weather = weatherState.weather;
  const isFetching = weatherState.isFetching;
  const error = weatherState.error;
  const isStillLoading = isFetching || (!weather && !error);

  // Real weather values from API response
  const temp = weather?.temp;
  const humidity = weather?.humidity;
  const windSpeed = weather?.windSpeed;
  const windDirection = weather?.windDirection;
  const solarRadiation = weather?.solarRadiation ?? 0;
  const visibility = weather?.visibility;
  const rainChance = weather?.pop;
  const pressure = weather?.pressure;

  const heatIndex = (temp !== null && temp !== undefined && humidity !== null && humidity !== undefined)
    ? calculateHeatIndex(temp, humidity)
    : null;

  const wbgt = (temp !== null && temp !== undefined && humidity !== null && humidity !== undefined)
    ? calculateWBGT(temp, humidity, windSpeed ?? 10, solarRadiation)
    : null;

  const utci = (temp !== null && temp !== undefined && humidity !== null && humidity !== undefined)
    ? calculateUTCI(temp, humidity, windSpeed ?? 10)
    : null;

  const thermalLevel = getThermalStressLevel(wbgt, heatIndex);
  const hydration = calculateHydrationNeeds(70, heatIndex || 25, 'moderate');

  // Weather Condition Icon helper
  const getWeatherIcon = (cond = '') => {
    const c = cond.toLowerCase();
    if (c.includes('rain') || c.includes('drizzle')) return <CloudRain className="w-16 h-16 text-[#2196D3] animate-float" />;
    if (c.includes('cloud')) return <CloudSun className="w-16 h-16 text-[#2196D3] animate-float" />;
    return <Sun className="w-16 h-16 text-[#FFC83D] animate-float" />;
  };

  // Weather Alerts logic based on real metrics
  const activeAlerts = [];
  if (temp !== null && temp >= 40 || (wbgt !== null && wbgt >= 32)) {
    activeAlerts.push({ title: 'Severe Heatwave Alert', severity: 'EXTREME', desc: `Extreme thermal stress (WBGT ${wbgt}°C). Cease direct labor between 12 PM - 4 PM.` });
  }
  if (windSpeed !== null && windSpeed >= 20) {
    activeAlerts.push({ title: 'Strong Wind Warning', severity: 'HIGH', desc: `Gusty wind stream (${windSpeed} km/h). High chemical & dust drift risk.` });
  }

  const isGps = location?.source === 'GPS';

  // Risk Tag Style Helper
  const getRiskBadgeStyle = (level) => {
    switch (level?.toUpperCase()) {
      case 'SAFE':
      case 'LOW RISK':
      case 'LOW':
        return 'bg-[#2E9B68]/15 text-[#2E9B68] border-[#2E9B68]/30';
      case 'CAUTION':
      case 'MODERATE':
        return 'bg-[#E9A23B]/15 text-[#E9A23B] border-[#E9A23B]/30';
      case 'HIGH CAUTION':
      case 'HIGH':
        return 'bg-orange-500/15 text-orange-600 border-orange-500/30';
      case 'EXTREME DANGER':
      case 'EXTREME':
      case 'DANGER':
        return 'bg-[#D64545]/15 text-[#D64545] border-[#D64545]/30';
      default:
        return 'bg-[#2E9B68]/15 text-[#2E9B68] border-[#2E9B68]/30';
    }
  };

  const getWeatherIconSmall = (cond = '') => {
    const c = cond.toLowerCase();
    if (c.includes('rain') || c.includes('drizzle')) return <CloudRain className="w-5 h-5 text-[#2196D3]" />;
    if (c.includes('cloud')) return <CloudSun className="w-5 h-5 text-[#2196D3]" />;
    return <Sun className="w-5 h-5 text-[#FFC83D]" />;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Weather API Error Notice */}
      {weatherState.error && !weather && (
        <div className="sky-card-mist border border-[#D64545]/30 p-4 rounded-2xl text-[#172033] text-xs font-medium flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-[#D64545] shrink-0" />
            <div>
              <div className="font-bold text-sm text-[#D64545]">Unable to retrieve weather data for {location?.city || 'selected location'}.</div>
              <div className="text-[#667085] mt-0.5">Please check network connection or try selecting location again.</div>
            </div>
          </div>
          <button onClick={handleRefresh} className="px-3 py-1.5 bg-[#2196D3] text-white rounded-xl text-xs font-semibold">
            Retry
          </button>
        </div>
      )}

      {/* Weather Alerts Banner */}
      {activeAlerts.length > 0 && (
        <div className="space-y-2">
          {activeAlerts.map((alt, idx) => (
            <div key={idx} className="sky-card-mist border border-[#D64545]/30 p-4 rounded-2xl text-[#172033] text-xs font-medium flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#D64545]/10 rounded-xl">
                  <ShieldAlert className="w-5 h-5 text-[#D64545] shrink-0" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[#D64545] flex items-center gap-2">
                    <span>{alt.title}</span>
                    <span className="px-2 py-0.2 rounded-full text-[10px] bg-[#D64545] text-white font-bold">{alt.severity}</span>
                  </div>
                  <div className="text-[#667085] mt-0.5">{alt.desc}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. WEATHER HERO SECTION */}
      <div className="sky-card-blue rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        
        {/* Background accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#E8F6FF] via-transparent to-transparent rounded-full -z-10 blur-2xl" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          
          {/* Main Temperature & Location Info */}
          <div className="space-y-3">
            
            {/* Location & Badge */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-[#667085]">
                <MapPin className="w-4 h-4 text-[#2196D3]" />
                <span className="font-bold text-[#172033] text-base">
                  {location?.city || 'Selected Location'}{location?.state ? `, ${location.state}` : ''}
                </span>
              </div>
              {location?.pincode && (
                <span className="text-[10px] text-[#2196D3] bg-[#E8F6FF] border border-[#2196D3]/30 px-2 py-0.5 rounded-full font-bold">
                  PIN: {location.pincode}
                </span>
              )}
              <span className="text-[10px] text-[#667085] bg-white border border-[#DCEAF3] px-2.5 py-0.5 rounded-full font-semibold">
                {isGps ? 'GPS Location' : 'Searched Location'}
              </span>
            </div>

            {/* Temperature Hero */}
            <div className="flex items-baseline gap-4 pt-1">
              <div className="text-7xl sm:text-8xl font-light text-[#172033] font-['Outfit'] tracking-tight">
                {isStillLoading && temp === null ? (
                  <span className="text-3xl text-[#94A3B8] flex items-center gap-2"><Loader2 className="w-8 h-8 animate-spin text-[#2196D3]" /> {t.loadingWeather}</span>
                ) : temp !== null && temp !== undefined ? (
                  <>{temp}<span className="text-4xl sm:text-5xl font-extralight text-[#2196D3]">°C</span></>
                ) : (
                  <span className="text-3xl text-[#94A3B8]">{t.weatherUnavailable}</span>
                )}
              </div>
              <div className="space-y-1">
                <div className="text-xl font-medium text-[#172033]">
                  {weather?.condition ? translateWeatherCondition(weather.condition, activeLang) : (isStillLoading ? 'Fetching...' : t.weatherUnavailable)}
                </div>
                <div className="text-xs text-[#667085]">
                  {t.feelsLike} <strong className="text-[#172033] font-semibold">{heatIndex !== null ? `${heatIndex}°C` : 'N/A'}</strong>
                </div>
              </div>
            </div>

            {/* Secondary Temperature Details */}
            <div className="flex items-center gap-4 text-xs text-[#667085] pt-1">
              <span>{t.high}: <strong className="text-[#172033]">{weather?.high !== null && weather?.high !== undefined ? `${weather.high}°C` : 'N/A'}</strong></span>
              <span className="text-[#CBDCE7]">•</span>
              <span>{t.low}: <strong className="text-[#172033]">{weather?.low !== null && weather?.low !== undefined ? `${weather.low}°C` : 'N/A'}</strong></span>
              <span className="text-[#CBDCE7]">•</span>
              <span className="flex items-center gap-1">
                {t.updated} {minutesAgoText}
                <button onClick={handleRefresh} className="p-1 hover:text-[#2196D3] transition-colors" title="Refresh weather data">
                  <RefreshCw className={`w-3 h-3 ${isRefreshing || isFetching ? 'animate-spin text-[#2196D3]' : ''}`} />
                </button>
              </span>
            </div>

          </div>

          {/* Weather Illustration & Thermal Stress Pill */}
          <div className="flex flex-col sm:flex-row md:flex-col items-center sm:justify-between md:justify-center gap-4 sky-card-sun p-5 rounded-2xl">
            <div className="flex items-center gap-4">
              {getWeatherIcon(weather?.condition)}
              <div>
                <div className="text-xs text-[#667085] uppercase tracking-wider font-semibold">{t.thermalStress}</div>
                <div className="mt-1">
                  {isStillLoading ? (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin text-[#2196D3]" /> Syncing...
                    </span>
                  ) : (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getRiskBadgeStyle(thermalLevel.level)}`}>
                      {translateThermalRisk(thermalLevel.level, activeLang)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[#667085] max-w-xs text-center sm:text-left md:text-center">
              {isStillLoading ? 'Awaiting weather API synchronization.' : thermalLevel.action}
            </p>
          </div>

        </div>

        {/* REAL-TIME WEATHER METRICS BAR */}
        <div className="mt-8 pt-6 border-t border-[#D0E4F2] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          
          {/* Humidity */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white text-[#2196D3] rounded-xl border border-[#D0E4F2]">
              <Droplets className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] text-[#667085]">{t.humidity}</div>
              <div className="text-sm font-bold text-[#172033]">
                {isStillLoading && humidity === null ? (
                  <span className="text-xs text-[#94A3B8] font-normal">Loading...</span>
                ) : typeof humidity === 'number' ? (
                  `${humidity}%`
                ) : (
                  'Unavailable'
                )}
              </div>
            </div>
          </div>

          {/* Wind Speed */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white text-[#2196D3] rounded-xl border border-[#D0E4F2]">
              <Wind className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] text-[#667085]">{t.windSpeed}</div>
              <div className="text-sm font-bold text-[#172033]">
                {isStillLoading && windSpeed === null ? (
                  <span className="text-xs text-[#94A3B8] font-normal">Loading...</span>
                ) : typeof windSpeed === 'number' ? (
                  `${windSpeed} km/h`
                ) : (
                  'Unavailable'
                )}
              </div>
            </div>
          </div>

          {/* Atmospheric Pressure */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white text-[#2196D3] rounded-xl border border-[#D0E4F2]">
              <Gauge className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] text-[#667085]">{t.pressure}</div>
              <div className="text-sm font-bold text-[#172033]">
                {isStillLoading && pressure === null ? (
                  <span className="text-xs text-[#94A3B8] font-normal">Loading...</span>
                ) : typeof pressure === 'number' ? (
                  `${pressure} hPa`
                ) : (
                  'Unavailable'
                )}
              </div>
            </div>
          </div>

          {/* Visibility */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white text-[#2196D3] rounded-xl border border-[#D0E4F2]">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] text-[#667085]">{t.visibility}</div>
              <div className="text-sm font-bold text-[#172033]">
                {isStillLoading && visibility === null ? (
                  <span className="text-xs text-[#94A3B8] font-normal">Loading...</span>
                ) : typeof visibility === 'number' ? (
                  `${visibility} km`
                ) : (
                  'Unavailable'
                )}
              </div>
            </div>
          </div>

          {/* Rain Chance */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white text-[#2196D3] rounded-xl border border-[#D0E4F2]">
              <Umbrella className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] text-[#667085]">{t.rainChance}</div>
              <div className="text-sm font-bold text-[#172033]">
                {isStillLoading && rainChance === null ? (
                  <span className="text-xs text-[#94A3B8] font-normal">Loading...</span>
                ) : typeof rainChance === 'number' ? (
                  `${rainChance}%`
                ) : (
                  'Unavailable'
                )}
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* HOURLY TIME-WISE FORECAST STRIP */}
      <div className="sky-card-mist rounded-3xl p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#2196D3]" />
            <h3 className="text-sm font-bold text-[#172033]">Hourly Time-Wise Forecast</h3>
          </div>
          <span className="text-[11px] text-[#667085] font-medium">Next 24 Hours</span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-2 custom-scrollbar">
          {(weather?.hourlyForecast && weather.hourlyForecast.length > 0 ? weather.hourlyForecast : []).map((item, idx) => (
            <div 
              key={idx}
              className="flex flex-col items-center justify-between min-w-[78px] p-3 bg-white/95 rounded-2xl border border-[#DCE3F2] shadow-sm hover:border-[#2196D3] hover:shadow-md transition-all shrink-0"
            >
              <span className="text-[11px] font-bold text-[#667085]">{item.time}</span>
              <div className="my-2">
                {getWeatherIconSmall(item.condition)}
              </div>
              <span className="text-base font-extrabold text-[#172033]">{item.temp !== null ? `${item.temp}°C` : 'N/A'}</span>
              {item.pop > 0 ? (
                <span className="text-[10px] text-[#2196D3] font-semibold mt-1">💧 {item.pop}%</span>
              ) : (
                <span className="text-[10px] text-[#94A3B8] font-medium mt-1">0% rain</span>
              )}
            </div>
          ))}

          {(!weather?.hourlyForecast || weather.hourlyForecast.length === 0) && (
            <div className="p-4 text-xs text-[#667085] flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#2196D3]" /> Hourly forecast data loading...
            </div>
          )}
        </div>
      </div>

      {/* FORECAST & HEAT HEALTH INTEL GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 7-Day Forecast */}
        <div className="lg:col-span-2 sky-card-blue rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#D0E4F2]">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2196D3]" />
              <h3 className="text-sm font-bold text-[#172033]">7-Day Weather Outlook</h3>
            </div>
            <span className="text-[11px] text-[#667085]">Daily High & Low</span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#D0E4F2]">
            {(weather?.dailyForecast || []).map((day, idx) => (
              <div
                key={idx}
                className="py-2.5 px-2 flex items-center justify-between hover:bg-white/80 rounded-xl transition-colors text-xs"
              >
                <div className="w-20 font-bold text-[#172033] uppercase">{day.day}</div>
                <div className="flex items-center gap-2 flex-1 max-w-xs">
                  {day.condition?.toLowerCase().includes('rain') ? (
                    <CloudRain className="w-4 h-4 text-[#2196D3]" />
                  ) : day.condition?.toLowerCase().includes('cloud') ? (
                    <CloudSun className="w-4 h-4 text-[#2196D3]" />
                  ) : (
                    <Sun className="w-4 h-4 text-[#FFC83D]" />
                  )}
                  <span className="text-[#667085] truncate">{day.condition}</span>
                </div>
                <div className="flex items-center gap-4 font-mono">
                  <span className="font-bold text-[#172033]">{day.maxTemp !== null ? `${day.maxTemp}°` : 'N/A'}</span>
                  <span className="text-[#94A3B8]">{day.minTemp !== null ? `${day.minTemp}°` : 'N/A'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Heat Health Section */}
        <div className="sky-card-sun rounded-3xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F5E7C8]">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#E9A23B]" />
              <h3 className="text-sm font-bold text-[#172033]">HEAT HEALTH</h3>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getRiskBadgeStyle(thermalLevel.level)}`}>
              {thermalLevel.level}
            </span>
          </div>

          <div className="space-y-4">
            
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white/90 p-3 rounded-2xl border border-[#F5E7C8]">
                <div className="text-[10px] text-[#667085] font-bold uppercase">WBGT</div>
                <div className="text-lg font-bold text-[#172033] mt-0.5">{wbgt !== null ? `${wbgt}°C` : 'N/A'}</div>
              </div>
              <div className="bg-white/90 p-3 rounded-2xl border border-[#F5E7C8]">
                <div className="text-[10px] text-[#667085] font-bold uppercase">Heat Index</div>
                <div className="text-lg font-bold text-[#172033] mt-0.5">{heatIndex !== null ? `${heatIndex}°C` : 'N/A'}</div>
              </div>
              <div className="bg-white/90 p-3 rounded-2xl border border-[#F5E7C8]">
                <div className="text-[10px] text-[#667085] font-bold uppercase">UTCI</div>
                <div className="text-lg font-bold text-[#172033] mt-0.5">{utci !== null ? `${utci}°C` : 'N/A'}</div>
              </div>
            </div>

            <div className="p-3.5 bg-white/90 rounded-2xl border border-[#F5E7C8] text-xs text-[#667085] space-y-1.5">
              <div className="font-semibold text-[#172033]">Current Conditions Impact</div>
              <p className="text-[11px] leading-relaxed">
                Current meteorological conditions indicate {thermalLevel?.name ? thermalLevel.name.toLowerCase() : 'low'} heat stress for most individuals in {location?.city || 'this area'}.
              </p>
            </div>

            <div className="p-3.5 bg-white/90 rounded-2xl border border-[#F5E7C8] text-xs space-y-1">
              <div className="font-semibold text-[#172033] flex items-center justify-between">
                <span>Hydration Guidance</span>
                <span className="text-[#2196D3] font-bold">{hydration.dailyTotalLiters} L / Day</span>
              </div>
              <p className="text-[11px] text-[#667085]">
                Drink {hydration.hourlyMl} ml of water every hour when active outdoors.
              </p>
            </div>

          </div>

          <button
            onClick={onOpenGIS}
            className="w-full py-2.5 bg-white hover:bg-[#FFF5DF] text-[#E9A23B] font-semibold text-xs rounded-xl border border-[#F5E7C8] transition-all flex items-center justify-center gap-2 mt-2 shadow-sm"
          >
            <span>View Ward GIS Heat Map</span>
          </button>
        </div>

      </div>

      {/* Air Quality & Wind Compass Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Air Quality (AQI) */}
        <div className="md:col-span-2 sky-card-mint rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#D2EBE0]">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#2E9B68]" />
              <h3 className="text-sm font-bold text-[#172033]">Air Quality Index (AQI)</h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#2E9B68]/15 text-[#2E9B68] border border-[#2E9B68]/30">
              {aqiData?.status || 'Satisfactory'}
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-5xl font-light text-[#172033] font-['Outfit']">{aqiData?.aqi || 85}</div>
            <div className="flex-1 space-y-2">
              <div className="h-2.5 w-full bg-white rounded-full overflow-hidden flex border border-[#D2EBE0]">
                <div className="h-full bg-[#2E9B68] w-[25%]"></div>
                <div className="h-full bg-[#FFC83D] w-[30%]"></div>
                <div className="h-full bg-[#E9A23B] w-[25%]"></div>
                <div className="h-full bg-[#D64545] w-[20%]"></div>
              </div>
              <p className="text-xs text-[#667085]">
                {aqiData?.advice || 'Air quality is safe for outdoor activities in most zones.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            <div className="bg-white/90 p-2 rounded-xl border border-[#D2EBE0]">
              <div className="text-[10px] text-[#667085]">PM2.5</div>
              <div className="font-bold text-[#172033] mt-0.5">{aqiData?.pm25 || 35}</div>
            </div>
            <div className="bg-white/90 p-2 rounded-xl border border-[#D2EBE0]">
              <div className="text-[10px] text-[#667085]">PM10</div>
              <div className="font-bold text-[#172033] mt-0.5">{aqiData?.pm10 || 75}</div>
            </div>
            <div className="bg-white/90 p-2 rounded-xl border border-[#D2EBE0]">
              <div className="text-[10px] text-[#667085]">NO2</div>
              <div className="font-bold text-[#172033] mt-0.5">{aqiData?.no2 || 25}</div>
            </div>
            <div className="bg-white/90 p-2 rounded-xl border border-[#D2EBE0]">
              <div className="text-[10px] text-[#667085]">O3</div>
              <div className="font-bold text-[#172033] mt-0.5">{aqiData?.o3 || 50}</div>
            </div>
            <div className="bg-white/90 p-2 rounded-xl border border-[#D2EBE0]">
              <div className="text-[10px] text-[#667085]">CO</div>
              <div className="font-bold text-[#172033] mt-0.5">{aqiData?.co || 0.9}</div>
            </div>
          </div>
        </div>

        {/* Live Wind Compass */}
        <div className="sky-card-mist rounded-3xl p-6 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between pb-3 border-b border-[#DCE3F2]">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#2196D3]" />
              <h3 className="text-sm font-bold text-[#172033]">Wind Direction</h3>
            </div>
            <span className="text-xs font-semibold text-[#667085]">{weather?.windCompass || 'N/A'}</span>
          </div>

          <div className="relative my-4 w-28 h-28 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-dashed border-[#CBDCE7] flex items-center justify-center">
              <span className="absolute top-1 text-[10px] font-bold text-[#2196D3]">N</span>
              <span className="absolute right-1 text-[10px] font-semibold text-[#667085]">E</span>
              <span className="absolute bottom-1 text-[10px] font-semibold text-[#667085]">S</span>
              <span className="absolute left-1 text-[10px] font-semibold text-[#667085]">W</span>
            </div>
            <div 
              className="w-1 h-16 bg-[#2196D3] rounded-full transition-transform duration-700 flex items-start justify-center shadow-sm"
              style={{ transform: `rotate(${deviceHeading !== null ? deviceHeading : (windDirection || 0)}deg)` }}
            >
              <div className="w-2.5 h-2.5 bg-[#FFC83D] rounded-full -mt-1 shadow-sm"></div>
            </div>
          </div>

          <div className="text-center">
            <div className="text-base font-bold text-[#172033]">
              {typeof windSpeed === 'number' ? `${windSpeed} km/h` : 'Unavailable'}
            </div>
            <p className="text-[11px] text-[#667085]">
              {deviceHeading !== null ? 'Device Compass Sensor' : 'Meteorological Station Stream'}
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
