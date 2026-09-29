import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

function generateBackendAIResponse({ message, language = 'en', location, weather, airQuality, heat }) {
  const msgLower = (message || '').trim().toLowerCase();
  
  // Check if live weather data is missing or invalid
  const hasWeatherData = weather && (typeof weather.temperature === 'number' || (weather.temperature && weather.temperature !== 'N/A'));
  
  if (!hasWeatherData && !location?.city) {
    if (language === 'hi') {
      return `आपकी वर्तमान स्थिति के लिए लाइव मौसम डेटा उपलब्ध नहीं है। कृपया नेटवर्क या लोकेशन की अनुमति जांचें।`;
    } else if (language === 'mr') {
      return `तुमच्या वर्तमान ठिकाणासाठी थेट हवामान डेटा उपलब्ध नाही. कृपया नेटवर्क किंवा लोकेशन सेटिंग तपासा.`;
    }
    return `Live meteorological data for your location is currently unavailable. Please check your network and location settings.`;
  }

  const city = location?.city || 'your area';
  const state = location?.state ? `, ${location.state}` : '';
  const locationStr = `${city}${state}`;
  const temp = weather?.temperature !== undefined ? `${weather.temperature}` : 'N/A';
  const feelsLike = weather?.apparentTemperature !== undefined ? `${weather.apparentTemperature}` : temp;
  const cond = weather?.condition || 'Clear Sky';
  const hum = weather?.humidity !== undefined ? `${weather.humidity}` : 'N/A';
  const wind = weather?.windSpeed !== undefined ? `${weather.windSpeed}` : 'N/A';
  const aqi = airQuality?.aqi !== undefined ? `${airQuality.aqi}` : 'N/A';
  const pm25 = airQuality?.pm25 !== undefined ? `${airQuality.pm25}` : 'N/A';
  const pm10 = airQuality?.pm10 !== undefined ? `${airQuality.pm10}` : 'N/A';
  const wbgt = heat?.wbgt !== undefined ? `${heat.wbgt}` : 'N/A';
  const heatRisk = heat?.riskLevel || 'MODERATE';
  
  const numericWbgt = typeof heat?.wbgt === 'number' ? heat.wbgt : parseFloat(wbgt);
  const numericAqi = typeof airQuality?.aqi === 'number' ? airQuality.aqi : parseFloat(aqi);

  const isExtremeHeat = (
    heatRisk.includes('ALERT') || 
    heatRisk.includes('DANGER') || 
    heatRisk.includes('EXTREME') || 
    heatRisk.includes('SEVERE') || 
    (!isNaN(numericWbgt) && numericWbgt >= 30)
  );

  // 1. GREETINGS: "hi", "hello", "namaste", etc.
  if (/^(hi|hello|hey|namaste|greetings|नमस्ते|नमस्कार|हलो|हेलो)(\s+|$)/i.test(msgLower) || msgLower === 'hi' || msgLower === 'hello' || msgLower === 'namaste') {
    if (language === 'hi') {
      return `नमस्ते! मैं मौसम मित्र हूँ, आपका मौसम और ताप-स्वास्थ्य सहायक। ${locationStr} में वर्तमान तापमान ${temp}°C (${cond}) है और ताप जोखिम स्तर ${heatRisk} है। आज मैं आपकी क्या सहायता कर सकता हूँ?`;
    } else if (language === 'mr') {
      return `नमस्कार! मी हवामान मित्र आहे, तुमचा हवामान आणि उष्मा-आरोग्य सहाय्यक. ${locationStr} मध्ये सध्याचे तापमान ${temp}°C (${cond}) आहे आणि उष्मा धोका ${heatRisk} आहे. मी तुम्हाला कशी मदत करू शकेन?`;
    }
    return `Hello! I am MAUSAM MITRA, your weather and heat-health assistant. Currently in ${locationStr}, the temperature is ${temp}°C (${cond}) with Heat Risk classified as ${heatRisk}. How can I assist you with weather, safety, travel, or outdoor activities today?`;
  }

  // 2. RAIN / UMBRELLA: "rain", "umbrella", "barish", "paus", etc.
  if (msgLower.includes('rain') || msgLower.includes('umbrella') || msgLower.includes('shower') || msgLower.includes('drizzle') || msgLower.includes('बारिश') || msgLower.includes('पाऊस') || msgLower.includes('छत्री') || msgLower.includes('छाता')) {
    const isRainyCond = cond.toLowerCase().includes('rain') || cond.toLowerCase().includes('drizzle') || cond.toLowerCase().includes('shower') || cond.toLowerCase().includes('thunder');
    const isHighHum = !isNaN(parseFloat(hum)) && parseFloat(hum) > 75;

    if (isRainyCond || isHighHum) {
      if (language === 'hi') {
        return `हाँ, आज ${locationStr} में वर्षा की संभावना है (मौसम: ${cond}, आर्द्रता: ${hum}%)। बाहर जाते समय छाता साथ रखना उचित रहेगा।`;
      } else if (language === 'mr') {
        return `होय, आज ${locationStr} मध्ये पावसाची शक्यता आहे (हवामान: ${cond}, आद्रता: ${hum}%)। सोबत छत्री ठेवा.`;
      }
      return `Yes, rain or high moisture is expected today in ${locationStr} (Condition: ${cond}, Humidity: ${hum}%). Carrying an umbrella is recommended.`;
    } else {
      if (language === 'hi') {
        return `आज ${locationStr} में बारिश की संभावना कम है। वर्तमान मौसम मुख्य रूप से ${cond} (आर्द्रता: ${hum}%) रहेगा। छाते की आवश्यकता नहीं है, लेकिन धूप से बचाव रखें।`;
      } else if (language === 'mr') {
        return `आज ${locationStr} मध्ये पावसाची शक्यता कमी आहे. सध्याचे हवामान ${cond} (आद्रता: ${hum}%) आहे. छत्रीची गरज नाही, परंतु उन्हापासून संरक्षण करा.`;
      }
      return `Rain probability is low in ${locationStr} today. Current weather is ${cond} with ${hum}% humidity. An umbrella is not strictly required, but carry sun protection for heat exposure.`;
    }
  }

  // 3. TEMPERATURE: "temperature", "temp", "hot", "cold", "now", "तापमान", "गर्मी", "उष्णता"
  if (msgLower.includes('temperature') || msgLower.includes('temp') || msgLower.includes('hot') || msgLower.includes('cold') || msgLower.includes('right now') || msgLower.includes('तापमान') || msgLower.includes('मौसम')) {
    if (language === 'hi') {
      return `${locationStr} में वर्तमान तापमान ${temp}°C (महसूस: ${feelsLike}°C) है। स्थिति: ${cond}, आर्द्रता: ${hum}%, हवा की गति: ${wind} km/h, और ताप जोखिम: ${heatRisk}।`;
    } else if (language === 'mr') {
      return `${locationStr} मध्ये सध्याचे तापमान ${temp}°C (जाणवणारा: ${feelsLike}°C) आहे. स्थिती: ${cond}, आद्रता: ${hum}%, वारा: ${wind} km/h, आणि उष्मा धोका: ${heatRisk}.`;
    }
    return `Current temperature in ${locationStr} is ${temp}°C (feels like ${feelsLike}°C) with ${cond} skies. Humidity is ${hum}%, Wind speed is ${wind} km/h, and Heat Risk is classified as ${heatRisk}.`;
  }

  // 4. WORK / OUTDOOR SAFETY: "work", "outside", "safe", "labor", "outdoor", "काम", "श्रम", "बाहर"
  if (msgLower.includes('work') || msgLower.includes('outside') || msgLower.includes('safe') || msgLower.includes('labor') || msgLower.includes('outdoor') || msgLower.includes('काम') || msgLower.includes('श्रम') || msgLower.includes('बाहर')) {
    if (isExtremeHeat) {
      if (language === 'hi') {
        return `अत्यधिक गर्मी के कारण ${locationStr} में दोपहर के समय बाहर भारी काम करना सुरक्षित नहीं है! वर्तमान तापमान ${temp}°C (महसूस ${feelsLike}°C) और WBGT ${wbgt}°C (${heatRisk}) है। हर घंटे 15 मिनट छांव में आराम करें और पर्याप्त पानी/ORS लें।`;
      } else if (language === 'mr') {
        return `जास्त उष्णतेमुळे ${locationStr} मध्ये दुपारच्या वेळी बाहेर काम करणे सुरक्षित नाही! सध्याचे तापमान ${temp}°C (जाणवणारा ${feelsLike}°C) आणि WBGT ${wbgt}°C (${heatRisk}) आहे. दर तासाला १५ मिनिटे सावलीत विश्रांती घ्या.`;
      }
      return `Outdoor physical labor is NOT RECOMMENDED currently in ${locationStr} due to ${heatRisk} conditions (Temperature: ${temp}°C, Feels Like: ${feelsLike}°C, Est. WBGT: ${wbgt}°C). Take mandatory 15-minute shaded breaks every hour and stay hydrated.`;
    } else {
      if (language === 'hi') {
        return `वर्तमान में ${locationStr} में बाहर काम करना अनुकूल है। तापमान ${temp}°C (महसूस ${feelsLike}°C) और ताप जोखिम ${heatRisk} है। नियमित पानी पीते रहें।`;
      } else if (language === 'mr') {
        return `सध्या ${locationStr} मध्ये बाहेर काम करणे सुरक्षित आहे. तापमान ${temp}°C (जाणवणारा ${feelsLike}°C) आणि उष्मा धोका ${heatRisk} आहे. नियमित पाणी प्या.`;
      }
      return `Outdoor work is manageable in ${locationStr} currently. Temperature is ${temp}°C (feels like ${feelsLike}°C) and Heat Risk is ${heatRisk}. Maintain regular hydration.`;
    }
  }

  // 5. TRAVEL: "travel", "trip", "drive", "going", "journey", "सफर", "यात्रा", "प्रवास"
  if (msgLower.includes('travel') || msgLower.includes('trip') || msgLower.includes('drive') || msgLower.includes('going') || msgLower.includes('journey') || msgLower.includes('सफर') || msgLower.includes('यात्रा') || msgLower.includes('प्रवास')) {
    if (isExtremeHeat) {
      if (language === 'hi') {
        return `${locationStr} में यात्रा सलाह: उच्च ताप जोखिम (${heatRisk}, WBGT ${wbgt}°C, तापमान ${temp}°C) के कारण दोपहर 12 बजे से 4 बजे के बीच यात्रा करने से बचें। अपने साथ पर्याप्त जल और आपातकालीन दवाएं रखें।`;
      } else if (language === 'mr') {
        return `${locationStr} मध्ये प्रवास सल्ला: जास्त उष्णतेमुळे (${heatRisk}, WBGT ${wbgt}°C) दुपारच्या वेळी प्रवास टाळा. सोबत भरपूर पाणी ठेवा.`;
      }
      return `Travel advice for ${locationStr}: Severe heat stress risk (${heatRisk}, Estimated WBGT ${wbgt}°C, Temperature ${temp}°C). Avoid non-essential outdoor travel during peak hours (12 PM - 4 PM) and keep vehicle cooling & hydration ready.`;
    } else {
      if (language === 'hi') {
        return `${locationStr} के लिए यात्रा सलाह: मौसम ${cond}, तापमान ${temp}°C, और AQI ${aqi} है। स्थितियां यात्रा के लिए अनुकूल हैं।`;
      } else if (language === 'mr') {
        return `${locationStr} साठी प्रवास सल्ला: हवामान ${cond}, तापमान ${temp}°C, आणि AQI ${aqi} आहे. हवामान प्रवासासाठी अनुकूल आहे.`;
      }
      return `Travel advisory for ${locationStr}: Current conditions are favorable (${cond}, Temperature ${temp}°C, AQI ${aqi}, Heat Risk ${heatRisk}). Enjoy your journey and stay hydrated.`;
    }
  }

  // 6. PRECAUTIONS / PROTECTION: "precaution", "precautions", "safety", "protect", "tips", "सावधानी", "काळजी", "बचाव"
  if (msgLower.includes('precaution') || msgLower.includes('safety') || msgLower.includes('protect') || msgLower.includes('tip') || msgLower.includes('सावधानी') || msgLower.includes('काळजी') || msgLower.includes('बचाव')) {
    if (language === 'hi') {
      return `${locationStr} के लिए आवश्यक ताप-स्वास्थ्य सावधानियां:\n1. प्रतिदिन 3-4 लीटर पानी या ORS घोल का सेवन करें।\n2. ${heatRisk} जोखिम के दौरान दोपहर 12 से 4 बजे के बीच सीधी धूप से बचें।\n3. हल्के रंग के ढीले सूती कपड़े पहनें।\n4. सिर को ढंकें और धूप का चश्मा पहनें।`;
    } else if (language === 'mr') {
      return `${locationStr} साठी आवश्यक खबरदारी:\n1. दररोज ३-४ लिटर पाणी किंवा ORS प्या.\n2. दुपारच्या वेळी जास्त उन्हात जाणे टाळा.\n3. हलके सूती कपडे वापरा.\n4. डोक्यावर टोपी किंवा रुमाल वापरा.`;
    }
    return `Recommended health precautions for ${locationStr}:\n1. Drink 3-4 liters of water or ORS solution daily.\n2. Avoid direct sun exposure between 12 PM and 4 PM during ${heatRisk} conditions.\n3. Wear lightweight, loose, light-colored cotton clothing.\n4. Wear sunglasses and a hat or umbrella outdoor.\n5. Ensure infants, elderly, and pets stay in well-ventilated cool places.`;
  }

  // 7. HEAT RISK / WBGT: "heat risk", "wbgt", "utci", "stress", "heatwave", "गर्मी का खतरा", "उष्मा धोका"
  if (msgLower.includes('heat risk') || msgLower.includes('wbgt') || msgLower.includes('heat') || msgLower.includes('stress') || msgLower.includes('utci') || msgLower.includes('गर्मी') || msgLower.includes('उष्मा')) {
    if (language === 'hi') {
      return `${locationStr} में ताप जोखिम विवरण:\n• ताप जोखिम स्तर: ${heatRisk}\n• अनुमानित WBGT सूचकांक: ${wbgt}°C\n• महसूस तापमान: ${feelsLike}°C\n• वायु तापमान: ${temp}°C\n\n30°C से अधिक WBGT उष्मा ताण दर्शाया जाता है। दोपहर के समय नियमित छांव और पानी लें।`;
    } else if (language === 'mr') {
      return `${locationStr} मध्ये उष्मा धोका माहिती:\n• उष्मा धोका पातळी: ${heatRisk}\n• अंदाजित WBGT: ${wbgt}°C\n• जाणवणारा तापमान: ${feelsLike}°C\n• हवामान तापमान: ${temp}°C\n\nदुपारच्या वेळी जास्त काळजी घ्या.`;
    }
    return `Heat Risk Status for ${locationStr}:\n• Heat Risk Level: ${heatRisk}\n• Estimated WBGT Index: ${wbgt}°C\n• Apparent Temperature (Feels Like): ${feelsLike}°C\n• Air Temperature: ${temp}°C\n\nNote: WBGT index above 30°C indicates high thermal stress requiring scheduled shaded breaks.`;
  }

  // 8. AQI / AIR QUALITY: "aqi", "air quality", "air", "pollution", "pm2.5", "pm10", "प्रदूषण", "हवेची गुणवत्ता", "वायु गुणवत्ता"
  if (msgLower.includes('aqi') || msgLower.includes('air quality') || msgLower.includes('air') || msgLower.includes('pollution') || msgLower.includes('pm2.5') || msgLower.includes('pm10') || msgLower.includes('प्रदूषण') || msgLower.includes('हवेची गुणवत्ता') || msgLower.includes('वायु गुणवत्ता')) {
    const isUnhealthyAQI = !isNaN(numericAqi) && numericAqi > 100;
    if (language === 'hi') {
      return `${locationStr} में वायु गुणवत्ता सूचकांक (AQI) ${aqi} (PM2.5: ${pm25}, PM10: ${pm10}) है। ${isUnhealthyAQI ? 'वायु गुणवत्ता खराब है, बाहर मास्क पहनें।' : 'वायु गुणवत्ता संतोषजनक है।'}`;
    } else if (language === 'mr') {
      return `${locationStr} मध्ये हवेची गुणवत्ता (AQI) ${aqi} (PM2.5: ${pm25}, PM10: ${pm10}) आहे. ${isUnhealthyAQI ? 'हवेची गुणवत्ता खराब आहे, मास्क वापरा.' : 'हवेची गुणवत्ता चांगली आहे.'}`;
    }
    return `Air Quality Index (AQI) in ${locationStr} is ${aqi} (PM2.5: ${pm25}, PM10: ${pm10}). ${isUnhealthyAQI ? 'Air quality is poor; outdoor N95 mask usage is advised for vulnerable groups.' : 'Air quality is currently satisfactory for normal outdoor activity.'}`;
  }

  // 9. DEFAULT COMPREHENSIVE OVERVIEW
  if (language === 'hi') {
    return `${locationStr} के लिए संपूर्ण मौसम एवं ताप-स्वास्थ्य विवरण:\n• तापमान: ${temp}°C (महसूस ${feelsLike}°C)\n• मौसम स्थिति: ${cond}\n• आर्द्रता: ${hum}%\n• हवा की गति: ${wind} km/h\n• वायु गुणवत्ता (AQI): ${aqi}\n• ताप जोखिम (WBGT): ${wbgt}°C (${heatRisk})\n\nआप वर्षा के पूर्वानुमान, बाहर काम करने की सुरक्षा, यात्रा या ताप-स्वास्थ्य के विषय में पूछ सकते हैं!`;
  } else if (language === 'mr') {
    return `${locationStr} साठी संपूर्ण हवामान व उष्मा आरोग्य माहिती:\n• तापमान: ${temp}°C (जाणवणारा ${feelsLike}°C)\n• हवामान: ${cond}\n• आद्रता: ${hum}%\n• वारा: ${wind} km/h\n• AQI: ${aqi}\n• WBGT: ${wbgt}°C (${heatRisk})\n\nतुम्ही पाऊस, बाहेर काम करणे किंवा प्रवासाबद्दल विशिष्ट प्रश्न विचारू शकता!`;
  }
  return `Weather & Heat-Health Summary for ${locationStr}:\n• Air Temperature: ${temp}°C (Feels like ${feelsLike}°C)\n• Condition: ${cond}\n• Relative Humidity: ${hum}%\n• Wind Speed: ${wind} km/h\n• Air Quality Index (AQI): ${aqi}\n• Thermal Stress (WBGT): ${wbgt}°C (${heatRisk} Heat Risk)\n\nFeel free to ask specific questions about rain forecast, outdoor labor safety, travel advice, AQI, or heat health!`;
}

function apiChatPlugin() {
  return {
    name: 'api-chat-plugin',
    configureServer(server) {
      server.middlewares.use('/api/chat', (req, res, next) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk.toString(); });
          req.on('end', () => {
            try {
              const data = JSON.parse(body || '{}');
              console.log('[Server API /api/chat] Received request payload:', data);
              const { message, language = 'en', location, weather, airQuality, heat } = data;
              const responseText = generateBackendAIResponse({ message, language, location, weather, airQuality, heat });

              res.setHeader('Content-Type', 'application/json');
              res.statusCode = 200;
              res.end(JSON.stringify({
                response: responseText,
                evidence: {
                  locationName: location ? `${location.city || 'Selected Location'}${location.state ? ', ' + location.state : ''}` : 'Selected Location',
                  temperature: weather?.temperature ? `${weather.temperature}°C` : 'N/A',
                  feelsLike: weather?.apparentTemperature ? `${weather.apparentTemperature}°C` : 'N/A',
                  humidity: weather?.humidity ? `${weather.humidity}%` : 'N/A',
                  windSpeed: weather?.windSpeed ? `${weather.windSpeed} km/h` : 'N/A',
                  aqi: airQuality?.aqi ? `${airQuality.aqi}` : 'N/A',
                  wbgt: heat?.wbgt ? `${heat.wbgt}°C` : 'N/A',
                  utci: heat?.utci ? `${heat.utci}°C` : 'N/A',
                  heatRisk: heat?.riskLevel || 'NORMAL'
                },
                timestamp: Date.now()
              }));
            } catch (err) {
              console.error('[Server API /api/chat] Error:', err);
              res.setHeader('Content-Type', 'application/json');
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message || 'Internal Server Error' }));
            }
          });
        } else {
          next();
        }
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/chat', (req, res, next) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk.toString(); });
          req.on('end', () => {
            try {
              const data = JSON.parse(body || '{}');
              const { message, language = 'en', location, weather, airQuality, heat } = data;
              const responseText = generateBackendAIResponse({ message, language, location, weather, airQuality, heat });
              res.setHeader('Content-Type', 'application/json');
              res.statusCode = 200;
              res.end(JSON.stringify({
                response: responseText,
                evidence: {
                  locationName: location ? `${location.city || 'Selected Location'}${location.state ? ', ' + location.state : ''}` : 'Selected Location',
                  temperature: weather?.temperature ? `${weather.temperature}°C` : 'N/A',
                  feelsLike: weather?.apparentTemperature ? `${weather.apparentTemperature}°C` : 'N/A',
                  humidity: weather?.humidity ? `${weather.humidity}%` : 'N/A',
                  windSpeed: weather?.windSpeed ? `${weather.windSpeed} km/h` : 'N/A',
                  aqi: airQuality?.aqi ? `${airQuality.aqi}` : 'N/A',
                  wbgt: heat?.wbgt ? `${heat.wbgt}°C` : 'N/A',
                  utci: heat?.utci ? `${heat.utci}°C` : 'N/A',
                  heatRisk: heat?.riskLevel || 'NORMAL'
                },
                timestamp: Date.now()
              }));
            } catch (err) {
              res.setHeader('Content-Type', 'application/json');
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        } else {
          next();
        }
      });
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), apiChatPlugin()],
})
