import React, { useState } from 'react';
import { 
  Sparkles, 
  Mic, 
  Send, 
  Volume2, 
  Database, 
  CornerDownLeft, 
  ChevronDown, 
  ChevronUp, 
  MapPin, 
  Languages 
} from 'lucide-react';
import { mausamMitraAIService } from '../../services/mausamMitraAIService';
import { voiceAssistantInstance } from '../../utils/voiceAssistant';
import { locationService } from '../../services/locationService';
import { translations } from '../../utils/translations';
import Logo from '../Logo';

export default function MausamMitraAIPanel({ activeLang, setActiveLang }) {
  const t = translations[activeLang] || translations.en;
  
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [showEvidence, setShowEvidence] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const currentLocation = locationService.getCurrentLocation();
  const isGps = currentLocation?.source === 'GPS';

  const suggestedQuestions = {
    en: [
      "What is tomorrow's forecast?",
      "Will it rain at 5 PM?",
      "Do I need an umbrella today?",
      "Is foliar crop spray recommended now?",
      "What is the estimated WBGT?"
    ],
    hi: [
      "कल का मौसम कैसा रहेगा?",
      "क्या आज बारिश होगी?",
      "क्या आज छाता चाहिए?",
      "क्या स्प्रे करना सुरक्षित है?"
    ],
    mr: [
      "उद्याचे हवामान कसे असेल?",
      "आज पाऊस पडेल का?",
      "फवारणीची वेळ योग्य आहे का?"
    ]
  };

  const [errorState, setErrorState] = useState(null);

  const handleAsk = async (queryText) => {
    const q = queryText || question;
    if (!q || !q.trim() || loading) return;

    setLoading(true);
    setResponse(null);
    setErrorState(null);
    setShowEvidence(false);

    try {
      const res = await mausamMitraAIService.queryMausamMitra({
        question: q,
        location: currentLocation,
        language: activeLang,
      });

      setResponse(res);
      voiceAssistantInstance.speak(res.answer, activeLang);
    } catch (e) {
      console.error('Mausam Mitra query error:', e);
      setErrorState({ message: 'AI service is temporarily unavailable.', query: q });
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    setIsListening(true);
    voiceAssistantInstance.startListening({
      lang: activeLang,
      onResult: (text) => {
        setQuestion(text);
        setIsListening(false);
        handleAsk(text);
      },
      onError: () => setIsListening(false),
      onEnd: () => setIsListening(false),
    });
  };

  return (
    <div className="glass-card rounded-3xl p-5 border border-slate-800 shadow-xl space-y-3">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-3">
          <Logo className="w-8 h-8" />
          <div>
            <h3 className="text-base font-bold text-white font-['Outfit']">MAUSAM MITRA AI</h3>
            <p className="text-xs text-slate-400">Your personal weather and heat-health assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-xl text-xs text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-bold">{currentLocation?.city || 'Selected Location'}</span>
            <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
              isGps ? 'bg-emerald-500/20 text-emerald-300' : 'bg-blue-500/20 text-blue-300'
            }`}>
              {isGps ? 'GPS' : 'SEARCH'}
            </span>
          </div>

          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-xs">
            <Languages className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-1" />
            {['en', 'hi', 'mr'].map(lang => (
              <button
                key={lang}
                onClick={() => setActiveLang(lang)}
                className={`px-2 py-0.5 rounded-lg font-bold text-[10px] ${
                  activeLang === lang ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Suggested Prompts */}
      <div>
        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Suggested Questions:</div>
        <div className="flex flex-wrap gap-1.5">
          {(suggestedQuestions[activeLang] || suggestedQuestions.en).map((sq, i) => (
            <button
              key={i}
              onClick={() => {
                setQuestion(sq);
                handleAsk(sq);
              }}
              className="text-[11px] bg-slate-900 hover:bg-amber-500/15 hover:text-amber-300 border border-slate-800 px-2.5 py-1 rounded-xl text-slate-300 transition-colors flex items-center gap-1"
            >
              <span>{sq}</span>
              <CornerDownLeft className="w-3 h-3 text-slate-500" />
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={(e) => { e.preventDefault(); handleAsk(); }} className="relative flex items-center gap-2 pt-1">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={`Ask MAUSAM MITRA in ${activeLang.toUpperCase()}...`}
          className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-2xl px-4 py-2.5 text-xs text-white focus:outline-none shadow-inner"
        />

        <button
          type="button"
          onClick={handleVoiceInput}
          className={`p-2.5 rounded-2xl border transition-all ${
            isListening 
              ? 'bg-red-600 text-white border-red-500 animate-ping' 
              : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-amber-400'
          }`}
          title="Voice Mic Input"
        >
          <Mic className="w-4 h-4" />
        </button>

        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-2xl shadow-md flex items-center gap-1.5 transition-all"
        >
          {loading ? <span className="animate-spin">⏳</span> : <Send className="w-4 h-4" />}
          <span>Send</span>
        </button>
      </form>

      {/* Error Card */}
      {errorState && (
        <div className="p-4 bg-red-950/80 border border-red-800/80 rounded-2xl space-y-2 animate-in fade-in text-xs text-red-200">
          <div className="font-bold flex items-center gap-2 text-red-400">
            <span>⚠️ {errorState.message}</span>
          </div>
          <button
            onClick={() => handleAsk(errorState.query)}
            className="mt-2 text-xs bg-red-800 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-xl transition-colors"
          >
            Retry Request
          </button>
        </div>
      )}

      {/* Response Card */}
      {response && (
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2.5 animate-in fade-in">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">MAUSAM MITRA RESPONSE:</span>
            </div>
            <button
              onClick={() => voiceAssistantInstance.speak(response.answer, activeLang)}
              className="text-[10px] text-amber-400 hover:underline font-semibold"
            >
              Replay Audio 🔊
            </button>
          </div>

          <p className="text-xs text-slate-100 leading-relaxed font-medium">{response.answer}</p>

          <div className="pt-2 border-t border-slate-800">
            <button
              onClick={() => setShowEvidence(!showEvidence)}
              className="flex items-center justify-between w-full text-[11px] font-bold text-amber-400 hover:text-amber-300"
            >
              <span className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" /> View Weather Evidence & Measurements
              </span>
              {showEvidence ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showEvidence && (
              <div className="mt-2.5 p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] space-y-1 text-slate-300 animate-in slide-in-from-top">
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Source Meteorological Context:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[10px]">
                  <div>Location: <strong className="text-white">{response.evidence.locationName}</strong></div>
                  <div>Temperature: <strong className="text-amber-400">{response.evidence.temperature}</strong></div>
                  <div>Feels Like: <strong className="text-amber-400">{response.evidence.feelsLike}</strong></div>
                  <div>Humidity: <strong className="text-blue-400">{response.evidence.humidity}</strong></div>
                  <div>Wind: <strong className="text-teal-400">{response.evidence.windSpeed}</strong></div>
                  <div>AQI: <strong className="text-emerald-400">{response.evidence.aqi}</strong></div>
                  <div>Est. WBGT: <strong className="text-red-400">{response.evidence.wbgt}</strong></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
