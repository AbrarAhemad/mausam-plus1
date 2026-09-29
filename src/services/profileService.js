/**
 * Profile & Farmer Setup & Widget Registry Service
 * Handles profile persistence, profile launch ordering, farmer setup data, and custom widget layout.
 */

const PROFILE_ORDER_KEY = 'mausam_plus_profile_order';
const ACTIVE_PROFILE_KEY = 'mausam_plus_active_profile';
const FARMER_SETUP_KEY = 'mausam_plus_farmer_setup';
const WIDGET_CONFIG_KEY = 'mausam_plus_widget_config';

export const DEFAULT_PROFILES_LIST = [
  {
    id: 'DEFAULT',
    name: 'General Weather',
    description: 'Real-time weather metrics, AQI, live compass, hourly forecast, and thermal stress indicators.',
    tags: ['Live Weather', 'AQI', '7-Day Outlook', 'Heat Risk'],
  },
  {
    id: 'TRAVELLER',
    name: 'Traveller & Transit',
    description: 'Destination climate forecasts, route hazards, road surface temperatures, and AI dynamic packing checklist.',
    tags: ['Destination Weather', 'Route Risks', 'Dynamic Packing', 'Travel Radar'],
  },
  {
    id: 'FARMER',
    name: 'Farmer & Agriculture',
    description: 'Precision spray window calculator, soil moisture metrics, evapotranspiration rates, and crop heat advisories.',
    tags: ['Spray Window', 'Soil Moisture', 'ET0 Evapotranspiration', 'Crop Advisory'],
  },
  {
    id: 'CUSTOM',
    name: 'Custom Dashboard',
    description: 'Tailored view allowing you to enable, disable, and reorder widgets across all profiles.',
    tags: ['Drag & Reorder', 'Toggle Widgets', 'Personal Layout'],
  },
];

export const DEFAULT_FARMER_SETUP = {
  farmName: 'Shirpur Bio-Farm',
  primaryCrop: 'Cotton (Kapas)',
  cropStage: 'Vegetative Growth',
  farmLocation: 'Shirpur, Maharashtra',
};

export const DEFAULT_WIDGET_REGISTRY = [
  { id: 'w-weather', title: 'Current Weather & Quick Stats', category: 'Weather', enabled: true, order: 1 },
  { id: 'w-thermal', title: 'Human Thermal Stress Hub', category: 'Heat Intelligence', enabled: true, order: 2 },
  { id: 'w-aqi', title: 'Air Quality Index (AQI Breakdown)', category: 'Environment', enabled: true, order: 3 },
  { id: 'w-hourly', title: '24-Hour Forecast & WBGT Curve', category: 'Forecast', enabled: true, order: 4 },
  { id: 'w-spray', title: 'Farmer Precision Spray Window Calculator', category: 'Agriculture', enabled: true, order: 5 },
  { id: 'w-irrigation', title: 'Irrigation Recommendation & Soil Moisture', category: 'Agriculture', enabled: true, order: 6 },
  { id: 'w-crop', title: 'Crop Advisory & Heat Stress', category: 'Agriculture', enabled: true, order: 7 },
  { id: 'w-travel', title: 'Travel Route & Dynamic Packing Checklist', category: 'Travel', enabled: false, order: 8 },
  { id: 'w-road', title: 'Highway Road Surface Heat Hazards', category: 'Travel', enabled: false, order: 9 },
];

export class ProfileService {
  constructor() {
    this.profileOrder = this.loadProfileOrder();
    this.activeProfileId = this.loadActiveProfileId() || this.profileOrder[0]; // first profile in order!
    this.farmerSetup = this.loadFarmerSetup();
    this.widgetConfig = this.loadWidgetConfig();
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners() {
    this.listeners.forEach(fn => fn({
      profileOrder: this.profileOrder,
      activeProfileId: this.activeProfileId,
      farmerSetup: this.farmerSetup,
      widgetConfig: this.widgetConfig,
    }));
  }

  // --- Profile Order Management ---
  loadProfileOrder() {
    try {
      const saved = localStorage.getItem(PROFILE_ORDER_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return ['DEFAULT', 'TRAVELLER', 'FARMER', 'CUSTOM'];
  }

  saveProfileOrder(orderArray) {
    this.profileOrder = orderArray;
    try {
      localStorage.setItem(PROFILE_ORDER_KEY, JSON.stringify(orderArray));
    } catch (e) {}
    this.notifyListeners();
  }

  moveProfile(id, direction) {
    const idx = this.profileOrder.indexOf(id);
    if (idx === -1) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= this.profileOrder.length) return;

    const newOrder = [...this.profileOrder];
    const [moved] = newOrder.splice(idx, 1);
    newOrder.splice(targetIdx, 0, moved);
    this.saveProfileOrder(newOrder);
  }

  restoreDefaultProfileOrder() {
    this.saveProfileOrder(['DEFAULT', 'TRAVELLER', 'FARMER', 'CUSTOM']);
  }

  // --- Active Profile Management ---
  loadActiveProfileId() {
    try {
      return localStorage.getItem(ACTIVE_PROFILE_KEY);
    } catch (e) {
      return null;
    }
  }

  setActiveProfile(id) {
    this.activeProfileId = id;
    try {
      localStorage.setItem(ACTIVE_PROFILE_KEY, id);
    } catch (e) {}
    this.notifyListeners();
  }

  // --- Farmer Setup Management ---
  loadFarmerSetup() {
    try {
      const saved = localStorage.getItem(FARMER_SETUP_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return DEFAULT_FARMER_SETUP;
  }

  saveFarmerSetup(setupObj) {
    this.farmerSetup = { ...this.farmerSetup, ...setupObj };
    try {
      localStorage.setItem(FARMER_SETUP_KEY, JSON.stringify(this.farmerSetup));
    } catch (e) {}
    this.notifyListeners();
  }

  // --- Custom Widget Config Management ---
  loadWidgetConfig() {
    try {
      const saved = localStorage.getItem(WIDGET_CONFIG_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return DEFAULT_WIDGET_REGISTRY;
  }

  saveWidgetConfig(configArray) {
    this.widgetConfig = configArray;
    try {
      localStorage.setItem(WIDGET_CONFIG_KEY, JSON.stringify(configArray));
    } catch (e) {}
    this.notifyListeners();
  }

  toggleWidget(id) {
    const updated = this.widgetConfig.map(w => w.id === id ? { ...w, enabled: !w.enabled } : w);
    this.saveWidgetConfig(updated);
  }

  moveWidget(idx, direction) {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= this.widgetConfig.length) return;
    const updated = [...this.widgetConfig];
    const [moved] = updated.splice(idx, 1);
    updated.splice(targetIdx, 0, moved);
    this.saveWidgetConfig(updated);
  }

  restoreDefaultWidgets() {
    this.saveWidgetConfig(DEFAULT_WIDGET_REGISTRY);
  }
}

export const profileService = new ProfileService();
