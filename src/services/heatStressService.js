/**
 * Scientific Heat Stress Calculation Service
 * Computes Heat Index (NWS/Steadman), WBGT (ISO 7243 / Stull 2011), and UTCI deterministically from meteorological data.
 */

import { evaluateHeatRiskLevel, WORKLOAD_CATEGORIES } from '../config/heatRiskConfig.js';

/**
 * Stull (2011) Exact Wet-Bulb Temperature Calculation (°C)
 * Valid across full meteorological ranges of temperature and relative humidity.
 */
export function calculateWetBulbTemp(tempC, humidity) {
  if (tempC === null || tempC === undefined || isNaN(tempC) || humidity === null || humidity === undefined || isNaN(humidity)) {
    return null;
  }
  const T = tempC;
  const RH = humidity;

  const twb =
    T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) +
    Math.atan(T + RH) -
    Math.atan(RH - 1.676331) +
    0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) -
    4.686035;

  return Math.round(twb * 10) / 10;
}

/**
 * Steadman / NOAA Heat Index Calculation (°C)
 */
export function calculateHeatIndex(tempC, humidity) {
  if (tempC === null || tempC === undefined || isNaN(tempC) || humidity === null || humidity === undefined || isNaN(humidity)) {
    return null;
  }

  const tempF = (tempC * 9) / 5 + 32;
  if (tempF < 80) {
    return Math.round(tempC * 10) / 10;
  }

  const c1 = -42.379;
  const c2 = 2.04901523;
  const c3 = 10.14333127;
  const c4 = -0.22475541;
  const c5 = -0.00683783;
  const c6 = -0.05481717;
  const c7 = 0.00122874;
  const c8 = 0.00085282;
  const c9 = -0.00000199;

  const R = humidity;
  const T = tempF;

  let hiF =
    c1 +
    c2 * T +
    c3 * R +
    c4 * T * R +
    c5 * T * T +
    c6 * R * R +
    c7 * T * T * R +
    c8 * T * R * R +
    c9 * T * T * R * R;

  if (R < 13 && T >= 80 && T <= 112) {
    const adj = ((13 - R) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
    hiF -= adj;
  } else if (R > 85 && T >= 80 && T <= 87) {
    const adj = ((R - 85) / 10) * ((87 - T) / 5);
    hiF += adj;
  }

  const hiC = ((hiF - 32) * 5) / 9;
  return Math.round(hiC * 10) / 10;
}

/**
 * ISO 7243 / Stull (2011) Outdoor WBGT (Wet Bulb Globe Temperature) Calculation (°C)
 * 
 * Inputs:
 * - tempC: Air Temperature (°C)
 * - humidity: Relative Humidity (%)
 * - windKmH: Wind Speed at 10m (km/h)
 * - solarRadiationW: Shortwave Solar Radiation (W/m²). CRITICAL: 0 W/m² at night/shade!
 * - isDaytime: Optional boolean flag indicating day vs night.
 */
export function calculateWBGT(tempC, humidity, windKmH = 10, solarRadiationW = 0, isDaytime = true) {
  if (tempC === null || tempC === undefined || isNaN(tempC) || humidity === null || humidity === undefined || isNaN(humidity)) {
    return null;
  }

  const twb = calculateWetBulbTemp(tempC, humidity);
  if (twb === null) return null;

  // Convert wind speed to m/s (min bound 0.5 m/s)
  const windKm = typeof windKmH === 'number' && !isNaN(windKmH) ? windKmH : 10;
  const windMPerS = Math.max(windKm / 3.6, 0.5);

  // Solar Radiation in W/m² (STRICTLY preserve 0 for night / shade)
  const solarRad = (typeof solarRadiationW === 'number' && !isNaN(solarRadiationW)) ? solarRadiationW : (isDaytime ? 750 : 0);

  // Globe Temperature Tg (°C):
  // Under direct sunlight (solarRad > 0), radiative solar heating increases black-globe temperature Tg above air temperature Ta.
  // Under zero solar radiation (solarRad == 0, night/heavy shade), Tg = Ta.
  let tg = tempC;
  if (solarRad > 0) {
    const solarHeating = (solarRad / 100) * (0.6 / Math.max(Math.sqrt(windMPerS), 0.5));
    tg = tempC + solarHeating;
  }

  // Natural Wet-Bulb Temperature Tnw (°C):
  let tnw = twb;
  if (solarRad > 0) {
    tnw = twb + (solarRad / 1000) * 1.5 - (windMPerS / 5);
  }

  // Outdoor WBGT Formula (ISO 7243):
  // Outdoor WBGT = 0.7 * Tnw + 0.2 * Tg + 0.1 * Ta
  const wbgt = 0.7 * tnw + 0.2 * tg + 0.1 * tempC;

  console.log(`[WBGT Engine] Inputs -> Temp: ${tempC}°C, Humidity: ${humidity}%, Wind: ${windKm}km/h (${windMPerS.toFixed(2)}m/s), Solar: ${solarRad}W/m² | Calc -> Twb: ${twb}°C, Tg: ${tg.toFixed(1)}°C, WBGT: ${wbgt.toFixed(1)}°C`);

  return Math.round(wbgt * 10) / 10;
}

/**
 * UTCI (Universal Thermal Climate Index) regression approximation (°C)
 */
export function calculateUTCI(tempC, humidity, windKmH = 10) {
  if (tempC === null || tempC === undefined || isNaN(tempC) || humidity === null || humidity === undefined || isNaN(humidity)) {
    return null;
  }

  const hi = calculateHeatIndex(tempC, humidity);
  const windKm = typeof windKmH === 'number' && !isNaN(windKmH) ? windKmH : 10;
  const windFactor = Math.log(Math.max(windKm, 1)) * 0.8;
  const utci = (hi !== null ? hi : tempC) + 0.4 * (tempC - 20) - windFactor;
  return Math.round(utci * 10) / 10;
}

export function getThermalStressLevel(wbgtC, heatIndexC, workload = 'MODERATE', acclimatized = true) {
  return evaluateHeatRiskLevel({ wbgtC, heatIndexC, workload, acclimatized });
}

export function calculateHydrationNeeds(weightKg = 70, wbgtC = 25, workload = 'MODERATE') {
  const wConfig = WORKLOAD_CATEGORIES[workload] || WORKLOAD_CATEGORIES.MODERATE;
  const baseWater = weightKg * 0.035;
  
  let hourlyRate = 0.35;
  if (wConfig.id === 'VERY_HEAVY') hourlyRate += 0.45;
  else if (wConfig.id === 'HEAVY') hourlyRate += 0.35;
  else if (wConfig.id === 'MODERATE') hourlyRate += 0.2;

  if (wbgtC > 32) hourlyRate += 0.4;
  else if (wbgtC > 28) hourlyRate += 0.25;
  else if (wbgtC > 25) hourlyRate += 0.1;

  return {
    dailyTotalLiters: Math.round((baseWater + hourlyRate * 4) * 10) / 10,
    hourlyMl: Math.round(hourlyRate * 1000),
    orsIntervalMinutes: wbgtC > 28 ? 20 : wbgtC > 25 ? 30 : 45,
  };
}

/**
 * Dynamic 3-5 Day Heat Risk Forecast Generator
 * Calculates EACH day's WBGT and heat risk individually using that day's specific forecast metrics.
 */
export function calculate3To5DayHeatRisk(dailyForecast = [], workload = 'MODERATE', acclimatized = true) {
  if (!Array.isArray(dailyForecast)) return [];

  return dailyForecast.slice(0, 5).map(day => {
    const maxT = day.maxTemp;
    const hum = typeof day.humidity === 'number' ? day.humidity : 45;
    const wind = typeof day.windSpeed === 'number' ? day.windSpeed : 10;
    const solarRad = typeof day.solarRadiation === 'number' ? day.solarRadiation : 750;
    
    const hi = calculateHeatIndex(maxT, hum);
    const wbgt = calculateWBGT(maxT, hum, wind, solarRad, true);
    const risk = evaluateHeatRiskLevel({
      wbgtC: wbgt,
      heatIndexC: hi,
      tempC: maxT,
      workload,
      acclimatized
    });

    return {
      day: day.day,
      date: day.date,
      maxTemp: maxT,
      minTemp: day.minTemp,
      humidity: hum,
      windSpeed: wind,
      solarRadiation: solarRad,
      heatIndex: hi,
      wbgt: wbgt,
      riskLevel: risk.name,
      riskCode: risk.code,
      color: risk.color,
      badgeColor: risk.badgeColor,
      condition: day.condition,
      recommendedAction: risk.action,
    };
  });
}

export const heatStressService = {
  calculateWetBulbTemp,
  calculateHeatIndex,
  calculateWBGT,
  calculateUTCI,
  getThermalStressLevel,
  evaluateHeatRiskLevel,
  calculateHydrationNeeds,
  calculate3To5DayHeatRisk,
};
