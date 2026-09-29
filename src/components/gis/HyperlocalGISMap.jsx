import React, { useState, useEffect } from 'react';
import { 
  Map, 
  Flame, 
  MapPin, 
  Trees, 
  Droplets, 
  Hospital, 
  Layers,
  Loader2
} from 'lucide-react';
import { locationService } from '../../services/locationService';
import { weatherService } from '../../services/weatherService';
import { translations } from '../../utils/translations';
import { calculateHeatIndex, calculateWBGT } from '../../services/heatStressService';
import { evaluateHeatRiskLevel } from '../../config/heatRiskConfig';

export default function HyperlocalGISMap({ activeLang }) {
  const t = translations[activeLang] || translations.en;
  
  const [location, setLocation] = useState(locationService.getCurrentLocation());
  const [weatherState, setWeatherState] = useState({
    weather: weatherService.getWeather(),
    isFetching: weatherService.isFetching
  });
  const [activeLayer, setActiveLayer] = useState('heat');

  useEffect(() => {
    const unsubL = locationService.subscribe(({ location: l }) => setLocation(l));
    const unsubW = weatherService.subscribe(({ weather: w, isFetching }) => setWeatherState({ weather: w, isFetching }));
    return () => { unsubL(); unsubW(); };
  }, []);

  const lat = location?.latitude ?? 19.0760;
  const lng = location?.longitude ?? 72.8777;
  const city = location?.city || 'Selected Location';

  const weather = weatherState.weather;
  const temp = weather?.temp;
  const humidity = weather?.humidity;
  const windSpeed = weather?.windSpeed;
  const solarRadiation = weather?.solarRadiation ?? 0;
  const isDay = weather?.isDay ?? true;

  const baseWardConfigs = [
    { id: 'ward-1', name: `${city} Central Sector`, offsetLat: 0.005, offsetLng: 0.005, tempOffset: 1.2, treeCoverPct: 8, popDensity: 28500, coolingCenters: 4, waterKiosks: 12, hospitalBeds: 80 },
    { id: 'ward-2', name: `${city} North Zone`, offsetLat: 0.015, offsetLng: -0.010, tempOffset: 0.0, treeCoverPct: 18, popDensity: 14200, coolingCenters: 6, waterKiosks: 9, hospitalBeds: 45 },
    { id: 'ward-3', name: `${city} Heritage Market`, offsetLat: -0.010, offsetLng: 0.012, tempOffset: 2.1, treeCoverPct: 5, popDensity: 39000, coolingCenters: 2, waterKiosks: 15, hospitalBeds: 110 },
    { id: 'ward-4', name: `${city} Tech Park`, offsetLat: -0.020, offsetLng: -0.018, tempOffset: -1.4, treeCoverPct: 32, popDensity: 6500, coolingCenters: 8, waterKiosks: 18, hospitalBeds: 150 },
  ];

  const dynamicWards = baseWardConfigs.map(ward => {
    const hasTemp = temp !== undefined && temp !== null;
    const wardTemp = hasTemp ? Math.round((temp + ward.tempOffset) * 10) / 10 : null;
    const wardHum = humidity ?? 50;
    const wardWind = windSpeed ?? 10;
    
    const solarFactor = ward.treeCoverPct < 10 
      ? solarRadiation * 1.1 
      : Math.max(solarRadiation * (1 - ward.treeCoverPct / 100), 0);

    const wardWBGT = hasTemp ? calculateWBGT(wardTemp, wardHum, wardWind, solarFactor, isDay) : null;
    const wardHI = hasTemp ? calculateHeatIndex(wardTemp, wardHum) : null;

    const riskEval = evaluateHeatRiskLevel({
      wbgtC: wardWBGT,
      heatIndexC: wardHI,
      tempC: wardTemp || 25,
      workload: 'MODERATE',
      acclimatized: false
    });

    return {
      ...ward,
      temp: wardTemp,
      heatIndex: wardHI !== null ? wardHI : wardTemp,
      wbgt: wardWBGT !== null ? wardWBGT : wardTemp,
      riskLevel: riskEval.name,
      description: riskEval.description,
      action: riskEval.action,
      workRestRatio: riskEval.workRestRatio,
    };
  });

  const [selectedWard, setSelectedWard] = useState(dynamicWards[0]);

  useEffect(() => {
    if (selectedWard) {
      const updated = dynamicWards.find(w => w.id === selectedWard.id);
      if (updated) setSelectedWard(updated);
    }
  }, [weather]);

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

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top Banner */}
      <div className="sky-card rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#E8F6FF] rounded-2xl border border-[#DCEAF3] text-[#2196D3]">
            <Map className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#172033] font-['Outfit']">HYPERLOCAL GIS WARD HEAT MAP</h2>
              <span className="bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {city.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              Center: <strong>Lat {lat.toFixed(4)}, Lng {lng.toFixed(4)}</strong> • Dynamic micro-thermal island mapping.
            </p>
          </div>
        </div>

        {/* Map Layer Filter Controls */}
        <div className="flex items-center gap-1.5 bg-[#F4F9FD] p-1 rounded-2xl border border-[#DCEAF3]">
          {[
            { id: 'heat', label: 'Heat Overlay', icon: Flame },
            { id: 'cooling', label: 'Cooling Centers', icon: Droplets },
            { id: 'canopy', label: 'Tree Canopy', icon: Trees },
          ].map(lyr => {
            const Icon = lyr.icon;
            const isActive = activeLayer === lyr.id;
            return (
              <button
                key={lyr.id}
                onClick={() => setActiveLayer(lyr.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#2196D3] text-white shadow-sm'
                    : 'text-[#667085] hover:text-[#172033]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{lyr.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Interactive Map & Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Ward Map View Canvas */}
        <div className="lg:col-span-2 sky-card rounded-3xl p-6 relative flex flex-col justify-between min-h-[480px]">
          
          <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3 z-10">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#2196D3]" />
              <h3 className="text-sm font-bold text-[#172033]">
                Ward Grid ({city})
              </h3>
            </div>
            <span className="text-xs text-[#667085]">Click a Ward Node to Inspect</span>
          </div>

          <div className="relative my-4 flex-1 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3] p-4 overflow-hidden flex flex-col justify-between">
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {dynamicWards.map((ward) => {
                const isSelected = selectedWard?.id === ward.id;

                return (
                  <button
                    key={ward.id}
                    onClick={() => setSelectedWard(ward)}
                    className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden group ${
                      isSelected
                        ? 'bg-white border-[#2196D3] shadow-md scale-102 ring-1 ring-[#2196D3]/30'
                        : 'bg-white border-[#E8F2F8] hover:border-[#DCEAF3]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-[#172033] text-xs truncate max-w-[140px]">{ward.name}</div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${getRiskBadgeStyle(ward.riskLevel)}`}>
                        {ward.riskLevel}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between">
                      <div className="text-2xl font-light text-[#172033] font-['Outfit']">
                        {ward.temp !== null ? `${ward.temp}°C` : <span className="text-xs text-[#94A3B8]">Loading...</span>}
                      </div>
                      <div className="text-[10px] text-[#667085]">
                        WBGT: <strong className="text-[#172033]">{ward.wbgt !== null ? `${ward.wbgt}°C` : 'N/A'}</strong>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#667085] pt-2 border-t border-[#E8F2F8]">
                      <span className="flex items-center gap-1"><Trees className="w-3 h-3 text-[#2E9B68]" /> {ward.treeCoverPct}% Shade</span>
                      <span className="flex items-center gap-1"><Droplets className="w-3 h-3 text-[#2196D3]" /> {ward.coolingCenters} Centers</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="relative z-10 mt-4 p-3 bg-white rounded-xl border border-[#DCEAF3] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-[#667085] font-semibold">Risk Tiers:</span>
                <span className="flex items-center gap-1 text-[#2E9B68]"><span className="w-2 h-2 rounded-full bg-[#2E9B68]"></span> Low</span>
                <span className="flex items-center gap-1 text-[#E9A23B]"><span className="w-2 h-2 rounded-full bg-[#E9A23B]"></span> Caution</span>
                <span className="flex items-center gap-1 text-orange-500"><span className="w-2 h-2 rounded-full bg-orange-500"></span> High</span>
                <span className="flex items-center gap-1 text-[#D64545]"><span className="w-2 h-2 rounded-full bg-[#D64545]"></span> Extreme</span>
              </div>
            </div>

          </div>

        </div>

        {/* Selected Ward Inspector Panel */}
        {selectedWard && (
          <div className="sky-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#2196D3]" />
                  <h3 className="text-sm font-bold text-[#172033]">Ward Inspector</h3>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getRiskBadgeStyle(selectedWard.riskLevel)}`}>
                  {selectedWard.riskLevel}
                </span>
              </div>

              <div className="my-4 space-y-3">
                <h4 className="text-base font-bold text-[#172033]">{selectedWard.name}</h4>
                
                <div className="p-4 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3] space-y-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs text-[#667085]">Ward Temperature:</span>
                    <strong className="text-2xl font-light text-[#172033] font-['Outfit']">
                      {selectedWard.temp !== null ? `${selectedWard.temp}°C` : 'N/A'}
                    </strong>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs text-[#667085]">Estimated WBGT:</span>
                    <strong className="text-sm font-semibold text-[#172033]">
                      {selectedWard.wbgt !== null ? `${selectedWard.wbgt}°C` : 'N/A'}
                    </strong>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs text-[#667085]">Tree Shade Cover:</span>
                    <strong className="text-xs text-[#2E9B68] font-semibold">{selectedWard.treeCoverPct}% Canopy</strong>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold text-[#172033]">Ward Infrastructure</div>
                  
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2.5 bg-white rounded-xl border border-[#E8F2F8]">
                      <Droplets className="w-4 h-4 text-[#2196D3] mx-auto mb-1" />
                      <div className="font-bold text-[#172033]">{selectedWard.coolingCenters}</div>
                      <div className="text-[9px] text-[#667085]">Cooling Hubs</div>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-[#E8F2F8]">
                      <Droplets className="w-4 h-4 text-[#2196D3] mx-auto mb-1" />
                      <div className="font-bold text-[#172033]">{selectedWard.waterKiosks}</div>
                      <div className="text-[9px] text-[#667085]">Water Kiosks</div>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-[#E8F2F8]">
                      <Hospital className="w-4 h-4 text-[#D64545] mx-auto mb-1" />
                      <div className="font-bold text-[#172033]">{selectedWard.hospitalBeds}</div>
                      <div className="text-[9px] text-[#667085]">Heat Beds</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 bg-[#F4F9FD] border border-[#DCEAF3] rounded-2xl text-xs text-[#667085] space-y-1">
              <div><strong className="text-[#172033]">Guidance:</strong> {selectedWard.action}</div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
