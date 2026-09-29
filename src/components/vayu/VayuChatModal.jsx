import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Mic, 
  Send, 
  Volume2, 
  Database, 
  X, 
  CornerDownLeft, 
  ChevronDown, 
  ChevronUp, 
  MapPin, 
  Languages,
  Bot,
  User,
  AlertCircle
} from 'lucide-react';
import { vayuAIService } from '../../services/vayuAIService';
import { voiceAssistantInstance } from '../../utils/voiceAssistant';
import { locationService } from '../../services/locationService';
import { profileService } from '../../services/profileService';
import { translations } from '../../utils/translations';

export default function VayuChatModal({ 
  isOpen, 
  onClose, 
  activeLang, 
  setActiveLang,
  onNavigateTab,
  onSwitchProfile
}) {
  const t = translations[activeLang] || translations.en;
  const currentLocation = locationService.getCurrentLocation();
  const chatEndRef = useRef(null);

  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [activeEvidenceIndex, setActiveEvidenceIndex] = useState(null);

  // Chat conversation history state
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'vayu',
      text: activeLang === 'hi'
        ? `नमस्ते! मैं वायु आपका मौसम और ताप-स्वास्थ्य सहायक हूँ। मुझसे मौसम, लू के जोखिम, या खेती के बारे में कुछ भी पूछें।`
        : activeLang === 'mr'
        ? `नमस्कार! मी वायु तुमचा हवामान आणि उष्मा-आरोग्य सहाय्यक आहे. मला हवामान किंवा शेतीबद्दल काहीही विचारा.`
        : `Hello! I am Vayu, your Weather & Heat-Health Assistant for ${currentLocation?.city || 'your area'}. Ask me anything about current forecasts, rain, heat risks, or agricultural advice.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sources: ['Open-Meteo Meteorological API', 'MAUSAM+ Heat Risk Engine'],
    }
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textToSend) => {
    const query = textToSend || inputQuery;
    if (!query || !query.trim() || loading) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setLoading(true);
    setVoiceError('');

    try {
      const res = await vayuAIService.queryVayu({
        question: query,
        location: currentLocation,
        language: activeLang,
      });

      const aiMsg = {
        id: Date.now() + 1,
        sender: 'vayu',
        text: res.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        evidence: res.evidence,
        sources: ['Open-Meteo Forecast API', 'Air Quality API', 'MAUSAM+ Heat Engine'],
      };

      setMessages(prev => [...prev, aiMsg]);

      // Check if user requested navigation action
      const lower = query.toLowerCase();
      if (lower.includes('gis') || lower.includes('map') || lower.includes('नक्शा')) onNavigateTab?.('gis');
      else if (lower.includes('heat') || lower.includes('stress') || lower.includes('गर्मी')) onNavigateTab?.('intelligence');
      else if (lower.includes('farmer') || lower.includes('kisan') || lower.includes('किसान')) onSwitchProfile?.('FARMER');
      else if (lower.includes('traveller') || lower.includes('yatri') || lower.includes('यात्री')) onSwitchProfile?.('TRAVELLER');

      // Speak response
      voiceAssistantInstance.speak(res.answer, activeLang);

    } catch (e) {
      console.error('Vayu query failed:', e);
      const errorMsg = {
        id: Date.now() + 2,
        sender: 'vayu',
        text: 'I could not retrieve live weather metrics at this moment. Please check your network connection.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleMicClick = () => {
    setVoiceError('');
    if (!voiceAssistantInstance.isSupported()) {
      setVoiceError('Voice recognition is not supported in this browser. You can type your question.');
      return;
    }

    setIsListening(true);
    voiceAssistantInstance.startListening({
      lang: activeLang,
      onResult: (transcriptText) => {
        setIsListening(false);
        setInputQuery(transcriptText);
        handleSend(transcriptText);
      },
      onError: (err) => {
        setIsListening(false);
        if (err === 'not-allowed') {
          setVoiceError('Microphone access was denied. You can still type your question.');
        } else {
          setVoiceError('Voice recognition error. Please try typing your question.');
        }
      },
      onEnd: () => setIsListening(false),
    });
  };

  if (!isOpen) return null;

  const suggestedQuestions = {
    en: [
      "What is the weather today?",
      "Will it rain at 5 PM?",
      "Do I need an umbrella?",
      "Is it safe to work outside?",
      "What is the heat risk level?"
    ],
    hi: [
      "आज का मौसम कैसा है?",
      "क्या आज बारिश होगी?",
      "क्या आज छाता चाहिए?",
      "गर्मी का जोखिम स्तर क्या है?"
    ],
    mr: [
      "आजचे हवामान कसे आहे?",
      "आज पाऊस पडेल का?",
      "उष्मा ताण धोका सांगा"
    ]
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl h-[85vh] sm:h-[80vh] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-slate-950 shadow-md">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white font-['Outfit']">Vayu</h3>
                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  AI ASSISTANT
                </span>
              </div>
              <p className="text-xs text-slate-400">Weather & Heat-Health Assistant</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Location Tag */}
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-xl text-xs text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-bold">{currentLocation?.city}</span>
              <span className="text-[9px] text-emerald-400 font-bold uppercase">
                {currentLocation?.source === 'gps' ? 'GPS' : 'MANUAL'}
              </span>
            </div>

            {/* Language Switcher */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5 text-xs">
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

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Suggested Prompt Chips */}
        <div className="px-4 py-2 bg-slate-950/60 border-b border-slate-800/80 shrink-0 overflow-x-auto custom-scrollbar flex items-center gap-1.5 text-xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider shrink-0">Try Asking:</span>
          {(suggestedQuestions[activeLang] || suggestedQuestions.en).map((sq, i) => (
            <button
              key={i}
              onClick={() => handleSend(sq)}
              className="bg-slate-900 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-800 px-2.5 py-1 rounded-xl text-[11px] text-slate-300 whitespace-nowrap transition-colors"
            >
              {sq}
            </button>
          ))}
        </div>

        {/* Chat Messages Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 custom-scrollbar bg-slate-950/30">
          {messages.map((msg, idx) => {
            const isUser = msg.sender === 'user';
            const showEv = activeEvidenceIndex === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[88%] ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isUser ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-amber-400 border border-slate-700'
                }`}>
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
                  isUser
                    ? 'bg-amber-500/20 border-amber-500/40 text-white rounded-tr-none'
                    : 'bg-slate-900 border-slate-800 text-slate-200 rounded-tl-none shadow-lg'
                }`}>
                  <div className="flex items-center justify-between gap-4 text-[10px] text-slate-400 pb-1 border-b border-slate-800/60 font-semibold">
                    <span>{isUser ? 'You' : 'Vayu Assistant'}</span>
                    <span>{msg.timestamp}</span>
                  </div>

                  <p className="whitespace-pre-line font-medium text-sm">{msg.text}</p>

                  {/* Sources Tag */}
                  {msg.sources && (
                    <div className="pt-2 border-t border-slate-800/60 text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-500">Sources:</span>
                        {msg.sources.map((src, sIdx) => (
                          <span key={sIdx} className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-300">
                            • {src}
                          </span>
                        ))}
                      </div>

                      {msg.evidence && (
                        <button
                          onClick={() => setActiveEvidenceIndex(showEv ? null : msg.id)}
                          className="text-amber-400 hover:underline font-bold flex items-center gap-1"
                        >
                          <Database className="w-3 h-3" />
                          <span>{showEv ? 'Hide Evidence' : 'View Evidence'}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Traceable Weather Evidence Panel */}
                  {showEv && msg.evidence && (
                    <div className="mt-3 p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] space-y-1.5 text-slate-300 animate-in slide-in-from-top">
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Source Meteorological Evidence:</div>
                      <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                        <div>Location: <strong className="text-white">{msg.evidence.locationName}</strong></div>
                        <div>Temperature: <strong className="text-amber-400">{msg.evidence.temperature}</strong></div>
                        <div>Feels Like: <strong className="text-amber-400">{msg.evidence.feelsLike}</strong></div>
                        <div>Humidity: <strong className="text-blue-400">{msg.evidence.humidity}</strong></div>
                        <div>Wind: <strong className="text-teal-400">{msg.evidence.windSpeed}</strong></div>
                        <div>AQI: <strong className="text-emerald-400">{msg.evidence.aqi}</strong></div>
                        <div>WBGT Index: <strong className="text-red-400">{msg.evidence.wbgt}</strong></div>
                        <div>UV Index: <strong className="text-orange-400">{msg.evidence.uvIndex}</strong></div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex gap-3 max-w-[80%] mr-auto">
              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-2xl text-xs text-slate-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                <span>Vayu is retrieving live meteorological metrics...</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Voice Error Banner */}
        {voiceError && (
          <div className="px-4 py-2 bg-amber-950/80 border-t border-amber-800 text-amber-300 text-xs flex items-center justify-between shrink-0">
            <span className="flex items-center gap-1.5"><AlertCircle className="w-4 h-4 text-amber-400" /> {voiceError}</span>
            <button onClick={() => setVoiceError('')} className="text-amber-400 font-bold ml-2">Dismiss</button>
          </div>
        )}

        {/* Bottom Input Composer */}
        <div className="p-3 sm:p-4 bg-slate-950 border-t border-slate-800 shrink-0">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <textarea
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={`Ask Vayu anything about weather, heat, travel, farming... (Press Enter to send)`}
              rows={1}
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none resize-none shadow-inner custom-scrollbar"
            />

            {/* Voice Mic Button */}
            <button
              type="button"
              onClick={handleMicClick}
              className={`p-3 rounded-2xl border transition-all ${
                isListening
                  ? 'bg-red-600 text-white border-red-500 animate-ping'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-500/40'
              }`}
              title="Speak Question"
            >
              <Mic className="w-4 h-4" />
            </button>

            {/* Send Button */}
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="p-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:opacity-40 text-slate-950 font-bold rounded-2xl shadow-lg transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
