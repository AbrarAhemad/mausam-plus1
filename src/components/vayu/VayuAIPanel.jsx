import React, { useState } from 'react';
import { 
  Sparkles, 
  Mic, 
  Send, 
  Volume2, 
  Database, 
  Info, 
  CornerDownLeft, 
  ChevronDown, 
  ChevronUp, 
  MapPin, 
  Languages 
} from 'lucide-react';
import { vayuAIService } from '../../services/vayuAIService';
import { voiceAssistantInstance } from '../../utils/voiceAssistant';
import { locationService } from '../../services/locationService';
import { translations } from '../../utils/translations';

export default function VayuAIPanel({ activeLang, setActiveLang }) {
  const t = translations[activeLang] || translations.en;
  
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [showEvidence, setShowEvidence] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const currentLocation = locationService.getCurrentLocation();

  const suggestedQuestions = {
    en: [
      "What is tomorrow's forecast?",
      "Will it rain at 5 PM?",
      "Do I need an umbrella today?",
      "Is foliar crop spray recommended now?",
      "What is the thermal heat risk in my area?"
    ],
    hi: [
      "कल का मौसम कैसा रहेगा?",
      "क्या आज बारिश होगी?",
      "क्या आज छाता चाहिए?",
      "क्या स्प्रे करना सुरक्षित है?",
      "गर्मी का जोखिम स्तर क्या है?"
    ],
    mr: [
      "उद्याचे हवामान कसे असेल?",
      "आज पाऊस पडेल का?",
      "फवारणीची वेळ योग्य आहे का?",
      "उष्मा ताण धोका सांगा"
    ]
  };

  const handleAskVayu = async (queryText) => {
    const q = queryText || question;
    if (!q || !q.trim()) return;

    setLoading(true);
    setResponse(null);
    setShowEvidence(false);

    try {
      const res = await vayuAIService.queryVayu({
        question: q,
        location: currentLocation,
        language: activeLang,
      });

      setResponse(res);
      // Play audio response
      voiceAssistantInstance.speak(res.answer, activeLang);
    } catch (e) {
      console.error('VAYU AI query error:', e);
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
        handleAskVayu(text);
      },
      onError: () => setIsListening(false),
      onEnd: () => setIsListening(false),
    });
  };

  return (
    <div className="glass-card rounded-3xl p-6 border border-slate-800/80 shadow-2xl space-y-4">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-slate-950 shadow-lg">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-['Outfit']">VAYU AI Assistant</h3>
            <p className="text-xs text-slate-400">Context-Aware Natural Language Weather & RAG Engine</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Location Badge */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-xl text-xs text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-bold">{currentLocation?.city}</span>
          </div>

          {/* Language Toggle */}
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
        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-2">Suggested Questions:</div>
        <div className="flex flex-wrap gap-1.5">
          {(suggestedQuestions[activeLang] || suggestedQuestions.en).map((sq, i) => (
            <button
              key={i}
              onClick={() => {
                setQuestion(sq);
                handleAskVayu(sq);
              }}
              className="text-[11px] bg-slate-900/80 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-800 px-2.5 py-1 rounded-xl text-slate-300 transition-colors flex items-center gap-1"
            >
              <span>{sq}</span>
              <CornerDownLeft className="w-3 h-3 text-slate-500" />
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={(e) => { e.preventDefault(); handleAskVayu(); }} className="relative flex items-center gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={`Ask Vayu in ${activeLang.toUpperCase()}...`}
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
          className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-2xl shadow-lg flex items-center gap-1.5 transition-all"
        >
          {loading ? <span className="animate-spin">⏳</span> : <Send className="w-4 h-4" />}
          <span>Ask Vayu</span>
        </button>
      </form>

      {/* AI Response Card */}
      {response && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-3 animate-in fade-in">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-amber-400 animate-bounce" />
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">VAYU ANSWER:</span>
            </div>
            <button
              onClick={() => voiceAssistantInstance.speak(response.answer, activeLang)}
              className="text-[10px] text-amber-400 hover:underline font-semibold"
            >
              Replay Audio 🔊
            </button>
          </div>

          <p className="text-xs text-slate-100 leading-relaxed font-medium">{response.answer}</p>

          {/* Traceable Weather Evidence Toggle */}
          <div className="pt-2 border-t border-amber-500/20">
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
              <div className="mt-3 p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] space-y-1.5 text-slate-300 animate-in slide-in-from-top">
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Source Meteorological Data Context:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[10px]">
                  <div>Location: <strong className="text-white">{response.evidence.locationName}</strong></div>
                  <div>Temperature: <strong className="text-amber-400">{response.evidence.temperature}</strong></div>
                  <div>Feels Like: <strong className="text-amber-400">{response.evidence.feelsLike}</strong></div>
                  <div>Humidity: <strong className="text-blue-400">{response.evidence.humidity}</strong></div>
                  <div>Wind: <strong className="text-teal-400">{response.evidence.windSpeed}</strong></div>
                  <div>AQI: <strong className="text-emerald-400">{response.evidence.aqi}</strong></div>
                  <div>WBGT Index: <strong className="text-red-400">{response.evidence.wbgt}</strong></div>
                  <div>UV Index: <strong className="text-orange-400">{response.evidence.uvIndex}</strong></div>
                  <div className="col-span-2">Source: <strong className="text-slate-200">{response.evidence.source}</strong></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
