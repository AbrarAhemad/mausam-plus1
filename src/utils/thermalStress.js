/**
 * Thermal Stress Utility Functions
 * Calculates Heat Index, WBGT, UTCI, and Thermal Risk Levels based on weather variables.
 */

// Steadman / NOAA Heat Index Calculation
export function calculateHeatIndex(tempC, humidity) {
  const tempF = (tempC * 9) / 5 + 32;
  if (tempF < 80) {
    return tempC; // Heat index is not meaningful below 80°F (26.7°C)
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

  // Adjustments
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

// WBGT (Wet Bulb Globe Temp) Estimation formula
export function calculateWBGT(tempC, humidity, windKmH = 10, solarRadiationW = 800) {
  // Simplified Liljegren / Australian BOM WBGT approximation formula
  const vp = (humidity / 100) * 6.105 * Math.exp((17.27 * tempC) / (237.7 + tempC));
  const windMPerS = windKmH / 3.6;
  const solarFactor = Math.min(solarRadiationW / 1000, 1.2);
  
  // Outdoor solar WBGT formula approximation
  const wbgt = 0.567 * tempC + 0.393 * vp + 3.94 + solarFactor * 2.1 - windMPerS * 0.4;
  return Math.round(wbgt * 10) / 10;
}

// UTCI (Universal Thermal Climate Index) Estimation
export function calculateUTCI(tempC, humidity, windKmH = 10) {
  // UTCI regression approximation for typical outdoor conditions
  const hi = calculateHeatIndex(tempC, humidity);
  const windFactor = Math.log(Math.max(windKmH, 1)) * 0.8;
  const utci = hi + 0.4 * (tempC - 20) - windFactor;
  return Math.round(utci * 10) / 10;
}

// Get Thermal Risk Level & Category
export function getThermalStressLevel(wbgtC, heatIndexC) {
  if (wbgtC >= 32 || heatIndexC >= 42) {
    return {
      level: 'EXTREME DANGER',
      code: 'extreme',
      color: 'bg-red-600 text-white border-red-500',
      badgeColor: 'bg-red-950 text-red-400 border-red-800',
      textColor: 'text-red-400',
      gradient: 'from-red-600 via-rose-600 to-amber-600',
      description: 'Heat stroke imminent under direct activity. Emergency public health intervention required.',
      action: 'Cease outdoor physical labor immediately. Seek air-cooled shelters.',
    };
  } else if (wbgtC >= 29.4 || heatIndexC >= 38) {
    return {
      level: 'HIGH DANGER',
      code: 'danger',
      color: 'bg-orange-600 text-white border-orange-500',
      badgeColor: 'bg-orange-950 text-orange-400 border-orange-800',
      textColor: 'text-orange-400',
      gradient: 'from-orange-500 to-amber-600',
      description: 'Severe heat cramps and heat exhaustion probable. High stress on outdoor workers and vulnerable groups.',
      action: 'Limit outdoor exposure to 15-minute intervals with mandatory shade breaks.',
    };
  } else if (wbgtC >= 26.7 || heatIndexC >= 32) {
    return {
      level: 'MODERATE CAUTION',
      code: 'caution',
      color: 'bg-amber-500 text-slate-950 border-amber-400',
      badgeColor: 'bg-amber-950 text-amber-400 border-amber-800',
      textColor: 'text-amber-400',
      gradient: 'from-amber-500 to-yellow-500',
      description: 'Fatigue possible with prolonged exposure and activity.',
      action: 'Hydrate frequently with ORS / electrolyte water every 30 minutes.',
    };
  }
  return {
    level: 'NORMAL COMFORT',
    code: 'normal',
    color: 'bg-emerald-600 text-white border-emerald-500',
    badgeColor: 'bg-emerald-950 text-emerald-400 border-emerald-800',
    textColor: 'text-emerald-400',
    gradient: 'from-emerald-500 to-teal-600',
    description: 'Safe outdoor environment. Low thermal stress risk.',
    action: 'Standard daily outdoor activity safe.',
  };
}

// Hydration calculator (liters per hour needed)
export function calculateHydrationNeeds(weightKg = 70, heatIndexC = 35, physicalActivity = 'moderate') {
  const baseWater = weightKg * 0.035; // base daily liters
  let hourlyRate = 0.3; // base 300ml/hr
  
  if (heatIndexC > 40) hourlyRate += 0.5;
  else if (heatIndexC > 35) hourlyRate += 0.3;
  else if (heatIndexC > 30) hourlyRate += 0.15;

  if (physicalActivity === 'heavy') hourlyRate += 0.4;
  else if (physicalActivity === 'moderate') hourlyRate += 0.2;

  return {
    dailyTotalLiters: Math.round((baseWater + hourlyRate * 4) * 10) / 10,
    hourlyMl: Math.round(hourlyRate * 1000),
    orsIntervalMinutes: heatIndexC > 38 ? 45 : 90,
  };
}
