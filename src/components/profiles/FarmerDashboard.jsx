import React, { useState, useEffect } from 'react';
import { 
  Sprout, 
  Droplets, 
  Clock, 
  Edit3, 
  Leaf, 
  Loader2
} from 'lucide-react';
import { weatherService } from '../../services/weatherService';
import { profileService } from '../../services/profileService';
import { translations } from '../../utils/translations';
import FarmerSetupModal from './FarmerSetupModal';

export default function FarmerDashboard({ activeLang }) {
  const t = translations[activeLang] || translations.en;
  
  const [weatherState, setWeatherState] = useState({
    weather: weatherService.getWeather(),
    isFetching: weatherService.isFetching
  });
  const [farmerSetup, setFarmerSetup] = useState(profileService.farmerSetup);
  const [isSetupOpen, setIsSetupOpen] = useState(false);

  useEffect(() => {
    const unsubW = weatherService.subscribe(({ weather: w, isFetching }) => setWeatherState({ weather: w, isFetching }));
    const unsubP = profileService.subscribe(({ farmerSetup: fs }) => setFarmerSetup(fs));
    return () => { unsubW(); unsubP(); };
  }, []);

  const weather = weatherState.weather;
  const temp = weather?.temp;
  const windSpeed = weather?.windSpeed;
  const humidity = weather?.humidity;
  const rainChance = weather?.pop ?? weather?.dailyForecast?.[0]?.rainChance;
  const soilMoisture = weather?.soilMoisture;
  const evapotranspiration = weather?.evapotranspiration;

  const isWindHigh = windSpeed !== null && windSpeed !== undefined && windSpeed > 14;
  const isTempHigh = temp !== null && temp !== undefined && temp > 35;
  const isRainLikely = rainChance !== null && rainChance !== undefined && rainChance > 40;
  
  const hasWeatherData = temp !== null && temp !== undefined && windSpeed !== null && windSpeed !== undefined;
  const sprayFavorable = hasWeatherData && !isWindHigh && !isTempHigh && !isRainLikely;

  let sprayReason = 'Favorable weather conditions: Moderate temperature, safe wind speed, and zero rain risk.';
  if (!hasWeatherData) {
    sprayReason = 'Fetching live meteorological data for agricultural analysis...';
  } else if (isRainLikely) {
    sprayReason = `Not recommended: Rain expected (${rainChance}% chance) within 24 hours.`;
  } else if (isWindHigh) {
    sprayReason = `Not recommended: High wind speed (${windSpeed} km/h) causes chemical drift.`;
  } else if (isTempHigh) {
    sprayReason = `Not recommended: High temperature (${temp}°C) causes rapid evaporation.`;
  }

  const needsIrrigation = rainChance !== null && rainChance < 30 && (soilMoisture === null || soilMoisture < 25);
  let irrigationReason = !hasWeatherData
    ? 'Fetching irrigation data from weather station...'
    : needsIrrigation 
    ? `Irrigation Recommended: Low rain forecast (${rainChance ?? 0}%) and ET0 water loss (${evapotranspiration ?? 'N/A'} mm/day).`
    : `Irrigation On Hold: Rain expected (${rainChance ?? 0}%) or adequate moisture.`;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="sky-card rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#E8F6FF] rounded-2xl border border-[#DCEAF3] text-[#2196D3]">
            <Sprout className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#172033] font-['Outfit']">{farmerSetup.farmName}</h2>
              <span className="bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                {farmerSetup.primaryCrop}
              </span>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              Stage: <strong>{farmerSetup.cropStage}</strong> • Location: <strong>{farmerSetup.farmLocation}</strong>
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsSetupOpen(true)}
          className="px-3.5 py-2 bg-white hover:bg-[#F4F9FD] border border-[#DCEAF3] text-[#2196D3] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Farm Setup</span>
        </button>
      </div>

      {/* Spray & Irrigation Decision Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Spray Suitability Widget */}
        <div className="sky-card p-6 rounded-3xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#2196D3]" />
                <h3 className="text-sm font-bold text-[#172033]">Precision Spray Window</h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                !hasWeatherData 
                  ? 'bg-[#F4F9FD] text-[#667085] border-[#DCEAF3]'
                  : sprayFavorable 
                  ? 'bg-[#2E9B68]/15 text-[#2E9B68] border-[#2E9B68]/30' 
                  : 'bg-[#E9A23B]/15 text-[#E9A23B] border-[#E9A23B]/30'
              }`}>
                {!hasWeatherData ? 'FETCHING WEATHER...' : sprayFavorable ? 'FAVORABLE WEATHER' : 'NOT RECOMMENDED'}
              </span>
            </div>

            <div className="my-4 space-y-3">
              <p className="text-xs text-[#667085] leading-relaxed">{sprayReason}</p>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 bg-[#F4F9FD] rounded-xl border border-[#E8F2F8]">
                  <div className="text-[10px] text-[#667085]">Wind Speed</div>
                  <div className="font-bold text-[#172033] mt-0.5">
                    {windSpeed !== null && windSpeed !== undefined ? `${windSpeed} km/h` : 'Unavailable'}
                  </div>
                </div>
                <div className="p-2.5 bg-[#F4F9FD] rounded-xl border border-[#E8F2F8]">
                  <div className="text-[10px] text-[#667085]">Temperature</div>
                  <div className="font-bold text-[#172033] mt-0.5">
                    {temp !== null && temp !== undefined ? `${temp}°C` : 'Unavailable'}
                  </div>
                </div>
                <div className="p-2.5 bg-[#F4F9FD] rounded-xl border border-[#E8F2F8]">
                  <div className="text-[10px] text-[#667085]">Rain Chance</div>
                  <div className="font-bold text-[#172033] mt-0.5">
                    {rainChance !== null && rainChance !== undefined ? `${rainChance}%` : 'Unavailable'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Irrigation Advisor Widget */}
        <div className="sky-card p-6 rounded-3xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#2196D3]" />
                <h3 className="text-sm font-bold text-[#172033]">Irrigation Advisor</h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                !hasWeatherData
                  ? 'bg-[#F4F9FD] text-[#667085] border-[#DCEAF3]'
                  : needsIrrigation 
                  ? 'bg-[#2196D3]/15 text-[#2196D3] border-[#2196D3]/30' 
                  : 'bg-[#F4F9FD] text-[#667085] border-[#DCEAF3]'
              }`}>
                {!hasWeatherData ? 'FETCHING DATA...' : needsIrrigation ? 'IRRIGATION RECOMMENDED' : 'ON HOLD'}
              </span>
            </div>

            <div className="my-4 space-y-3">
              <p className="text-xs text-[#667085] leading-relaxed">{irrigationReason}</p>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 bg-[#F4F9FD] rounded-xl border border-[#E8F2F8] flex items-center justify-between">
                  <span className="text-[#667085]">Soil Moisture:</span>
                  <strong className="text-[#172033]">
                    {soilMoisture !== null && soilMoisture !== undefined ? `${soilMoisture}% Volumetric` : 'Data unavailable'}
                  </strong>
                </div>
                <div className="p-3 bg-[#F4F9FD] rounded-xl border border-[#E8F2F8] flex items-center justify-between">
                  <span className="text-[#667085]">Evapotranspiration:</span>
                  <strong className="text-[#2196D3]">
                    {evapotranspiration !== null && evapotranspiration !== undefined ? `${evapotranspiration} mm/day` : 'N/A'}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Crop Advisory */}
      <div className="sky-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-[#2E9B68]" />
            <h3 className="text-sm font-bold text-[#172033]">Specific Crop Advisory ({farmerSetup.primaryCrop})</h3>
          </div>
          <span className="text-xs text-[#667085]">{farmerSetup.cropStage}</span>
        </div>

        <div className="p-4 bg-[#F4F9FD] border border-[#DCEAF3] rounded-2xl text-xs space-y-1">
          <h4 className="font-bold text-[#172033]">{farmerSetup.primaryCrop} Heat Stress Guidance</h4>
          <p className="text-[#667085] leading-relaxed">
            {hasWeatherData
              ? `Based on current temperature (${temp}°C) and humidity (${humidity}%), apply kaolin clay spray to reduce leaf canopy temperature and prevent sunburn damage.`
              : `Loading live crop heat stress guidance...`}
          </p>
        </div>
      </div>

      {/* Farmer Setup Modal */}
      <FarmerSetupModal
        isOpen={isSetupOpen}
        onClose={() => setIsSetupOpen(false)}
      />

    </div>
  );
}
