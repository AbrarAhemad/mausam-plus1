import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  MapPin, 
  Navigation, 
  Briefcase, 
  CheckSquare, 
  Square, 
  Sparkles,
  Loader2
} from 'lucide-react';
import { locationService } from '../../services/locationService';
import { weatherService } from '../../services/weatherService';
import { translations } from '../../utils/translations';
import LocationSearchInput from '../common/LocationSearchInput';

export default function TravellerDashboard({ activeLang }) {
  const t = translations[activeLang] || translations.en;
  
  const currentAppLoc = locationService.getCurrentLocation();
  const initialLoc = currentAppLoc || { 
    city: 'Mumbai', 
    state: 'Maharashtra', 
    country: 'India', 
    latitude: 19.0760, 
    longitude: 72.8777, 
    timezone: 'Asia/Kolkata' 
  };

  const [destLocation, setDestLocation] = useState(initialLoc);
  const [destWeather, setDestWeather] = useState(null);
  const [destClock, setDestClock] = useState('');
  const [checkedItems, setCheckedItems] = useState({});
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);

  useEffect(() => {
    if (destLocation?.latitude && destLocation?.longitude) {
      fetchDestWeather(destLocation.latitude, destLocation.longitude);
    }
  }, [destLocation]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (destLocation?.timezone) {
        try {
          const now = new Date();
          setDestClock(now.toLocaleTimeString([], { timeZone: destLocation.timezone, hour: '2-digit', minute: '2-digit' }));
        } catch (e) {
          setDestClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }
      } else {
        setDestClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [destLocation]);

  const fetchDestWeather = async (lat, lng) => {
    setIsFetchingWeather(true);
    try {
      const data = await weatherService.fetchWeatherData(lat, lng);
      setDestWeather(data);
    } catch (e) {
      console.error('Failed to fetch destination weather:', e);
    } finally {
      setIsFetchingWeather(false);
    }
  };

  const handleSelectDest = (cityObj) => {
    setDestLocation(cityObj);
  };

  const temp = destWeather?.temp ?? 28;
  const humidity = destWeather?.humidity ?? 55;
  const uvIndex = destWeather?.uvIndex ?? 7;
  const rainChance = destWeather?.dailyForecast?.[0]?.rainChance ?? 10;
  const condition = destWeather?.condition || 'Clear Sky';

  let outfitTip = 'Light breathable cotton wear recommended.';
  if (temp > 38) outfitTip = 'Extreme Heat: Loose breathable cotton, UV sleeves, wide brim hat & SPF 50+ sunscreen mandatory.';
  else if (rainChance > 50) outfitTip = 'Precipitation expected: Carry a waterproof rain jacket and anti-slip footwear.';
  else if (temp < 18) outfitTip = 'Cool weather: Warm layered jacket recommended.';

  const packingItems = [
    'Cold Water Thermal Flask (2L/person)',
    'ORS & Electrolyte Hydration Packets',
    'Breathable Loose Cotton Wear & UV Arm Sleeves',
    'High SPF 50+ Sunscreen Lotion',
    'Wide Brim Hat & Polarized Sunglasses',
    rainChance > 40 ? 'Lightweight Waterproof Raincoat' : 'Portable Compact Umbrella',
  ];

  const toggleCheck = (idx) => {
    setCheckedItems(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const destinationDisplayName = destLocation.city || destLocation.postOffice || 'Selected Destination';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Destination Search & Local Clock Banner */}
      <div className="sky-card rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-20">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#E8F6FF] rounded-2xl border border-[#DCEAF3] text-[#2196D3] shrink-0">
            <Compass className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-[#172033] font-['Outfit']">
                {destinationDisplayName} Destination Weather
              </h2>
              {destLocation.pincode && (
                <span className="bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  PIN: {destLocation.pincode}
                </span>
              )}
              <span className="bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                GEOCODED
              </span>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              {destLocation.district && `${destLocation.district} District • `}
              Timezone: <strong>{destLocation.timezone || 'Asia/Kolkata'}</strong> • Local Time: <strong className="text-[#172033]">{destClock || '12:00 PM'}</strong>
            </p>
          </div>
        </div>

        {/* Destination Search Box using Portal-based LocationSearchInput */}
        <div className="w-full md:w-80">
          <LocationSearchInput
            onSelectLocation={handleSelectDest}
            placeholder="Search destination city, village or PIN code..."
          />
        </div>
      </div>

      {/* Weather Overview & Packing */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2 sky-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-[#2196D3]" />
                <h3 className="text-sm font-bold text-[#172033]">{destinationDisplayName} Weather Overview</h3>
              </div>
              <span className="text-xs text-[#667085] flex items-center gap-1">
                {isFetchingWeather && <Loader2 className="w-3 h-3 animate-spin text-[#2196D3]" />}
                {condition}
              </span>
            </div>

            <div className="my-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3]">
                <div className="text-xs text-[#667085]">Temperature</div>
                <div className="text-3xl font-light text-[#172033] mt-1 font-['Outfit']">{temp}°C</div>
              </div>
              <div className="p-4 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3]">
                <div className="text-xs text-[#667085]">UV Index</div>
                <div className="text-3xl font-light text-[#2196D3] mt-1 font-['Outfit']">{uvIndex}</div>
              </div>
              <div className="p-4 bg-[#F4F9FD] rounded-2xl border border-[#DCEAF3]">
                <div className="text-xs text-[#667085]">Humidity</div>
                <div className="text-3xl font-light text-[#172033] mt-1 font-['Outfit']">{humidity}%</div>
              </div>
            </div>

            <div className="p-4 bg-[#E8F6FF] border border-[#2196D3]/20 rounded-2xl">
              <div className="flex items-center gap-2 text-[#2196D3] font-bold text-xs mb-1">
                <Sparkles className="w-4 h-4" /> Outfit Recommendation for {destinationDisplayName}:
              </div>
              <p className="text-xs text-[#172033] leading-relaxed">{outfitTip}</p>
            </div>
          </div>
        </div>

        <div className="sky-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-[#E8F2F8] pb-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#2196D3]" />
                <h3 className="text-sm font-bold text-[#172033]">Packing Checklist</h3>
              </div>
            </div>

            <div className="space-y-2 my-4">
              {packingItems.map((item, idx) => {
                const isDone = !!checkedItems[idx];
                return (
                  <button
                    key={idx}
                    onClick={() => toggleCheck(idx)}
                    className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl border text-xs text-left transition-all ${
                      isDone
                        ? 'bg-[#F4F9FD] border-[#E8F2F8] text-[#94A3B8] line-through'
                        : 'bg-white border-[#DCEAF3] text-[#172033] hover:border-[#2196D3]'
                    }`}
                  >
                    {isDone ? (
                      <CheckSquare className="w-4 h-4 text-[#2E9B68] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-[#2196D3] shrink-0 mt-0.5" />
                    )}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
