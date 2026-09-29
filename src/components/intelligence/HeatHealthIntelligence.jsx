import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  ShieldAlert, 
  Activity, 
  Users, 
  HeartPulse, 
  Droplets, 
  Calendar, 
  Zap, 
  HardHat,
  Baby,
  MapPin,
  RefreshCw,
  Sliders,
  ShieldCheck,
  AlertTriangle,
  UserCheck,
  Sun,
  Moon,
  Loader2
} from 'lucide-react';
import { locationService } from '../../services/locationService';
import { weatherService } from '../../services/weatherService';
import { translations } from '../../utils/translations';
import { 
  calculateHeatIndex, 
  calculateWBGT, 
  calculateUTCI, 
  calculateWetBulbTemp,
  calculateHydrationNeeds, 
  calculate3To5DayHeatRisk 
} from '../../services/heatStressService';
import { 
  evaluateHeatRiskLevel, 
  WORKLOAD_CATEGORIES 
} from '../../config/heatRiskConfig';

export default function HeatHealthIntelligence({ activeLang, onOpenGIS }) {
  const t = translations[activeLang] || translations.en;
  
  const [location, setLocation] = useState(locationService.getCurrentLocation());
  const [weatherState, setWeatherState] = useState({
    weather: weatherService.getWeather(),
    lastUpdated: weatherService.lastFetchTime,
    isFetching: weatherService.isFetching,
    error: weatherService.error
  });

  const [workload, setWorkload] = useState('MODERATE');
  const [acclimatized, setAcclimatized] = useState(false);
  const [selectedDemoGroup, setSelectedDemoGroup] = useState('workers');

  useEffect(() => {
    const unsubL = locationService.subscribe(({ location: l }) => {
      setLocation(l);
      if (l?.latitude && l?.longitude) {
        weatherService.fetchWeatherData(l.latitude, l.longitude);
      }
    });

    const unsubW = weatherService.subscribe(({ weather, lastUpdated, isFetching, error }) => {
      setWeatherState({ weather, lastUpdated, isFetching, error });
    });

    const currentLoc = locationService.getCurrentLocation();
    if (currentLoc?.latitude && currentLoc?.longitude && !weatherService.getWeather()) {
      weatherService.fetchWeatherData(currentLoc.latitude, currentLoc.longitude);
    }

    return () => { 
      unsubL(); 
      unsubW(); 
    };
  }, []);

  const handleRefresh = async () => {
    const loc = location || locationService.getCurrentLocation();
    if (loc?.latitude && loc?.longitude) {
      await weatherService.fetchWeatherData(loc.latitude, loc.longitude, true);
    }
  };

  const weather = weatherState.weather;
  const temp = weather?.temp;
  const humidity = weather?.humidity;
  const windSpeed = weather?.windSpeed;
  const solarRadiation = weather?.solarRadiation ?? 0;
  const isDay = weather?.isDay ?? true;

  const currentHeatIndex = (temp !== undefined && temp !== null && humidity !== undefined && humidity !== null)
    ? calculateHeatIndex(temp, humidity)
    : null;

  const currentWetBulb = (temp !== undefined && temp !== null && humidity !== undefined && humidity !== null)
    ? calculateWetBulbTemp(temp, humidity)
    : null;

  const currentWBGT = (temp !== undefined && temp !== null && humidity !== undefined && humidity !== null)
    ? calculateWBGT(temp, humidity, windSpeed ?? 10, solarRadiation, isDay)
    : null;

  const currentUTCI = (temp !== undefined && temp !== null && humidity !== undefined && humidity !== null)
    ? calculateUTCI(temp, humidity, windSpeed ?? 10)
    : null;

  const currentRisk = evaluateHeatRiskLevel({
    wbgtC: currentWBGT,
    heatIndexC: currentHeatIndex,
    tempC: temp,
    workload,
    acclimatized
  });

  const hydration = calculateHydrationNeeds(70, currentWBGT !== null ? currentWBGT : 20, workload);
  const forecastRiskList = calculate3To5DayHeatRisk(weather?.dailyForecast || [], workload, acclimatized);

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

  const currentWorkloadConfig = WORKLOAD_CATEGORIES[workload] || WORKLOAD_CATEGORIES.MODERATE;
  const currentNIOSHLimit = acclimatized ? currentWorkloadConfig.relWBGT : currentWorkloadConfig.ralWBGT;

  const demographicVulnerability = {
    workers: {
      title: 'Outdoor Workers & Occupational Laborers',
      riskScore: currentRisk.name,
      icon: HardHat,
      guidelines: [
        `Recommended Work-Rest Cycle: ${currentRisk.workRestRatio}.`,
        `NIOSH Threshold for ${currentWorkloadConfig.label}: ${currentNIOSHLimit}°C WBGT.`,
        `Hydration Need: ${hydration.hourlyMl} ml water/ORS fluid every hour.`,
        'Maintain mandatory buddy system monitoring.'
      ]
    },
    elderly: {
      title: 'Elderly Citizens (65+ Years)',
      riskScore: temp > 35 || currentWBGT > 28 ? 'HIGH RISK' : 'LOW EXPOSURE',
      icon: Users,
      guidelines: [
        'Keep living spaces shaded using reflective blinds.',
        'Ensure continuous air circulation with fans.',
        'Monitor hydration twice daily during heat alerts.'
      ]
    },
    children: {
      title: 'Infants & School Children',
      riskScore: temp > 35 || currentWBGT > 28 ? 'HIGH EXPOSURE' : 'SAFE / NORMAL',
      icon: Baby,
      guidelines: [
        'Never leave children inside parked vehicles.',
        'Suspend outdoor afternoon physical drills when WBGT exceeds 28°C.',
        'Provide oral rehydration solutions every 30 minutes.'
      ]
    }
  };

  const activeVulnerability = demographicVulnerability[selectedDemoGroup];
  const DemoIcon = activeVulnerability.icon;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Header Banner */}
      <div className="sky-card rounded-3xl p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-[#E8F6FF] rounded-2xl border border-[#DCEAF3] text-[#2196D3]">
              <Flame className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-[#172033] font-['Outfit']">HEAT HEALTH INTELLIGENCE</h2>
                <span className="bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  OSHA / NIOSH METHODOLOGY
                </span>
              </div>
              <div className="text-xs text-[#667085] mt-1 flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-[#172033] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#2196D3]" />
                  {location?.city || 'Selected Location'}{location?.state ? `, ${location.state}` : ''}
                </span>
                <span>•</span>
                <span>Weather source: <strong>Open-Meteo Realtime API</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={weatherState.isFetching}
              className="px-3.5 py-2 bg-white border border-[#DCEAF3] hover:bg-[#F4F9FD] text-[#2196D3] font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${weatherState.isFetching ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={onOpenGIS}
              className="px-4 py-2 bg-[#2196D3] hover:bg-[#1A82B8] text-white font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
            >
              <Zap className="w-4 h-4" />
              <span>Ward GIS Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* Threshold Controls */}
      <div className="sky-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-[#E8F2F8] pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#2196D3]" />
            <div>
              <h3 className="text-sm font-bold text-[#172033]">Occupational NIOSH Exposure Thresholds</h3>
              <p className="text-[11px] text-[#667085]">
                Calculates WBGT thresholds based on workload metabolic rate and worker acclimatization.
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 bg-[#F4F9FD] p-1 rounded-2xl border border-[#DCEAF3] text-xs">
            <button
              onClick={() => setAcclimatized(true)}
              className={`px-3 py-1 rounded-xl font-semibold transition-all ${
                acclimatized ? 'bg-[#2196D3] text-white shadow-sm' : 'text-[#667085] hover:text-[#172033]'
              }`}
            >
              Acclimatized
            </button>
            <button
              onClick={() => setAcclimatized(false)}
              className={`px-3 py-1 rounded-xl font-semibold transition-all ${
                !acclimatized ? 'bg-[#2196D3] text-white shadow-sm' : 'text-[#667085] hover:text-[#172033]'
              }`}
            >
              Unacclimatized
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.values(WORKLOAD_CATEGORIES).map(w => {
            const isSelected = workload === w.id;
            const targetLimit = acclimatized ? w.relWBGT : w.ralWBGT;
            return (
              <button
                key={w.id}
                onClick={() => setWorkload(w.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'bg-[#E8F6FF] border-[#2196D3] text-[#172033] shadow-sm'
                    : 'bg-white border-[#E8F2F8] text-[#667085] hover:border-[#DCEAF3]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#172033]">{w.label}</span>
                  <span className="text-[10px] font-semibold text-[#2196D3] bg-[#E8F6FF] px-2 py-0.5 rounded border border-[#2196D3]/20">
                    Limit: {targetLimit}°C
                  </span>
                </div>
                <p className="text-[10px] text-[#667085] mt-1.5 leading-normal">{w.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* METRICS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* Estimated WBGT */}
        <div className="sky-card p-5 rounded-3xl border border-[#DCEAF3] text-center flex flex-col justify-between">
          <div>
            <div className="text-[10px] text-[#667085] font-bold uppercase tracking-wider mb-1">
              Estimated WBGT
            </div>
            <div className="text-4xl font-light text-[#172033] mt-1 font-['Outfit']">
              {weatherState.isFetching && currentWBGT === null ? (
                <span className="text-sm text-[#94A3B8]">Loading...</span>
              ) : currentWBGT !== null ? (
                `${currentWBGT}°C`
              ) : (
                'Unavailable'
              )}
            </div>
            <div className="text-xs text-[#2196D3] font-medium mt-1">Wet Bulb Globe Temp</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E8F2F8] text-[10px] text-[#667085] text-left">
            Stull Wet Bulb: {currentWetBulb !== null ? `${currentWetBulb}°C` : 'N/A'}
          </div>
        </div>

        {/* Heat Index */}
        <div className="sky-card p-5 rounded-3xl border border-[#DCEAF3] text-center flex flex-col justify-between">
          <div>
            <div className="text-[10px] text-[#667085] font-bold uppercase tracking-wider mb-1">
              Heat Index
            </div>
            <div className="text-4xl font-light text-[#172033] mt-1 font-['Outfit']">
              {weatherState.isFetching && currentHeatIndex === null ? (
                <span className="text-sm text-[#94A3B8]">Loading...</span>
              ) : currentHeatIndex !== null ? (
                `${currentHeatIndex}°C`
              ) : (
                'Unavailable'
              )}
            </div>
            <div className="text-xs text-[#2196D3] font-medium mt-1">Apparent Temperature</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E8F2F8] text-[10px] text-[#667085] text-left">
            Combines air temp & humidity
          </div>
        </div>

        {/* UTCI */}
        <div className="sky-card p-5 rounded-3xl border border-[#DCEAF3] text-center flex flex-col justify-between">
          <div>
            <div className="text-[10px] text-[#667085] font-bold uppercase tracking-wider mb-1">
              UTCI Metric
            </div>
            <div className="text-4xl font-light text-[#172033] mt-1 font-['Outfit']">
              {weatherState.isFetching && currentUTCI === null ? (
                <span className="text-sm text-[#94A3B8]">Loading...</span>
              ) : currentUTCI !== null ? (
                `${currentUTCI}°C`
              ) : (
                'Unavailable'
              )}
            </div>
            <div className="text-xs text-[#2196D3] font-medium mt-1">Universal Climate Index</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E8F2F8] text-[10px] text-[#667085] text-left">
            Physiological thermal strain
          </div>
        </div>

        {/* Current Risk Level Card */}
        <div className="sky-card p-5 rounded-3xl border border-[#DCEAF3] text-center flex flex-col justify-between">
          <div>
            <div className="text-[10px] text-[#667085] font-bold uppercase tracking-wider">CURRENT HEAT RISK</div>
            <div className="mt-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getRiskBadgeStyle(currentRisk.name)}`}>
                {currentRisk.name}
              </span>
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-[#E8F2F8] text-[11px] text-[#667085] text-left space-y-1">
            <div className="font-semibold text-[#172033]">Work-Rest Recommendation:</div>
            <div className="text-xs font-bold text-[#2196D3]">{currentRisk.workRestRatio}</div>
          </div>
        </div>

      </div>

      {/* 5-DAY PEAK FORECAST & VULNERABILITY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Forecast */}
        <div className="lg:col-span-2 sky-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2196D3]" />
              <h3 className="text-sm font-bold text-[#172033]">5-Day Peak Heat Risk Forecast</h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {forecastRiskList.map((d, i) => (
              <div key={i} className="p-3 bg-white border border-[#E8F2F8] rounded-2xl text-center space-y-1.5">
                <div className="text-xs font-bold text-[#172033]">{d.day}</div>
                <div className="text-lg font-light text-[#172033]">{d.maxTemp !== null ? `${d.maxTemp}°C` : 'N/A'}</div>
                <div className="text-[10px] text-[#667085]">WBGT ~{d.wbgt !== null ? `${d.wbgt}°C` : 'N/A'}</div>
                <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold border ${getRiskBadgeStyle(d.riskLevel)}`}>
                  {d.riskLevel}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Target Population */}
        <div className="sky-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 border-b border-[#E8F2F8] pb-3 mb-3">
              <Users className="w-4 h-4 text-[#2196D3]" />
              <h3 className="text-sm font-bold text-[#172033]">Target Population Guidelines</h3>
            </div>

            <div className="flex gap-1 bg-[#F4F9FD] p-1 rounded-2xl mb-4 border border-[#DCEAF3]">
              {[
                { id: 'workers', label: 'Laborers' },
                { id: 'elderly', label: 'Elderly' },
                { id: 'children', label: 'Children' },
              ].map(grp => (
                <button
                  key={grp.id}
                  onClick={() => setSelectedDemoGroup(grp.id)}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    selectedDemoGroup === grp.id
                      ? 'bg-[#2196D3] text-white shadow-sm'
                      : 'text-[#667085] hover:text-[#172033]'
                  }`}
                >
                  {grp.label}
                </button>
              ))}
            </div>

            <div className="p-4 bg-white rounded-2xl border border-[#E8F2F8] space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <DemoIcon className="w-4 h-4 text-[#2196D3]" />
                <h4 className="font-bold text-[#172033]">{activeVulnerability.title}</h4>
              </div>
              <ul className="space-y-2 text-[#667085]">
                {activeVulnerability.guidelines.map((g, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2196D3] mt-1.5 shrink-0"></span>
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
