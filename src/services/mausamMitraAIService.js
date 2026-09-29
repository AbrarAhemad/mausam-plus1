/**
 * MAUSAM MITRA AI Service
 * Conversational AI weather and heat-health assistant using real meteorological context.
 */

import { weatherService } from './weatherService';
import { airQualityService } from './airQualityService';
import { calculateHeatIndex, calculateWBGT, calculateUTCI } from './heatStressService';
import { evaluateHeatRiskLevel } from '../config/heatRiskConfig';
import { locationService } from './locationService';

export class MausamMitraAIService {
  async queryMausamMitra({ question, location, language = 'en', history = [] }) {
    console.log("[AI] Send clicked");
    console.log("[AI] Message:", question);

    // Resolve location priority: Query location > Conversation context location > Selected location > GPS
    const resolvedLoc = await locationService.resolveLocationFromQuery(question, location);
    const loc = resolvedLoc || locationService.getCurrentLocation() || {
      city: 'Sangli',
      state: 'Maharashtra',
      latitude: 16.85,
      longitude: 74.58,
      source: 'DEFAULT'
    };

    console.log("[AI Context] Effective Weather Location:", {
      city: loc.city,
      state: loc.state,
      latitude: loc.latitude,
      longitude: loc.longitude,
      source: loc.source
    });

    // Fetch real weather data for the resolved coordinates
    let currentWeather = null;
    try {
      if (loc.latitude !== undefined && loc.longitude !== undefined) {
        currentWeather = await weatherService.fetchWeatherData(loc.latitude, loc.longitude);
      } else {
        currentWeather = weatherService.getWeather();
      }
    } catch (err) {
      console.error("[AI Weather Fetch Error]", err);
      currentWeather = weatherService.getWeather();
    }

    const currentAQI = airQualityService.getAQI();

    const temp = currentWeather?.temp;
    const humidity = currentWeather?.humidity;
    const windSpeed = currentWeather?.windSpeed;
    const solarRad = currentWeather?.solarRadiation ?? 0;
    const isNight = currentWeather?.isDay === false;

    const heatIndex = (temp !== undefined && humidity !== undefined) ? calculateHeatIndex(temp, humidity) : null;
    const wbgt = (temp !== undefined && humidity !== undefined) ? calculateWBGT(temp, humidity, windSpeed ?? 12, solarRad) : null;
    const utci = (temp !== undefined && humidity !== undefined) ? calculateUTCI(temp, humidity, windSpeed ?? 12) : null;
    const riskLevel = wbgt !== null ? evaluateHeatRiskLevel(wbgt, heatIndex ?? temp, temp) : null;

    const payload = {
      message: question,
      language: language,
      location: {
        latitude: loc.latitude,
        longitude: loc.longitude,
        city: loc.city || 'Selected Area',
        state: loc.state || loc.country || '',
        source: loc.source || 'user_query'
      },
      weather: {
        temperature: temp,
        apparentTemperature: currentWeather?.feelsLike ?? heatIndex ?? temp,
        humidity: humidity,
        windSpeed: windSpeed,
        condition: currentWeather?.condition || 'Clear Sky'
      },
      airQuality: {
        aqi: currentAQI?.aqi,
        pm25: currentAQI?.pm25,
        pm10: currentAQI?.pm10
      },
      heat: {
        heatIndex: heatIndex,
        wbgt: wbgt,
        utci: utci,
        riskLevel: riskLevel?.name || riskLevel?.code || 'NORMAL'
      }
    };

    const evidence = {
      locationName: loc.city ? `${loc.city}${loc.state ? `, ${loc.state}` : ''}` : 'Requested Location',
      temperature: temp !== undefined ? `${temp}°C` : 'N/A',
      feelsLike: currentWeather?.feelsLike !== undefined ? `${currentWeather.feelsLike}°C` : (temp !== undefined ? `${temp}°C` : 'N/A'),
      humidity: humidity !== undefined ? `${humidity}%` : 'N/A',
      windSpeed: windSpeed !== undefined ? `${windSpeed} km/h` : 'N/A',
      aqi: currentAQI?.aqi !== undefined ? `${currentAQI.aqi}` : 'N/A',
      wbgt: wbgt !== null && wbgt !== undefined ? `${wbgt.toFixed(1)}°C` : 'N/A',
      uvIndex: currentWeather?.uvIndex !== undefined ? `${currentWeather.uvIndex}` : 'N/A',
      heatRisk: riskLevel?.name || 'NORMAL'
    };

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      console.log("[AI] Response status:", response.status);

      if (!response.ok) {
        throw new Error(`AI request failed: HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log("[AI] Response:", data);

      return {
        answer: data.response || "I couldn't process the response. Please try again.",
        evidence: data.evidence || evidence,
        effectiveLocation: loc,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error("[AI] Error fetching AI response, using local fallback:", error);
      const fallbackRes = this.generateFallbackAnswer({ question, payload, riskLevel, language, temp, wbgt, evidence, currentWeather, currentAQI });
      return {
        ...fallbackRes,
        effectiveLocation: loc
      };
    }
  }

  generateFallbackAnswer({ question, payload, riskLevel, language, temp, wbgt, evidence, currentWeather, currentAQI }) {
    const msgLower = (question || '').trim().toLowerCase();
    const city = payload.location?.city || 'your location';
    const state = payload.location?.state ? `, ${payload.location.state}` : '';
    const locationStr = `${city}${state}`;

    const tempStr = temp !== undefined ? `${temp}` : 'N/A';
    const feelsLikeStr = payload.weather?.apparentTemperature !== undefined ? `${payload.weather.apparentTemperature}` : tempStr;
    const cond = payload.weather?.condition || 'Clear Sky';
    const humStr = payload.weather?.humidity !== undefined ? `${payload.weather.humidity}` : 'N/A';
    const windStr = payload.weather?.windSpeed !== undefined ? `${payload.weather.windSpeed}` : 'N/A';
    const aqiStr = payload.airQuality?.aqi !== undefined ? `${payload.airQuality.aqi}` : 'N/A';
    const pm25Str = payload.airQuality?.pm25 !== undefined ? `${payload.airQuality.pm25}` : 'N/A';
    const pm10Str = payload.airQuality?.pm10 !== undefined ? `${payload.airQuality.pm10}` : 'N/A';
    const wbgtStr = wbgt !== null && wbgt !== undefined ? `${wbgt}` : 'N/A';
    const heatRisk = riskLevel?.name || payload.heat?.riskLevel || 'MODERATE';

    const numericWbgt = typeof wbgt === 'number' ? wbgt : parseFloat(wbgtStr);
    const numericAqi = typeof payload.airQuality?.aqi === 'number' ? payload.airQuality.aqi : parseFloat(aqiStr);

    const isExtremeHeat = (
      heatRisk.includes('ALERT') || 
      heatRisk.includes('DANGER') || 
      heatRisk.includes('EXTREME') || 
      heatRisk.includes('SEVERE') || 
      (!isNaN(numericWbgt) && numericWbgt >= 30)
    );

    let answerText = '';

    // Check if live data is missing
    if (temp === undefined && !payload.location?.city) {
      if (language === 'hi') {
        answerText = `आपकी स्थिति के लिए लाइव मौसम डेटा उपलब्ध नहीं है। कृपया नेटवर्क या लोकेशन सेटिंग जांचें।`;
      } else if (language === 'mr') {
        answerText = `तुमच्या ठिकाणासाठी थेट हवामान डेटा उपलब्ध नाही. कृपया नेटवर्क किंवा लोकेशन सेटिंग तपासा.`;
      } else {
        answerText = `Live meteorological data for your location is currently unavailable. Please check your network and location settings.`;
      }
    }
    // 1. GREETINGS
    else if (/^(hi|hello|hey|namaste|greetings|नमस्ते|नमस्कार|हलो|हेलो)(\s+|$)/i.test(msgLower) || msgLower === 'hi' || msgLower === 'hello' || msgLower === 'namaste') {
      if (language === 'hi') {
        answerText = `नमस्ते! मैं मौसम मित्र हूँ, आपका मौसम और ताप-स्वास्थ्य सहायक। ${locationStr} में वर्तमान तापमान ${tempStr}°C (${cond}) है और ताप जोखिम स्तर ${heatRisk} है। आज मैं आपकी क्या सहायता कर सकता हूँ?`;
      } else if (language === 'mr') {
        answerText = `नमस्कार! मी हवामान मित्र आहे, तुमचा हवामान आणि उष्मा-आरोग्य सहाय्यक. ${locationStr} मध्ये सध्याचे तापमान ${tempStr}°C (${cond}) आहे आणि उष्मा धोका ${heatRisk} आहे. मी तुम्हाला कशी मदत करू शकेन?`;
      } else {
        answerText = `Hello! I am MAUSAM MITRA, your weather and heat-health assistant. Currently in ${locationStr}, the temperature is ${tempStr}°C (${cond}) with Heat Risk classified as ${heatRisk}. How can I assist you with weather, safety, travel, or outdoor activities today?`;
      }
    }
    // 2. RAIN / UMBRELLA
    else if (msgLower.includes('rain') || msgLower.includes('umbrella') || msgLower.includes('shower') || msgLower.includes('drizzle') || msgLower.includes('बारिश') || msgLower.includes('पाऊस') || msgLower.includes('छत्री') || msgLower.includes('छाता')) {
      const isRainyCond = cond.toLowerCase().includes('rain') || cond.toLowerCase().includes('drizzle') || cond.toLowerCase().includes('shower') || cond.toLowerCase().includes('thunder');
      const isHighHum = !isNaN(parseFloat(humStr)) && parseFloat(humStr) > 75;

      if (isRainyCond || isHighHum) {
        if (language === 'hi') {
          answerText = `हाँ, आज ${locationStr} में वर्षा की संभावना है (मौसम: ${cond}, आर्द्रता: ${humStr}%)। बाहर जाते समय छाता साथ रखना उचित रहेगा।`;
        } else if (language === 'mr') {
          answerText = `होय, आज ${locationStr} मध्ये पावसाची शक्यता आहे (हवामान: ${cond}, आद्रता: ${humStr}%)। सोबत छत्री ठेवा.`;
        } else {
          answerText = `Yes, rain or high moisture is expected today in ${locationStr} (Condition: ${cond}, Humidity: ${humStr}%). Carrying an umbrella is recommended.`;
        }
      } else {
        if (language === 'hi') {
          answerText = `आज ${locationStr} में बारिश की संभावना कम है। वर्तमान मौसम मुख्य रूप से ${cond} (आर्द्रता: ${humStr}%) रहेगा। छाते की आवश्यकता नहीं है, लेकिन धूप से बचाव रखें।`;
        } else if (language === 'mr') {
          answerText = `आज ${locationStr} मध्ये पावसाची शक्यता कमी आहे. सध्याचे हवामान ${cond} (आद्रता: ${humStr}%) आहे. छत्रीची गरज नाही, परंतु उन्हापासून संरक्षण करा.`;
        } else {
          answerText = `Rain probability is low in ${locationStr} today. Current weather is ${cond} with ${humStr}% humidity. An umbrella is not strictly required, but carry sun protection for heat exposure.`;
        }
      }
    }
    // 3. TEMPERATURE
    else if (msgLower.includes('temperature') || msgLower.includes('temp') || msgLower.includes('hot') || msgLower.includes('cold') || msgLower.includes('right now') || msgLower.includes('तापमान') || msgLower.includes('मौसम')) {
      if (language === 'hi') {
        answerText = `${locationStr} में वर्तमान तापमान ${tempStr}°C (महसूस: ${feelsLikeStr}°C) है। स्थिति: ${cond}, आर्द्रता: ${humStr}%, हवा की गति: ${windStr} km/h, और ताप जोखिम: ${heatRisk}।`;
      } else if (language === 'mr') {
        answerText = `${locationStr} मध्ये सध्याचे तापमान ${tempStr}°C (जाणवणारा: ${feelsLikeStr}°C) आहे. स्थिती: ${cond}, आद्रता: ${humStr}%, वारा: ${windStr} km/h, आणि उष्मा धोका: ${heatRisk}.`;
      } else {
        answerText = `Current temperature in ${locationStr} is ${tempStr}°C (feels like ${feelsLikeStr}°C) with ${cond} skies. Humidity is ${humStr}%, Wind speed is ${windStr} km/h, and Heat Risk is classified as ${heatRisk}.`;
      }
    }
    // 4. WORK / OUTDOOR SAFETY
    else if (msgLower.includes('work') || msgLower.includes('outside') || msgLower.includes('safe') || msgLower.includes('labor') || msgLower.includes('outdoor') || msgLower.includes('काम') || msgLower.includes('श्रम') || msgLower.includes('बाहर')) {
      if (isExtremeHeat) {
        if (language === 'hi') {
          answerText = `अत्यधिक गर्मी के कारण ${locationStr} में दोपहर के समय बाहर भारी काम करना सुरक्षित नहीं है! वर्तमान तापमान ${tempStr}°C (महसूस ${feelsLikeStr}°C) और WBGT ${wbgtStr}°C (${heatRisk}) है। हर घंटे 15 मिनट छांव में आराम करें और पर्याप्त पानी/ORS लें।`;
        } else if (language === 'mr') {
          answerText = `जास्त उष्णतेमुळे ${locationStr} मध्ये दुपारच्या वेळी बाहेर काम करणे सुरक्षित नाही! सध्याचे तापमान ${tempStr}°C (जाणवणारा ${feelsLikeStr}°C) आणि WBGT ${wbgtStr}°C (${heatRisk}) आहे. दर तासाला १५ मिनिटे सावलीत विश्रांती घ्या.`;
        } else {
          answerText = `Outdoor physical labor is NOT RECOMMENDED currently in ${locationStr} due to ${heatRisk} conditions (Temperature: ${tempStr}°C, Feels Like: ${feelsLikeStr}°C, Est. WBGT: ${wbgtStr}°C). Take mandatory 15-minute shaded breaks every hour and stay hydrated.`;
        }
      } else {
        if (language === 'hi') {
          answerText = `वर्तमान में ${locationStr} में बाहर काम करना अनुकूल है। तापमान ${tempStr}°C (महसूस ${feelsLikeStr}°C) और ताप जोखिम ${heatRisk} है। नियमित पानी पीते रहें।`;
        } else if (language === 'mr') {
          answerText = `सध्या ${locationStr} मध्ये बाहेर काम करणे सुरक्षित आहे. तापमान ${tempStr}°C (जाणवणारा ${feelsLikeStr}°C) आणि उष्मा धोका ${heatRisk} आहे. नियमित पाणी प्या.`;
        } else {
          answerText = `Outdoor work is manageable in ${locationStr} currently. Temperature is ${tempStr}°C (feels like ${feelsLikeStr}°C) and Heat Risk is ${heatRisk}. Maintain regular hydration.`;
        }
      }
    }
    // 5. TRAVEL
    else if (msgLower.includes('travel') || msgLower.includes('trip') || msgLower.includes('drive') || msgLower.includes('going') || msgLower.includes('journey') || msgLower.includes('सफर') || msgLower.includes('यात्रा') || msgLower.includes('प्रवास')) {
      if (isExtremeHeat) {
        if (language === 'hi') {
          answerText = `${locationStr} में यात्रा सलाह: उच्च ताप जोखिम (${heatRisk}, WBGT ${wbgtStr}°C, तापमान ${tempStr}°C) के कारण दोपहर 12 बजे से 4 बजे के बीच यात्रा करने से बचें। अपने साथ पर्याप्त जल और आपातकालीन दवाएं रखें।`;
        } else if (language === 'mr') {
          answerText = `${locationStr} मध्ये प्रवास सल्ला: जास्त उष्णतेमुळे (${heatRisk}, WBGT ${wbgtStr}°C) दुपारच्या वेळी प्रवास टाळा. सोबत भरपूर पाणी ठेवा.`;
        } else {
          answerText = `Travel advice for ${locationStr}: Severe heat stress risk (${heatRisk}, Estimated WBGT ${wbgtStr}°C, Temperature ${tempStr}°C). Avoid non-essential outdoor travel during peak hours (12 PM - 4 PM) and keep vehicle cooling & hydration ready.`;
        }
      } else {
        if (language === 'hi') {
          answerText = `${locationStr} के लिए यात्रा सलाह: मौसम ${cond}, तापमान ${tempStr}°C, और AQI ${aqiStr} है। स्थितियां यात्रा के लिए अनुकूल हैं।`;
        } else if (language === 'mr') {
          answerText = `${locationStr} साठी प्रवास सल्ला: हवामान ${cond}, तापमान ${tempStr}°C, आणि AQI ${aqiStr} आहे. हवामान प्रवासासाठी अनुकूल आहे.`;
        } else {
          answerText = `Travel advisory for ${locationStr}: Current conditions are favorable (${cond}, Temperature ${tempStr}°C, AQI ${aqiStr}, Heat Risk ${heatRisk}). Enjoy your journey and stay hydrated.`;
        }
      }
    }
    // 6. PRECAUTIONS
    else if (msgLower.includes('precaution') || msgLower.includes('safety') || msgLower.includes('protect') || msgLower.includes('tip') || msgLower.includes('सावधानी') || msgLower.includes('काळजी') || msgLower.includes('बचाव')) {
      if (language === 'hi') {
        answerText = `${locationStr} के लिए आवश्यक ताप-स्वास्थ्य सावधानियां:\n1. प्रतिदिन 3-4 लीटर पानी या ORS घोल का सेवन करें।\n2. ${heatRisk} जोखिम के दौरान दोपहर 12 से 4 बजे के बीच सीधी धूप से बचें।\n3. हल्के रंग के ढीले सूती कपड़े पहनें।\n4. सिर को ढंकें और धूप का चश्मा पहनें।`;
      } else if (language === 'mr') {
        answerText = `${locationStr} साठी आवश्यक खबरदारी:\n1. दररोज ३-४ लिटर पाणी किंवा ORS प्या.\n2. दुपारच्या वेळी जास्त उन्हात जाणे टाळा.\n3. हलके सूती कपडे वापरा.\n4. डोक्यावर टोपी किंवा रुमाल वापरा.`;
      } else {
        answerText = `Recommended health precautions for ${locationStr}:\n1. Drink 3-4 liters of water or ORS solution daily.\n2. Avoid direct sun exposure between 12 PM and 4 PM during ${heatRisk} conditions.\n3. Wear lightweight, loose, light-colored cotton clothing.\n4. Wear sunglasses and a hat or umbrella outdoor.\n5. Ensure infants, elderly, and pets stay in well-ventilated cool places.`;
      }
    }
    // 7. HEAT RISK / WBGT
    else if (msgLower.includes('heat risk') || msgLower.includes('wbgt') || msgLower.includes('heat') || msgLower.includes('stress') || msgLower.includes('utci') || msgLower.includes('गर्मी') || msgLower.includes('उष्मा')) {
      if (language === 'hi') {
        answerText = `${locationStr} में ताप जोखिम विवरण:\n• ताप जोखिम स्तर: ${heatRisk}\n• अनुमानित WBGT सूचकांक: ${wbgtStr}°C\n• महसूस तापमान: ${feelsLikeStr}°C\n• वायु तापमान: ${tempStr}°C\n\n30°C से अधिक WBGT उष्मा ताण दर्शाता है। दोपहर के समय नियमित छांव और पानी लें।`;
      } else if (language === 'mr') {
        answerText = `${locationStr} मध्ये उष्मा धोका माहिती:\n• उष्मा धोका पातळी: ${heatRisk}\n• अंदाजित WBGT: ${wbgtStr}°C\n• जाणवणारा तापमान: ${feelsLikeStr}°C\n• हवामान तापमान: ${tempStr}°C\n\nदुपारच्या वेळी जास्त काळजी घ्या.`;
      } else {
        answerText = `Heat Risk Status for ${locationStr}:\n• Heat Risk Level: ${heatRisk}\n• Estimated WBGT Index: ${wbgtStr}°C\n• Apparent Temperature (Feels Like): ${feelsLikeStr}°C\n• Air Temperature: ${tempStr}°C\n\nNote: WBGT index above 30°C indicates high thermal stress requiring scheduled shaded breaks.`;
      }
    }
    // 8. AQI / AIR QUALITY
    else if (msgLower.includes('aqi') || msgLower.includes('air quality') || msgLower.includes('air') || msgLower.includes('pollution') || msgLower.includes('pm2.5') || msgLower.includes('pm10') || msgLower.includes('प्रदूषण') || msgLower.includes('हवेची गुणवत्ता') || msgLower.includes('वायु गुणवत्ता')) {
      const isUnhealthyAQI = !isNaN(numericAqi) && numericAqi > 100;
      if (language === 'hi') {
        answerText = `${locationStr} में वायु गुणवत्ता सूचकांक (AQI) ${aqiStr} (PM2.5: ${pm25Str}, PM10: ${pm10Str}) है। ${isUnhealthyAQI ? 'वायु गुणवत्ता खराब है, बाहर मास्क पहनें।' : 'वायु गुणवत्ता संतोषजनक है।'}`;
      } else if (language === 'mr') {
        answerText = `${locationStr} मध्ये हवेची गुणवत्ता (AQI) ${aqiStr} (PM2.5: ${pm25Str}, PM10: ${pm10Str}) आहे. ${isUnhealthyAQI ? 'हवेची गुणवत्ता खराब आहे, मास्क वापरा.' : 'हवेची गुणवत्ता चांगली आहे.'}`;
      } else {
        answerText = `Air Quality Index (AQI) in ${locationStr} is ${aqiStr} (PM2.5: ${pm25Str}, PM10: ${pm10Str}). ${isUnhealthyAQI ? 'Air quality is poor; outdoor N95 mask usage is advised for vulnerable groups.' : 'Air quality is currently satisfactory for normal outdoor activity.'}`;
      }
    }
    // 9. DEFAULT OVERVIEW
    else {
      if (language === 'hi') {
        answerText = `${locationStr} के लिए संपूर्ण मौसम एवं ताप-स्वास्थ्य विवरण:\n• तापमान: ${tempStr}°C (महसूस ${feelsLikeStr}°C)\n• मौसम स्थिति: ${cond}\n• आर्द्रता: ${humStr}%\n• हवा की गति: ${windStr} km/h\n• वायु गुणवत्ता (AQI): ${aqiStr}\n• ताप जोखिम (WBGT): ${wbgtStr}°C (${heatRisk})\n\nआप वर्षा के पूर्वानुमान, बाहर काम करने की सुरक्षा, यात्रा या ताप-स्वास्थ्य के विषय में पूछ सकते हैं!`;
      } else if (language === 'mr') {
        answerText = `${locationStr} साठी संपूर्ण हवामान व उष्मा आरोग्य माहिती:\n• तापमान: ${tempStr}°C (जाणवणारा ${feelsLikeStr}°C)\n• हवामान: ${cond}\n• आद्रता: ${humStr}%\n• वारा: ${windStr} km/h\n• AQI: ${aqiStr}\n• WBGT: ${wbgtStr}°C (${heatRisk})\n\nतुम्ही पाऊस, बाहेर काम करणे किंवा प्रवासाबद्दल विशिष्ट प्रश्न विचारू शकता!`;
      } else {
        answerText = `Weather & Heat-Health Summary for ${locationStr}:\n• Air Temperature: ${tempStr}°C (Feels like ${feelsLikeStr}°C)\n• Condition: ${cond}\n• Relative Humidity: ${humStr}%\n• Wind Speed: ${windStr} km/h\n• Air Quality Index (AQI): ${aqiStr}\n• Thermal Stress (WBGT): ${wbgtStr}°C (${heatRisk} Heat Risk)\n\nFeel free to ask specific questions about rain forecast, outdoor labor safety, travel advice, AQI, or heat health!`;
      }
    }

    return {
      answer: answerText,
      evidence: evidence || {
        locationName: locationStr,
        temperature: `${tempStr}°C`,
        feelsLike: `${feelsLikeStr}°C`,
        humidity: `${humStr}%`,
        windSpeed: `${windStr} km/h`,
        aqi: `${aqiStr}`,
        wbgt: wbgtStr !== 'N/A' ? `${wbgtStr}°C` : 'N/A',
        uvIndex: 'N/A',
        heatRisk: heatRisk
      },
      language: language,
      timestamp: Date.now(),
    };
  }
}

export const mausamMitraAIService = new MausamMitraAIService();
export default mausamMitraAIService;
