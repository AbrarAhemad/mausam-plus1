import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, AlertCircle, RefreshCw } from 'lucide-react';
import { locationService } from '../services/locationService';
import { weatherService } from '../services/weatherService';
import { airQualityService } from '../services/airQualityService';
import { translations } from '../utils/translations';
import LocationSearchInput from './common/LocationSearchInput';

export default function LocationPermissionBar({ activeLang = 'en' }) {
  const t = translations[activeLang] || translations.en;
  const [locState, setLocState] = useState(locationService.getCurrentLocation());
  const [permission, setPermission] = useState(locationService.permissionState);
  const [loadingGps, setLoadingGps] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const unsubscribe = locationService.subscribe(({ location, permission: perm }) => {
      setLocState(location);
      setPermission(perm);
      if (location?.latitude && location?.longitude) {
        weatherService.fetchWeatherData(location.latitude, location.longitude);
        airQualityService.fetchAQIData(location.latitude, location.longitude);
      }
    });

    if (locState?.latitude && locState?.longitude) {
      weatherService.fetchWeatherData(locState.latitude, locState.longitude);
      airQualityService.fetchAQIData(locState.latitude, locState.longitude);
    }

    return () => unsubscribe();
  }, []);

  const handleRequestGps = async () => {
    setLoadingGps(true);
    setErrorMsg('');
    try {
      const newLoc = await locationService.requestLocationPermission();
      if (newLoc?.latitude && newLoc?.longitude) {
        await weatherService.fetchWeatherData(newLoc.latitude, newLoc.longitude);
        await airQualityService.fetchAQIData(newLoc.latitude, newLoc.longitude);
      }
    } catch (err) {
      if (err?.code === 1) {
        setErrorMsg('Location permission denied. Search your location manually.');
      } else if (err?.code === 3) {
        setErrorMsg('GPS timed out. Search your location manually.');
      } else {
        setErrorMsg('Unable to get GPS. Search your location manually.');
      }
    } finally {
      setLoadingGps(false);
    }
  };

  const handleSelectLocation = async (locationObj) => {
    locationService.setManualLocation(locationObj);
    if (locationObj?.latitude && locationObj?.longitude) {
      await weatherService.fetchWeatherData(locationObj.latitude, locationObj.longitude);
      await airQualityService.fetchAQIData(locationObj.latitude, locationObj.longitude);
    }
  };

  // If no location has been selected yet (first time startup onboarding)
  if (!locState) {
    return (
      <div className="bg-[#E8F6FF] border-b border-[#DCEAF3] px-4 py-3 text-[#172033]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-xl border border-[#DCEAF3]">
              <MapPin className="w-5 h-5 text-[#2196D3]" />
            </div>
            <div>
              <div className="font-bold text-sm">{t.selectCity}</div>
              <div className="text-xs text-[#667085]">
                Enable GPS or search your city, district or PIN code for real-time weather data.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <div className="w-full sm:w-72">
              <LocationSearchInput onSelectLocation={handleSelectLocation} placeholder={t.searchPlaceholder} />
            </div>
            <button
              onClick={handleRequestGps}
              disabled={loadingGps}
              className="px-4 py-2 bg-[#2196D3] hover:bg-[#1A82B8] text-white rounded-2xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 shrink-0"
            >
              <Navigation className={`w-3.5 h-3.5 ${loadingGps ? 'animate-spin' : ''}`} />
              <span>{loadingGps ? 'Detecting...' : t.useMyLocation}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isGps = locState.source === 'GPS';

  return (
    <div className="bg-white/90 border-b border-[#DCEAF3] px-4 py-2 text-xs backdrop-blur-md relative z-30">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2.5">
        
        {/* Location Display & GPS Source Badge */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-[#F4F9FD] border border-[#DCEAF3] px-3 py-1 rounded-xl">
            <MapPin className="w-3.5 h-3.5 text-[#2196D3]" />
            <span className="font-semibold text-[#667085]">{t.viewing}</span>
            <span className="font-bold text-[#172033]">{locState.city}</span>
            {locState.district && locState.district !== locState.city && (
              <span className="text-[#667085]">, {locState.district}</span>
            )}
            {locState.state && <span className="text-[#667085]">, {locState.state}</span>}
            {locState.pincode && (
              <span className="text-[#2196D3] font-mono text-[10px] font-bold bg-[#E8F6FF] px-1.5 py-0.2 rounded">
                PIN: {locState.pincode}
              </span>
            )}
            <span className={`ml-1 text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
              isGps ? 'bg-[#2E9B68]/15 text-[#2E9B68] border border-[#2E9B68]/30' : 'bg-[#2196D3]/15 text-[#2196D3] border border-[#2196D3]/30'
            }`}>
              {isGps ? t.gpsLive : t.searchedLoc}
            </span>
          </div>

          {/* Use My Location Button */}
          {!isGps ? (
            <button
              onClick={handleRequestGps}
              disabled={loadingGps}
              className="flex items-center gap-1 bg-[#E8F6FF] hover:bg-[#DCEAF3] text-[#2196D3] border border-[#2196D3]/20 px-2.5 py-1 rounded-xl font-semibold text-[11px] transition-all"
              title="Switch back to device GPS location"
            >
              <Navigation className={`w-3 h-3 ${loadingGps ? 'animate-spin' : ''}`} />
              <span>{loadingGps ? 'Detecting...' : t.useMyLocation}</span>
            </button>
          ) : (
            <button
              onClick={handleRequestGps}
              disabled={loadingGps}
              className="flex items-center gap-1 bg-white hover:bg-[#F4F9FD] text-[#667085] border border-[#DCEAF3] px-2.5 py-1 rounded-xl font-semibold text-[11px] transition-all"
              title="Refresh GPS location"
            >
              <RefreshCw className={`w-3 h-3 text-[#2196D3] ${loadingGps ? 'animate-spin' : ''}`} />
              <span>{loadingGps ? 'Locating...' : t.refreshGps}</span>
            </button>
          )}

          {errorMsg && (
            <span className="text-[#E9A23B] text-[11px] flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errorMsg}
            </span>
          )}
        </div>

        {/* Clean Light Search Field using Portal LocationSearchInput */}
        <div className="w-full md:w-80">
          <LocationSearchInput
            onSelectLocation={handleSelectLocation}
            placeholder={t.searchPlaceholder}
          />
        </div>

      </div>
    </div>
  );
}
