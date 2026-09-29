/**
 * Development Diagnostics Service
 * Tracks status, latencies, endpoints, and error states across all APIs.
 */

export class DiagnosticsService {
  constructor() {
    this.services = {
      locationAPI: { name: 'Browser Geolocation API', status: 'CONNECTED', endpoint: 'navigator.geolocation', lastCheck: new Date().toLocaleTimeString(), latencyMs: 15 },
      geocodingAPI: { name: 'Open-Meteo Geocoding / Nominatim', status: 'CONNECTED', endpoint: 'https://geocoding-api.open-meteo.com', lastCheck: new Date().toLocaleTimeString(), latencyMs: 120 },
      weatherAPI: { name: 'Open-Meteo Realtime Meteorological API', status: 'CONNECTED', endpoint: 'https://api.open-meteo.com/v1/forecast', lastCheck: new Date().toLocaleTimeString(), latencyMs: 180 },
      airQualityAPI: { name: 'Open-Meteo Air Quality API', status: 'CONNECTED', endpoint: 'https://air-quality-api.open-meteo.com/v1/air-quality', lastCheck: new Date().toLocaleTimeString(), latencyMs: 150 },
      radarAPI: { name: 'Global Radar Composite API', status: 'DEMO MODE', endpoint: 'https://tile.openweathermap.org (Demo Overlay)', lastCheck: new Date().toLocaleTimeString(), latencyMs: 45 },
      vayuAI: { name: 'VAYU AI RAG Knowledge Engine', status: 'CONNECTED', endpoint: 'Local Multi-lingual RAG Service', lastCheck: new Date().toLocaleTimeString(), latencyMs: 25 },
    };
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  updateServiceStatus(key, { status, latencyMs, error }) {
    if (this.services[key]) {
      this.services[key] = {
        ...this.services[key],
        status: status || this.services[key].status,
        latencyMs: latencyMs !== undefined ? latencyMs : this.services[key].latencyMs,
        lastCheck: new Date().toLocaleTimeString(),
        error: error || null,
      };
      this.listeners.forEach(fn => fn(this.services));
    }
  }

  getDiagnostics() {
    return this.services;
  }
}

export const diagnosticsService = new DiagnosticsService();
