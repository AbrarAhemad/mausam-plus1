/**
 * Centralized Heat Risk Configuration & Occupational Thresholds
 * 
 * Based on Authoritative Occupational Standards:
 * 1. NIOSH Criteria for a Recommended Standard: Occupational Exposure to Heat and Hot Environments (DHHS/NIOSH Pub No. 2016-106)
 * 2. OSHA Technical Manual (OTM) Section III: Chapter 4 - Heat Stress
 * 3. ACGIH TLVs and BEIs for Thermal Stress & ISO 7243 Assessment Criteria
 * 
 * Workload Rates & NIOSH WBGT Thresholds (°C):
 * - Light (~180 W): Writing, typing, driving, light assembly. REL (Acclimatized) = 30.0°C, RAL (Unacclimatized) = 28.0°C
 * - Moderate (~300 W): Walking, weeding, scrubbing, lifting moderate loads. REL = 28.0°C, RAL = 26.0°C
 * - Heavy (~415 W): Manual digging, shoveling, roofing, construction labor. REL = 26.0°C, RAL = 24.0°C
 * - Very Heavy (~520 W): Heavy sledgehammering, intense athletic work. REL = 25.0°C, RAL = 23.0°C
 */

export const WORKLOAD_CATEGORIES = {
  LIGHT: {
    id: 'LIGHT',
    label: 'Light Work',
    description: 'Sitting, writing, typing, light bench work (~180W)',
    watts: 180,
    relWBGT: 30.0, // NIOSH REL (Acclimatized)
    ralWBGT: 28.0, // NIOSH RAL (Unacclimatized)
  },
  MODERATE: {
    id: 'MODERATE',
    label: 'Moderate Work',
    description: 'Walking, weeding, scrubbing, lifting moderate loads (~300W)',
    watts: 300,
    relWBGT: 28.0,
    ralWBGT: 26.0,
  },
  HEAVY: {
    id: 'HEAVY',
    label: 'Heavy Work',
    description: 'Manual digging, shoveling, roofing, construction labor (~415W)',
    watts: 415,
    relWBGT: 26.0,
    ralWBGT: 24.0,
  },
  VERY_HEAVY: {
    id: 'VERY_HEAVY',
    label: 'Very Heavy Work',
    description: 'Heavy sledgehammering, intense athletic/military work (~520W)',
    watts: 520,
    relWBGT: 25.0,
    ralWBGT: 23.0,
  }
};

export const ACCLIMATIZATION_STATUS = {
  ACCLIMATIZED: {
    id: 'ACCLIMATIZED',
    label: 'Acclimatized Worker',
    description: 'Worker exposed to heat continuously for 7-14 days',
  },
  UNACCLIMATIZED: {
    id: 'UNACCLIMATIZED',
    label: 'Unacclimatized Worker',
    description: 'New worker or worker returning after absence (>= 7 days away)',
  }
};

/**
 * Dynamically evaluate occupational heat risk level based on WBGT, workload, and acclimatization.
 */
export function evaluateHeatRiskLevel({
  wbgtC,
  heatIndexC,
  tempC,
  workload = 'MODERATE',
  acclimatized = true
}) {
  if (wbgtC === null || wbgtC === undefined || isNaN(wbgtC)) {
    return {
      name: 'DATA UNAVAILABLE',
      code: 'UNAVAILABLE',
      color: 'bg-slate-800 text-slate-400 border-slate-700',
      badgeColor: 'bg-slate-900 text-slate-400 border-slate-800',
      textColor: 'text-slate-400',
      dotColor: 'bg-slate-500',
      description: 'Required meteorological calculation inputs are unpopulated.',
      action: 'Awaiting weather API synchronization.',
      workRestRatio: '100% Work / Normal Breaks',
    };
  }

  const wConfig = WORKLOAD_CATEGORIES[workload] || WORKLOAD_CATEGORIES.MODERATE;
  const limitWBGT = acclimatized ? wConfig.relWBGT : wConfig.ralWBGT;

  const diff = wbgtC - limitWBGT;

  if (diff >= 4.0) {
    return {
      name: 'EXTREME DANGER',
      code: 'EXTREME',
      limitWBGT: limitWBGT,
      wbgt: wbgtC,
      color: 'bg-red-600 text-white border-red-500',
      badgeColor: 'bg-red-950 text-red-400 border-red-800',
      textColor: 'text-red-400',
      dotColor: 'bg-red-500',
      description: `Estimated WBGT (${wbgtC}°C) exceeds the NIOSH limit (${limitWBGT}°C) by >=4.0°C for ${wConfig.label} (${acclimatized ? 'Acclimatized' : 'Unacclimatized'}). Extreme heat stroke threat.`,
      action: 'Cease non-essential heavy outdoor physical labor. Implement 15-min work / 45-min shaded rest schedule.',
      workRestRatio: '15 min Work / 45 min Shade Rest',
    };
  } else if (diff >= 2.0) {
    return {
      name: 'VERY HIGH DANGER',
      code: 'VERY_HIGH',
      limitWBGT: limitWBGT,
      wbgt: wbgtC,
      color: 'bg-rose-600 text-white border-rose-500',
      badgeColor: 'bg-rose-950 text-rose-400 border-rose-800',
      textColor: 'text-rose-400',
      dotColor: 'bg-rose-500',
      description: `Estimated WBGT (${wbgtC}°C) exceeds the NIOSH limit (${limitWBGT}°C) by >=2.0°C. High risk of heat exhaustion and cramps.`,
      action: 'Implement 30-min work / 30-min shaded rest schedule. Mandatory hydration & buddy system.',
      workRestRatio: '30 min Work / 30 min Shade Rest',
    };
  } else if (diff >= 0.0) {
    return {
      name: 'HIGH CAUTION',
      code: 'HIGH',
      limitWBGT: limitWBGT,
      wbgt: wbgtC,
      color: 'bg-orange-600 text-white border-orange-500',
      badgeColor: 'bg-orange-950 text-orange-400 border-orange-800',
      textColor: 'text-orange-400',
      dotColor: 'bg-orange-500',
      description: `Estimated WBGT (${wbgtC}°C) exceeds the NIOSH Action Level (${limitWBGT}°C) for ${wConfig.label} (${acclimatized ? 'Acclimatized' : 'Unacclimatized'}).`,
      action: 'Implement 45-min work / 15-min shaded rest schedule. Drink 250ml water/ORS every 20 minutes.',
      workRestRatio: '45 min Work / 15 min Shade Rest',
    };
  } else if (diff >= -3.0) {
    return {
      name: 'MODERATE CAUTION',
      code: 'CAUTION',
      limitWBGT: limitWBGT,
      wbgt: wbgtC,
      color: 'bg-amber-500 text-slate-950 border-amber-400',
      badgeColor: 'bg-amber-950 text-amber-400 border-amber-800',
      textColor: 'text-amber-400',
      dotColor: 'bg-amber-400',
      description: `Estimated WBGT (${wbgtC}°C) is approaching NIOSH threshold (${limitWBGT}°C) for ${wConfig.label}. Moderate thermal stress.`,
      action: 'Ensure regular hydration (250ml every 30 minutes). Monitor unacclimatized workers closely.',
      workRestRatio: 'Standard Work / Regular Hydration Breaks',
    };
  }

  return {
    name: 'LOW / SAFE RISK',
    code: 'LOW',
    limitWBGT: limitWBGT,
    wbgt: wbgtC,
    color: 'bg-emerald-600 text-white border-emerald-500',
    badgeColor: 'bg-emerald-950 text-emerald-400 border-emerald-800',
    textColor: 'text-emerald-400',
    dotColor: 'bg-emerald-500',
    description: `Estimated WBGT (${wbgtC}°C) is safely below the NIOSH threshold (${limitWBGT}°C) for ${wConfig.label} (${acclimatized ? 'Acclimatized' : 'Unacclimatized'}).`,
    action: 'Outdoor physical labor is safe under standard precautions.',
    workRestRatio: '100% Normal Work Schedule',
  };
}
