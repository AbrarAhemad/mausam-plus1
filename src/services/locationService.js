/**
 * Centralized Location Service
 * Handles browser Geolocation API, Open-Meteo Geocoding, Indian PIN Code Lookup, Nominatim Reverse Geocoding, and localStorage persistence.
 * NO HARDCODED DEFAULT CITIES.
 */

const LOCATION_STORAGE_KEY = 'mausam_plus_location_v3';

export class LocationService {
  constructor() {
    this.permissionState = 'prompt'; // 'prompt' | 'granted' | 'denied' | 'unsupported'
    this.currentLocation = this.loadSavedLocation();
    this.listeners = new Set();
    this.searchRequestId = 0;
    this.checkPermissionStatus();
  }

  async checkPermissionStatus() {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      this.permissionState = 'unsupported';
      this.notifyListeners();
      return;
    }

    if (navigator.permissions && navigator.permissions.query) {
      try {
        const status = await navigator.permissions.query({ name: 'geolocation' });
        this.permissionState = status.state;
        status.onchange = () => {
          this.permissionState = status.state;
          this.notifyListeners();
        };
      } catch (e) {
        // Permission Query API not supported, remains 'prompt'
      }
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners() {
    this.listeners.forEach(fn => fn({ 
      location: this.currentLocation, 
      permission: this.permissionState 
    }));
  }

  loadSavedLocation() {
    try {
      const saved = localStorage.getItem(LOCATION_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  }

  saveLocation(locationObj) {
    this.currentLocation = { ...locationObj, timestamp: Date.now() };
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(this.currentLocation));
    } catch (e) {
      console.error('Failed to save location to localStorage:', e);
    }
    this.notifyListeners();
  }

  async requestLocationPermission() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        this.permissionState = 'unsupported';
        this.notifyListeners();
        reject(new Error('Geolocation is not supported by your browser.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          this.permissionState = 'granted';
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          try {
            const geoInfo = await this.reverseGeocode(lat, lng);
            const newLoc = {
              latitude: lat,
              longitude: lng,
              city: geoInfo.city || 'Detected Location',
              district: geoInfo.district || geoInfo.city || '',
              state: geoInfo.state || '',
              country: geoInfo.country || 'India',
              pincode: geoInfo.pincode || '',
              timezone: geoInfo.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
              accuracy: Math.round(position.coords.accuracy),
              source: 'GPS',
            };
            this.saveLocation(newLoc);
            resolve(newLoc);
          } catch (err) {
            const newLoc = {
              latitude: lat,
              longitude: lng,
              city: `Lat ${lat.toFixed(2)}, Lng ${lng.toFixed(2)}`,
              district: '',
              state: '',
              country: '',
              pincode: '',
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              accuracy: Math.round(position.coords.accuracy),
              source: 'GPS',
            };
            this.saveLocation(newLoc);
            resolve(newLoc);
          }
        },
        (error) => {
          this.permissionState = 'denied';
          this.notifyListeners();
          reject(error);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  }

  async reverseGeocode(lat, lng) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10`);
      if (!res.ok) throw new Error('Reverse geocode failed');
      const data = await res.json();
      const addr = data.address || {};

      return {
        city: addr.city || addr.town || addr.village || addr.county || addr.suburb || 'Local Zone',
        district: addr.county || addr.state_district || '',
        state: addr.state || '',
        country: addr.country || '',
        pincode: addr.postcode || '',
      };
    } catch (e) {
      return { city: 'Local Area', state: '', country: '', pincode: '' };
    }
  }

  /**
   * Search for locations with full support for:
   * - 6-digit Indian PIN codes (e.g. 413714)
   * - Cities, Towns, Villages, Districts, States, Countries
   * - Multi-provider (India Post API + Open-Meteo + Nominatim) with deduplication & race-condition safety
   */
  async searchCities(query) {
    if (!query || query.trim().length < 2) return [];

    const reqId = ++this.searchRequestId;
    const cleanQuery = query.trim();
    const isPincode = /^\d{6}$/.test(cleanQuery);

    try {
      let results = [];

      if (isPincode) {
        results = await this.searchByPincode(cleanQuery);
      } else {
        results = await this.searchByName(cleanQuery);
      }

      // Ensure race condition protection
      if (reqId !== this.searchRequestId) {
        return [];
      }

      return results;
    } catch (e) {
      console.error('Geocoding search error:', e);
      return [];
    }
  }

  /**
   * Handle Indian 6-digit PIN code search
   */
  async searchByPincode(pincode) {
    const results = [];

    // 1. Fetch official India Post office details
    try {
      const postRes = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      if (postRes.ok) {
        const postData = await postRes.json();
        if (postData && postData[0] && postData[0].Status === 'Success') {
          const postOffices = postData[0].PostOffice || [];

          // Query Nominatim for coordinates of this PIN code area in India
          const nomRes = await fetch(
            `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=json&addressdetails=1`
          );
          let nomCoords = null;
          if (nomRes.ok) {
            const nomData = await nomRes.json();
            if (nomData && nomData.length > 0) {
              nomCoords = {
                lat: parseFloat(nomData[0].lat),
                lon: parseFloat(nomData[0].lon)
              };
            }
          }

          // Build item for each post office
          for (const po of postOffices) {
            let lat = nomCoords?.lat;
            let lng = nomCoords?.lon;

            // If no exact PIN coords from Nominatim, fallback geocode Post Office + District
            if (!lat || !lng) {
              try {
                const poNom = await fetch(
                  `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(`${po.Name}, ${po.District}, ${po.State}, India`)}&format=json&limit=1`
                );
                if (poNom.ok) {
                  const poNomData = await poNom.json();
                  if (poNomData && poNomData[0]) {
                    lat = parseFloat(poNomData[0].lat);
                    lng = parseFloat(poNomData[0].lon);
                  }
                }
              } catch (err) {
                // Ignore fallback error
              }
            }

            // Default coords if still unavailable
            if (!lat || !lng) {
              lat = 20.5937;
              lng = 78.9629;
            }

            results.push({
              latitude: lat,
              longitude: lng,
              city: po.Name,
              postOffice: po.Name,
              district: po.District,
              state: po.State,
              country: po.Country || 'India',
              pincode: pincode,
              type: 'PINCODE',
              timezone: 'Asia/Kolkata',
              source: 'PINCODE'
            });
          }
        }
      }
    } catch (e) {
      console.warn('Postcode API failed, falling back to direct geocoder:', e);
    }

    // 2. Direct Nominatim postal search fallback if India Post API had no results
    if (results.length === 0) {
      try {
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=json&addressdetails=1`
        );
        if (nomRes.ok) {
          const nomData = await nomRes.json();
          nomData.forEach(r => {
            const addr = r.address || {};
            results.push({
              latitude: parseFloat(r.lat),
              longitude: parseFloat(r.lon),
              city: addr.village || addr.town || addr.city || addr.suburb || `PIN ${pincode}`,
              district: addr.county || addr.state_district || '',
              state: addr.state || '',
              country: addr.country || 'India',
              pincode: pincode,
              type: 'PINCODE',
              timezone: 'Asia/Kolkata',
              source: 'PINCODE'
            });
          });
        }
      } catch (e) {
        console.error('Nominatim postalcode fallback error:', e);
      }
    }

    return results;
  }

  /**
   * Handle text location search (Cities, Towns, Villages, Districts, States)
   */
  async searchByName(query) {
    const combined = [];
    const seen = new Set();

    // 1. Open-Meteo Geocoding API (Fast, global, standard city database)
    try {
      const omRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10&language=en&format=json`
      );
      if (omRes.ok) {
        const omData = await omRes.json();
        if (omData.results) {
          omData.results.forEach(r => {
            const key = `${r.name.toLowerCase()}-${(r.admin1 || '').toLowerCase()}-${(r.country || '').toLowerCase()}`;
            if (!seen.has(key)) {
              seen.add(key);
              let locType = 'CITY';
              if (r.feature_code === 'PPLX' || r.feature_code === 'PPL') locType = 'TOWN';
              if (r.feature_code === 'ADM2') locType = 'DISTRICT';
              if (r.feature_code === 'ADM1') locType = 'STATE';

              combined.push({
                latitude: r.latitude,
                longitude: r.longitude,
                city: r.name,
                district: r.admin2 || r.admin1 || '',
                state: r.admin1 || '',
                country: r.country || '',
                pincode: r.postcode || '',
                type: locType,
                timezone: r.timezone || 'Asia/Kolkata',
                source: 'OPEN_METEO'
              });
            }
          });
        }
      }
    } catch (e) {
      console.warn('Open-Meteo geocode error:', e);
    }

    // 2. Nominatim OpenStreetMap API (Detailed Indian village, district, taluka coverage)
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=8`
      );
      if (nomRes.ok) {
        const nomData = await nomRes.json();
        nomData.forEach(r => {
          const addr = r.address || {};
          const cityName = addr.village || addr.town || addr.city || addr.county || r.display_name.split(',')[0];
          const key = `${cityName.toLowerCase()}-${(addr.state || '').toLowerCase()}-${(addr.country || '').toLowerCase()}`;
          
          if (!seen.has(key)) {
            seen.add(key);
            let locType = 'CITY';
            if (addr.village) locType = 'VILLAGE';
            else if (addr.town) locType = 'TOWN';
            else if (addr.county) locType = 'DISTRICT';
            else if (addr.state && cityName === addr.state) locType = 'STATE';

            combined.push({
              latitude: parseFloat(r.lat),
              longitude: parseFloat(r.lon),
              city: cityName,
              district: addr.county || addr.state_district || '',
              state: addr.state || '',
              country: addr.country || '',
              pincode: addr.postcode || '',
              type: locType,
              timezone: 'Asia/Kolkata',
              source: 'NOMINATIM'
            });
          }
        });
      }
    } catch (e) {
      console.warn('Nominatim geocode error:', e);
    }

    // Filter out bogus non-Indian results if query contains Devanagari or is an Indian place search
    const hasDevanagari = /[\u0900-\u097F]/.test(query);

    // Sort priority: Devanagari/India Match > Exact match > Starts-with > City/Town/Village
    const lowerQ = query.toLowerCase();
    combined.sort((a, b) => {
      const aIsIndia = (a.country && a.country.toLowerCase().includes('india')) ? 1 : 0;
      const bIsIndia = (b.country && b.country.toLowerCase().includes('india')) ? 1 : 0;
      if (hasDevanagari || aIsIndia !== bIsIndia) {
        if (aIsIndia !== bIsIndia) return bIsIndia - aIsIndia;
      }

      const aExact = a.city.toLowerCase() === lowerQ ? 1 : 0;
      const bExact = b.city.toLowerCase() === lowerQ ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;

      const aStarts = a.city.toLowerCase().startsWith(lowerQ) ? 1 : 0;
      const bStarts = b.city.toLowerCase().startsWith(lowerQ) ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;

      return 0;
    });

    return combined;
  }

  /**
   * Natural language location extractor & geocoding resolver.
   * Priority: Explicit query location > Conversation context > Selected location > GPS location > Default
   */
  async resolveLocationFromQuery(query, activeContextLocation = null) {
    if (!query || typeof query !== 'string') {
      return activeContextLocation || this.getCurrentLocation();
    }

    const cleanQuery = query.trim();
    const lower = cleanQuery.toLowerCase();

    // Check if query explicitly resets to current/here/my location
    if (
      lower.includes('here') || 
      lower.includes('my location') || 
      lower.includes('current location') || 
      lower.includes('यहां') || 
      lower.includes('यहाँ') || 
      lower.includes('माझे स्थान')
    ) {
      const gpsLoc = this.getCurrentLocation();
      console.log('[Location Resolver] Resetting to current/device location:', gpsLoc?.city);
      return gpsLoc ? { ...gpsLoc, source: 'GPS' } : null;
    }

    const candidateNames = [];

    // 1. Check for 6-digit Indian PIN code anywhere in prompt
    const pinMatch = cleanQuery.match(/\b\d{6}\b/);
    if (pinMatch) {
      candidateNames.push(pinMatch[0]);
    }

    // 2. Hindi & Marathi post-position pattern (location comes BEFORE post-position, e.g. "सांगली का", "पुण्यात", "कंधार मधील")
    const hindiMarathiPattern = /([a-zA-Z0-9\u0900-\u097F\s]{2,30})\s+(?:का|की|के|में|पर|से|साठी|मधील|जवळ|चा|ची|चे|बारे में)/i;
    const hmMatch = cleanQuery.match(hindiMarathiPattern);
    if (hmMatch && hmMatch[1]) {
      const cleanedHm = hmMatch[1]
        .replace(/\b(today|tomorrow|now|right now|forecast|weather|temp|temperature|climate|मौसम|हवामान|तापमान|पाऊस|कैसा|कैसी|कसा|कशी|सांगा|बताओ|बताएं)\b/gi, '')
        .trim();
      if (cleanedHm.length >= 2) {
        candidateNames.push(cleanedHm);
      }
    }

    // 3. English prepositions pattern (location comes AFTER preposition, e.g. "in Sangli", "for Pune")
    const englishPatterns = [
      /(?:weather|whether|wether|wather|temp|temperature|rain|humidity|forecast|wbgt|heat|climate|condition|aqi|air|safe|work|outside|about|how is|what is|tell me|show)\s+(?:in|at|for|near|of|around|about|to)\s+([a-zA-Z\s0-9]{2,30})/i,
      /(?:in|at|for|near|of|around|about)\s+([a-zA-Z\s0-9]{2,30})/i,
      /([a-zA-Z\s0-9]{2,30})\s+(?:weather|whether|wether|wather|temp|temperature|forecast|climate|rain|hawanman|mausam)/i,
    ];

    for (const pattern of englishPatterns) {
      const match = cleanQuery.match(pattern);
      if (match && match[1]) {
        const extracted = match[1].trim()
          .replace(/\b(today|tomorrow|at 5 pm|5pm|now|right now|forecast|risk|work|outside|safe|please|me|city|district|state|area)\b/gi, '')
          .replace(/[?.!,]/g, '')
          .trim();
        if (extracted.length >= 2) {
          candidateNames.push(extracted);
        }
      }
    }

    // 4. Tokenizer Fallback: Extract potential city tokens
    const stopWords = new Set([
      'what', 'is', 'the', 'how', 'will', 'it', 'tell', 'me', 'please', 'today', 'tomorrow',
      'weather', 'whether', 'wether', 'wather', 'temp', 'temperature', 'forecast', 'climate',
      'in', 'at', 'for', 'near', 'of', 'around', 'about', 'to', 'city', 'district', 'now',
      'rain', 'rainy', 'hot', 'cold', 'heat', 'wbgt', 'aqi', 'air', 'quality', 'risk', 'safe',
      'work', 'outside', 'day', 'night', 'show', 'check', 'give', 'details', 'summary', 'like',
      'का', 'की', 'के', 'में', 'पर', 'से', 'आज', 'कल', 'हवामान', 'मौसम', 'तापमान', 'पाऊस',
      'कैसा', 'कैसी', 'कसा', 'कशी', 'सांगा', 'बताओ', 'बताएं', 'बताइये', 'आहे', 'है', 'होगा', 'होगी',
      'साठी', 'मधील', 'जवळ', 'चा', 'ची', 'चे', 'बारे', 'जानकारी'
    ]);

    const words = cleanQuery.replace(/[?.!,]/g, '').split(/\s+/);
    const filteredTokens = words.filter(w => w.length >= 2 && !stopWords.has(w.toLowerCase()));

    if (filteredTokens.length > 0) {
      candidateNames.push(filteredTokens.join(' '));
      filteredTokens.forEach(t => candidateNames.push(t));
    }

    // Attempt geocoding lookup for candidate names
    for (const name of candidateNames) {
      if (!name || name.length < 2) continue;
      console.log('[Location Resolver] Attempting geocoding resolution for candidate:', name);
      const searchResults = await this.searchCities(name);
      if (searchResults && searchResults.length > 0) {
        const match = searchResults[0];
        const resolvedLoc = {
          city: match.city || match.postOffice,
          district: match.district,
          state: match.state || match.country,
          country: match.country,
          pincode: match.pincode || '',
          latitude: match.latitude,
          longitude: match.longitude,
          source: 'user_query',
          queryName: name
        };
        console.log('[Location Resolver] Successfully resolved query location:', resolvedLoc);
        return resolvedLoc;
      }
    }

    // If query has no explicit location mentioned, return active conversation context if present
    if (activeContextLocation) {
      console.log('[Location Resolver] Reusing active conversation location context:', activeContextLocation.city);
      return activeContextLocation;
    }

    // Fall back to currently selected/GPS location
    return this.getCurrentLocation();
  }

  setManualLocation(locationObj) {
    this.saveLocation({
      ...locationObj,
      source: 'MANUAL',
    });
  }

  getCurrentLocation() {
    return this.currentLocation;
  }
}

export const locationService = new LocationService();
