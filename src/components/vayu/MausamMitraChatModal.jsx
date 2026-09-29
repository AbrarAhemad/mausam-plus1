import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  Send, 
  Volume2, 
  Database, 
  X, 
  MapPin, 
  Languages,
  Bot,
  User,
  AlertCircle,
  RefreshCw,
  Bug
} from 'lucide-react';
import { mausamMitraAIService } from '../../services/mausamMitraAIService';
import { voiceAssistantInstance } from '../../utils/voiceAssistant';
import { locationService } from '../../services/locationService';
import { translations } from '../../utils/translations';
import Logo from '../Logo';
import AiAssistantLogo from '../AiAssistantLogo';

export default function MausamMitraChatModal({ 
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
  const [showDebug, setShowDebug] = useState(false);

  // ... (keep state)


  // Maintain active location context across conversation turns (e.g. Nanded)
  const [conversationLocationContext, setConversationLocationContext] = useState(null);
  const [lastEffectiveLocation, setLastEffectiveLocation] = useState(currentLocation);

  // Conversation trajectory history
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'mitra',
      text: activeLang === 'hi'
        ? `नमस्ते! मैं मौसम मित्र आपका व्यक्तिगत मौसम और ताप-स्वास्थ्य सहायक हूँ। मुझसे मौसम, लू के जोखिम, या खेती के बारे में कुछ भी पूछें।`
        : activeLang === 'mr'
        ? `नमस्कार! मी हवामान मित्र तुमचा हवामान आणि उष्मा-आरोग्य सहाय्यक आहे. मला हवामान किंवा शेतीबद्दल काहीही विचारा.`
        : `Hello! I am MAUSAM MITRA, your weather and heat-health assistant. Ask me anything about forecasts, heat risks, or agricultural advice for any location!`,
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

    // 1. Resolve effective location priority: Query > Conversation Context > Selected > GPS
    const resolvedLoc = await locationService.resolveLocationFromQuery(query, conversationLocationContext);
    
    // Update conversation location context if resolved
    if (resolvedLoc) {
      setConversationLocationContext(resolvedLoc);
      setLastEffectiveLocation(resolvedLoc);
    } else {
      setLastEffectiveLocation(currentLocation);
    }

    const effectiveLoc = resolvedLoc || currentLocation || {
      city: 'Sangli',
      state: 'Maharashtra',
      latitude: 16.85,
      longitude: 74.58
    };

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
      const res = await mausamMitraAIService.queryMausamMitra({
        question: query,
        location: effectiveLoc,
        language: activeLang,
        history: messages,
      });

      const aiMsg = {
        id: Date.now() + 1,
        sender: 'mitra',
        text: res.answer,
        effectiveLocation: res.effectiveLocation || effectiveLoc,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        evidence: res.evidence,
        sources: ['Open-Meteo Forecast API', 'Air Quality API', 'MAUSAM+ Heat Engine'],
      };

      setMessages(prev => [...prev, aiMsg]);

      // Navigation actions
      const lower = query.toLowerCase();
      if (lower.includes('gis') || lower.includes('map') || lower.includes('नक्शा')) onNavigateTab?.('gis');
      else if (lower.includes('heat') || lower.includes('stress') || lower.includes('गर्मी')) onNavigateTab?.('intelligence');
      else if (lower.includes('farmer') || lower.includes('kisan') || lower.includes('किसान')) onSwitchProfile?.('FARMER');
      else if (lower.includes('traveller') || lower.includes('yatri') || lower.includes('यात्री')) onSwitchProfile?.('TRAVELLER');

    } catch (e) {
      console.error('Mausam Mitra query failed:', e);
      const errorMsg = {
        id: Date.now() + 2,
        sender: 'mitra',
        isError: true,
        failedQuery: query,
        text: 'AI service is temporarily unavailable.',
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
      setVoiceError('Voice input is not supported in this browser. Please use text input.');
      return;
    }

    if (isListening) {
      voiceAssistantInstance.stopListening();
      setIsListening(false);
      return;
    }

    setIsListening(true);
    voiceAssistantInstance.startListening({
      lang: activeLang,
      onResult: (transcriptText) => {
        setInputQuery(transcriptText);
      },
      onError: (friendlyMsg) => {
        setIsListening(false);
        setVoiceError(friendlyMsg);
      },
      onEnd: () => setIsListening(false),
    });
  };

  const handleResetToGps = () => {
    setConversationLocationContext(null);
    const gpsLoc = locationService.getCurrentLocation();
    setLastEffectiveLocation(gpsLoc);
  };

  if (!isOpen) return null;

  const suggestedQuestions = {
    en: [
      "Weather in Nanded",
      "Will it rain in Nanded tomorrow?",
      "Temperature in Pune",
      "Is it safe to work outside in Nanded?"
    ],
    hi: [
      "नांदेड में मौसम कैसा है?",
      "क्या कल नांदेड में बारिश होगी?",
      "पुणे का तापमान बताओ"
    ],
    mr: [
      "नांदेडमध्ये हवामान कसे आहे?",
      "उद्या नांदेडमध्ये पाऊस पडेल का?",
      "पुण्याचे तापमान सांगा"
    ]
  };

  const effectiveDisplayLoc = conversationLocationContext || currentLocation;
  const isQueryLoc = effectiveDisplayLoc?.source === 'user_query';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl h-[85vh] sm:h-[80vh] bg-white border border-[#DCEAF3] rounded-3xl shadow-xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-white border-b border-[#E8F2F8] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-[#E8F6FF] rounded-xl border border-[#DCEAF3]">
              <AiAssistantLogo className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#172033] font-['Outfit']">MAUSAM MITRA AI</h3>
                <span className="bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  ASSISTANT
                </span>
              </div>
              <p className="text-xs text-[#667085]">Personalized Weather & Heat-Health Intelligence</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Active Effective Location Badge */}
            <div className="hidden sm:flex items-center gap-1.5 bg-[#F4F9FD] border border-[#DCEAF3] px-2.5 py-1 rounded-xl text-xs text-[#667085]">
              <MapPin className="w-3.5 h-3.5 text-[#2196D3]" />
              <span className="font-bold text-[#172033]">{effectiveDisplayLoc?.city || 'Selected Location'}</span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                isQueryLoc ? 'bg-[#FFC83D]/20 text-[#172033]' : 'bg-[#2E9B68]/15 text-[#2E9B68]'
              }`}>
                {isQueryLoc ? 'REQUESTED LOC' : 'DEVICE GPS'}
              </span>

              {isQueryLoc && (
                <button
                  onClick={handleResetToGps}
                  className="ml-1 text-[10px] text-[#2196D3] hover:underline font-semibold"
                  title="Return to Device GPS Location"
                >
                  Use GPS
                </button>
              )}
            </div>

            {/* Dev Debug Toggle */}
            <button
              onClick={() => setShowDebug(d => !d)}
              className={`p-1.5 rounded-xl border text-xs flex items-center gap-1 ${
                showDebug ? 'bg-[#2196D3] text-white font-bold border-[#2196D3]' : 'bg-white text-[#667085] border-[#DCEAF3] hover:bg-[#F4F9FD]'
              }`}
              title="Toggle Location Priority Debug Panel"
            >
              <Bug className="w-3.5 h-3.5" />
            </button>

            {/* Language Switcher */}
            <div className="flex items-center bg-[#F4F9FD] border border-[#DCEAF3] rounded-xl p-0.5 text-xs">
              <Languages className="w-3.5 h-3.5 text-[#667085] ml-1.5 mr-1" />
              {['en', 'hi', 'mr'].map(lang => (
                <button
                  key={lang}
                  onClick={() => setActiveLang(lang)}
                  className={`px-2 py-0.5 rounded-lg font-bold text-[10px] ${
                    activeLang === lang ? 'bg-[#2196D3] text-white' : 'text-[#667085] hover:text-[#172033]'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              onClick={onClose}
              className="p-2 text-[#667085] hover:text-[#172033] rounded-full bg-[#F4F9FD] hover:bg-[#E8F6FF] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Development Location Debug Panel */}
        {showDebug && (
          <div className="p-3 bg-[#F4F9FD] border-b border-[#DCEAF3] text-[11px] font-mono text-[#667085] space-y-1 animate-in slide-in-from-top">
            <div className="text-[10px] font-bold text-[#2196D3] uppercase tracking-wider">LOCATION PRIORITY RESOLUTION DEBUG:</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
              <div>Device GPS: <strong className="text-[#172033]">{currentLocation?.city || 'Sangli'}</strong></div>
              <div>Selected UI: <strong className="text-[#172033]">{currentLocation?.city || 'Sangli'}</strong></div>
              <div>Conversation Context: <strong className="text-[#2196D3]">{conversationLocationContext?.city || 'None'}</strong></div>
              <div>Effective Weather Loc: <strong className="text-[#2E9B68]">{lastEffectiveLocation?.city || currentLocation?.city}</strong></div>
            </div>
          </div>
        )}

        {/* Suggested Prompt Chips */}
        <div className="px-4 py-2 bg-[#F4F9FD] border-b border-[#E8F2F8] shrink-0 overflow-x-auto custom-scrollbar flex items-center gap-1.5 text-xs">
          <span className="text-[10px] text-[#667085] font-bold uppercase tracking-wider shrink-0">Try Asking:</span>
          {(suggestedQuestions[activeLang] || suggestedQuestions.en).map((sq, i) => (
            <button
              key={i}
              onClick={() => handleSend(sq)}
              className="bg-white hover:bg-[#E8F6FF] hover:text-[#2196D3] border border-[#DCEAF3] px-2.5 py-1 rounded-xl text-[11px] text-[#172033] whitespace-nowrap transition-colors shadow-sm"
            >
              {sq}
            </button>
          ))}
        </div>

        {/* Chat Messages Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 custom-scrollbar bg-[#F8FAFC]">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const showEv = activeEvidenceIndex === msg.id;
            const msgLoc = msg.effectiveLocation;

            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[88%] ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isUser ? 'bg-[#2196D3] text-white font-bold' : 'bg-[#E8F6FF] text-[#2196D3] border border-[#DCEAF3]'
                }`}>
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
                  isUser
                    ? 'bg-[#E8F6FF] border-[#2196D3]/30 text-[#172033] rounded-tr-none shadow-sm'
                    : 'bg-white border-[#DCEAF3] text-[#172033] rounded-tl-none shadow-sm'
                }`}>
                  <div className="flex items-center justify-between gap-4 text-[10px] text-[#667085] pb-1 border-b border-[#E8F2F8] font-semibold">
                    <span>{isUser ? 'You' : 'MAUSAM MITRA'}</span>
                    <div className="flex items-center gap-2">
                      <span>{msg.timestamp}</span>
                      {!isUser && (
                        <button
                          onClick={() => voiceAssistantInstance.speak(msg.text, activeLang)}
                          className="hover:text-[#2196D3]"
                          title="Read Aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-[#667085] hover:text-[#2196D3]" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Location Provenance Banner on AI Messages */}
                  {!isUser && msgLoc && (
                    <div className="px-2.5 py-1 bg-[#F4F9FD] rounded-lg border border-[#DCEAF3] text-[10px] text-[#2196D3] font-medium flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>Showing weather for <strong>{msgLoc.city}{msgLoc.state ? `, ${msgLoc.state}` : ''}</strong></span>
                      </span>
                      <span className="text-[9px] text-[#667085] uppercase font-bold">{msgLoc.source === 'user_query' ? 'User Query' : 'GPS'}</span>
                    </div>
                  )}

                  <p className="whitespace-pre-line font-medium text-sm text-[#172033]">{msg.text}</p>

                  {msg.isError && (
                    <button
                      onClick={() => handleSend(msg.failedQuery)}
                      className="mt-2 text-xs bg-[#2196D3] hover:bg-[#1A82B8] text-white font-semibold px-3 py-1 rounded-xl flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Retry Request</span>
                    </button>
                  )}

                  {/* Sources Tag */}
                  {msg.sources && (
                    <div className="pt-2 border-t border-[#E8F2F8] text-[10px] text-[#667085] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold">Sources:</span>
                        {msg.sources.map((src, sIdx) => (
                          <span key={sIdx} className="bg-[#F4F9FD] px-2 py-0.5 rounded border border-[#DCEAF3] text-[#172033]">
                            • {src}
                          </span>
                        ))}
                      </div>

                      {msg.evidence && (
                        <button
                          onClick={() => setActiveEvidenceIndex(showEv ? null : msg.id)}
                          className="text-[#2196D3] hover:underline font-bold flex items-center gap-1"
                        >
                          <Database className="w-3 h-3" />
                          <span>{showEv ? 'Hide Evidence' : 'View Evidence'}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Evidence Drawer */}
                  {showEv && msg.evidence && (
                    <div className="mt-3 p-3 bg-[#F4F9FD] rounded-xl border border-[#DCEAF3] text-[11px] space-y-1.5 text-[#172033] animate-in slide-in-from-top">
                      <div className="text-[10px] text-[#667085] font-bold uppercase tracking-wider mb-1">Source Meteorological Evidence:</div>
                      <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                        <div>Location: <strong>{msg.evidence.locationName}</strong></div>
                        <div>Temperature: <strong className="text-[#2196D3]">{msg.evidence.temperature}</strong></div>
                        <div>Feels Like: <strong>{msg.evidence.feelsLike}</strong></div>
                        <div>Humidity: <strong>{msg.evidence.humidity}</strong></div>
                        <div>Wind: <strong>{msg.evidence.windSpeed}</strong></div>
                        <div>AQI: <strong className="text-[#2E9B68]">{msg.evidence.aqi}</strong></div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex gap-3 max-w-[80%] mr-auto">
              <div className="w-8 h-8 rounded-xl bg-[#E8F6FF] border border-[#DCEAF3] text-[#2196D3] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="p-3.5 bg-white border border-[#DCEAF3] rounded-2xl text-xs text-[#667085] flex items-center gap-2 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#2196D3] animate-ping"></span>
                <span>MAUSAM MITRA is checking meteorological data...</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Voice Error & Listening Status Notice */}
        {isListening && (
          <div className="px-4 py-2 bg-[#E8F6FF] border-t border-[#2196D3]/30 text-[#2196D3] text-xs flex items-center justify-between shrink-0 font-semibold">
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2196D3] animate-ping"></span>
              <span>Listening... Speak your question into the microphone</span>
            </span>
            <button onClick={() => voiceAssistantInstance.stopListening()} className="text-xs bg-[#2196D3] hover:bg-[#1A82B8] text-white font-bold px-2 py-0.5 rounded-lg">
              Done
            </button>
          </div>
        )}

        {voiceError && !isListening && (
          <div className="px-4 py-2 bg-[#FFC83D]/10 border-t border-[#FFC83D]/30 text-[#172033] text-xs flex items-center justify-between shrink-0">
            <span className="flex items-center gap-1.5"><AlertCircle className="w-4 h-4 text-[#E9A23B]" /> {voiceError}</span>
            <button onClick={() => setVoiceError('')} className="text-[#2196D3] font-bold ml-2">Dismiss</button>
          </div>
        )}

        {/* Bottom Input Composer */}
        <div className="p-3 sm:p-4 bg-white border-t border-[#E8F2F8] shrink-0">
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
              placeholder={`Ask weather in Nanded, rain in Pune, heat risk... (Press Enter to send)`}
              rows={1}
              className="flex-1 bg-[#F4F9FD] border border-[#DCEAF3] focus:border-[#2196D3] rounded-2xl px-4 py-3 text-xs text-[#172033] placeholder-[#94A3B8] focus:outline-none resize-none shadow-sm custom-scrollbar"
            />

            {/* Voice Mic Button */}
            <button
              type="button"
              onClick={handleMicClick}
              className={`p-3 rounded-2xl border transition-all ${
                isListening
                  ? 'bg-[#2196D3] text-white border-[#2196D3] shadow-md'
                  : 'bg-white border-[#DCEAF3] text-[#667085] hover:text-[#2196D3] hover:bg-[#F4F9FD]'
              }`}
              title="Speak Question into Input"
            >
              <Mic className="w-4 h-4" />
            </button>

            {/* Send Button */}
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="p-3 bg-[#2196D3] hover:bg-[#1A82B8] disabled:opacity-40 text-white font-bold rounded-2xl shadow-sm transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}


