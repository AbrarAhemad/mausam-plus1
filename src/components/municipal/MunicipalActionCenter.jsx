import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Radio, 
  Droplets, 
  Hospital, 
  Send, 
  CheckCircle2, 
  Truck, 
  MapPin, 
  Info,
  Loader2
} from 'lucide-react';
import { locationService } from '../../services/locationService';
import { weatherService } from '../../services/weatherService';
import { heatStressService } from '../../services/heatStressService';
import { translations } from '../../utils/translations';

export default function MunicipalActionCenter({ activeLang }) {
  const t = translations[activeLang] || translations.en;
  
  const [location, setLocation] = useState(locationService.getCurrentLocation());
  const [weatherState, setWeatherState] = useState({
    weather: weatherService.getWeather(),
    isFetching: weatherService.isFetching
  });
  const [alertSent, setAlertSent] = useState(false);
  const [selectedWardForAlert, setSelectedWardForAlert] = useState('ALL');
  const [mistingCount, setMistingCount] = useState(18);

  useEffect(() => {
    const unsubL = locationService.subscribe(({ location: l }) => setLocation(l));
    const unsubW = weatherService.subscribe(({ weather: w, isFetching }) => setWeatherState({ weather: w, isFetching }));
    return () => { unsubL(); unsubW(); };
  }, []);

  const city = location?.city || 'Selected Location';
  const weather = weatherState.weather;
  const temp = weather?.temp;
  const humidity = weather?.humidity;
  const windSpeed = weather?.windSpeed;
  const solarRadiation = weather?.solarRadiation ?? 0;
  const isNight = weather?.isDay === false;

  const currentRisk = (temp !== null && temp !== undefined && humidity !== null && humidity !== undefined)
    ? heatStressService.evaluateHeatRiskLevel({
        temp,
        humidity,
        windSpeed: windSpeed ?? 10,
        solarRadiation,
        workload: 'MODERATE',
        isAcclimatized: true,
        isNight
      })
    : null;

  const riskCode = currentRisk?.code || 'NORMAL';
  const wbgtVal = currentRisk?.wbgt;

  let stageText = 'STAGE 1: NORMAL MONITORING';
  let stageColor = 'text-[#2E9B68]';

  if (riskCode === 'HIGH' || riskCode === 'CAUTION') {
    stageText = 'STAGE 2: HIGH HEAT CAUTION';
    stageColor = 'text-[#E9A23B]';
  } else if (riskCode === 'VERY_HIGH' || riskCode === 'EXTREME') {
    stageText = 'STAGE 3: SEVERE HEAT EMERGENCY';
    stageColor = 'text-[#D64545]';
  }

  const handleBroadcastAlert = () => {
    setAlertSent(true);
    setTimeout(() => {
      setAlertSent(false);
    }, 6000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top Banner */}
      <div className="sky-card rounded-3xl p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-[#E8F6FF] rounded-2xl border border-[#DCEAF3] text-[#2196D3]">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[#172033] font-['Outfit']">{t.municipalTitle}</h2>
                <span className="bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                  MUNICIPAL CONTROL ROOM
                </span>
              </div>
              <p className="text-xs text-[#667085] mt-0.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#2196D3]" />
                <span>Disaster Management Authority • Operational Control for <strong>{city}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-[#F4F9FD] px-4 py-2.5 rounded-2xl border border-[#DCEAF3] text-right">
              <div className="text-[10px] text-[#667085] uppercase font-bold">MUNICIPAL STATUS</div>
              <div className={`text-sm font-bold ${stageColor}`}>{stageText}</div>
              <div className="text-[10px] text-[#667085] mt-0.5">
                {weatherState.isFetching && temp === null ? (
                  <span className="flex items-center justify-end gap-1"><Loader2 className="w-3 h-3 animate-spin text-[#2196D3]" /> Loading weather...</span>
                ) : temp !== null && temp !== undefined ? (
                  `Real-Time Temp: ${temp.toFixed(1)}°C • WBGT: ${wbgtVal !== null && wbgtVal !== undefined ? wbgtVal.toFixed(1) : 'N/A'}°C`
                ) : (
                  'Weather Data Unavailable'
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Safety Disclaimer */}
      <div className="p-3.5 bg-white border border-[#DCEAF3] rounded-2xl text-xs text-[#667085] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-[#2196D3] shrink-0" />
          <span>Alert status derived dynamically from live weather data for {city}.</span>
        </div>
        <span className="text-[10px] bg-[#F4F9FD] border border-[#DCEAF3] text-[#667085] px-2 py-0.5 rounded font-semibold">
          Source: Open-Meteo Realtime API
        </span>
      </div>

      {/* Grid: Broadcast Alert & Infrastructure Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Broadcast Alert Simulator */}
        <div className="lg:col-span-2 sky-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#2196D3]" />
                <h3 className="text-sm font-bold text-[#172033]">{t.broadcastRedAlert}</h3>
              </div>
              <span className="text-[10px] bg-[#F4F9FD] border border-[#DCEAF3] text-[#667085] px-2 py-0.5 rounded font-bold uppercase">
                EMERGENCY ALERT
              </span>
            </div>

            <div className="my-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="text-xs font-semibold text-[#172033]">Target Zone:</label>
                <select
                  value={selectedWardForAlert}
                  onChange={(e) => setSelectedWardForAlert(e.target.value)}
                  className="bg-white border border-[#DCEAF3] rounded-xl px-3 py-1.5 text-xs text-[#172033] focus:outline-none focus:border-[#2196D3]"
                >
                  <option value="ALL">All City Wards ({city})</option>
                  <option value="Central Market Zone">Central Market Zone</option>
                  <option value="North Industrial Hub">North Industrial Hub</option>
                </select>
              </div>

              <div className="p-4 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3] text-xs space-y-2">
                <div className="text-[10px] text-[#2196D3] uppercase font-bold tracking-wider">PROPOSED BROADCAST TEXT</div>
                <p className="text-[#172033] leading-relaxed font-mono text-[11px]">
                  "MUNICIPAL HEAT NOTICE [{city} - {selectedWardForAlert}]: Current Temp: {temp !== null && temp !== undefined ? `${temp.toFixed(1)}°C` : 'N/A'}, Estimated WBGT: {wbgtVal !== null && wbgtVal !== undefined ? `${wbgtVal.toFixed(1)}°C` : 'N/A'}. Current Heat Risk: {currentRisk?.name || 'NORMAL'}. Stay hydrated. Helpline: 108."
                </p>
              </div>

              {alertSent && (
                <div className="p-3.5 bg-[#2E9B68]/10 border border-[#2E9B68]/30 text-[#2E9B68] rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>[MUNICIPAL ACTION] Emergency Broadcast Triggered for {city}!</span>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleBroadcastAlert}
            className="w-full py-2.5 bg-[#2196D3] hover:bg-[#1A82B8] text-white font-semibold text-xs rounded-xl shadow-sm flex items-center justify-center gap-2 transition-all"
          >
            <Send className="w-4 h-4" />
            <span>Simulate Municipal Push Broadcast</span>
          </button>
        </div>

        {/* Response Infrastructure */}
        <div className="sky-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#2196D3]" />
                <h3 className="text-sm font-bold text-[#172033]">Response Infrastructure</h3>
              </div>
            </div>

            <div className="my-4 space-y-3">
              <div className="p-3 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[#172033]">
                  <Droplets className="w-4 h-4 text-[#2196D3]" />
                  <span>{t.activeCoolingCenters}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-[#2E9B68]">24 Active</span>
                </div>
              </div>

              <div className="p-3 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[#172033]">
                  <Truck className="w-4 h-4 text-[#2196D3]" />
                  <span>{t.waterTankersDeployed}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#2196D3]">{mistingCount} Units</span>
                  <button 
                    onClick={() => setMistingCount(c => c + 1)}
                    className="px-2 py-0.5 bg-[#2196D3] text-white text-[10px] font-semibold rounded-lg"
                  >
                    + Dispatch
                  </button>
                </div>
              </div>

              <div className="p-3 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[#172033]">
                  <Hospital className="w-4 h-4 text-[#D64545]" />
                  <span>{t.emergencyHospitalBeds}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-[#D64545]">142 Available</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-[#F4F9FD] border border-[#DCEAF3] rounded-xl text-[11px] text-[#667085] text-center">
            City Disaster Management Helpline: 108 / 102
          </div>
        </div>

      </div>

    </div>
  );
}
