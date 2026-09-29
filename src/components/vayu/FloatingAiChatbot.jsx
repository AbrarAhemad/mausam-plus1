import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Send, 
  Mic, 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles, 
  MapPin, 
  Languages,
  Volume2,
  RefreshCw,
  Compass,
  Zap,
  Building2,
  Users
} from 'lucide-react';
import { mausamMitraAIService } from '../../services/mausamMitraAIService';
import { locationService } from '../../services/locationService';
import { weatherService } from '../../services/weatherService';
import { voiceAssistantInstance } from '../../utils/voiceAssistant';
import AiAssistantLogo from '../AiAssistantLogo';

export default function FloatingAiChatbot({ 
  activeLang, 
  setActiveLang, 
  activeTab, 
  setActiveTab, 
  activeProfile, 
  setActiveProfile 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');

  const [currentLoc, setCurrentLoc] = useState(locationService.getCurrentLocation());
  const chatEndRef = useRef(null);

  useEffect(() => {
    const unsub = locationService.subscribe(({ location }) => {
      setCurrentLoc(location);
    });
    return () => unsub();
  }, []);

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'mitra',
      text: activeLang === 'hi'
        ? `नमस्ते! मैं आपका MAUSAM+ AI सहायक हूँ। मुझसे मौसम की जानकारी लें या ऐप में कहीं भी नेविगेट करने को कहें (जैसे "Show Pune weather", "Open Heat Health", "Switch to Farmer profile")।`
        : activeLang === 'mr'
        ? `नमस्कार! मी तुमचा MAUSAM+ AI सहाय्यक आहे. मला हवामान किंवा ॲप मधील नॅव्हिगेशनबद्दल काहीही विचारा.`
        : `Hello! I am your MAUSAM+ AI Navigation Assistant. Ask about weather for any city/PIN code or ask me to navigate (e.g. "Show Pune weather", "Open Heat Health", "Switch to Farmer profile").`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ]);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  const handleSend = async (queryText) => {
    const query = queryText || inputQuery;
    if (!query || !query.trim() || loading) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setLoading(true);
    setVoiceError('');

    try {
      const lower = query.toLowerCase();

      // Check for app navigation and state control intents
      let actionTakenNotice = '';

      // 1. Language switching commands
      if (lower.includes('marathi') || lower.includes('मराठी')) {
        setActiveLang('mr');
        actionTakenNotice = ' (Switched language to Marathi)';
      } else if (lower.includes('hindi') || lower.includes('हिंदी')) {
        setActiveLang('hi');
        actionTakenNotice = ' (Switched language to Hindi)';
      } else if (lower.includes('english')) {
        setActiveLang('en');
        actionTakenNotice = ' (Switched language to English)';
      }

      // 2. Profile switching commands
      if (lower.includes('traveller') || lower.includes('travel') || lower.includes('यात्री')) {
        setActiveProfile('TRAVELLER');
        actionTakenNotice += ' (Navigated to Traveller profile)';
      } else if (lower.includes('farmer') || lower.includes('kisan') || lower.includes('किसान') || lower.includes('शेती')) {
        setActiveProfile('FARMER');
        actionTakenNotice += ' (Navigated to Farmer profile)';
      } else if (lower.includes('default') || lower.includes('home profile')) {
        setActiveProfile('DEFAULT');
        actionTakenNotice += ' (Navigated to Default profile)';
      }

      // 3. Tab navigation commands
      if (lower.includes('heat health') || lower.includes('heat risk') || lower.includes('intelligence')) {
        setActiveTab('intelligence');
        actionTakenNotice += ' (Opened Heat Health Intelligence)';
      } else if (lower.includes('gis') || lower.includes('map') || lower.includes('नक्शा')) {
        setActiveTab('gis');
        actionTakenNotice += ' (Opened Ward GIS Map)';
      } else if (lower.includes('municipal') || lower.includes('action center')) {
        setActiveTab('municipal');
        actionTakenNotice += ' (Opened Municipal Action Center)';
      } else if (lower.includes('weather tab') || lower.includes('dashboard')) {
        setActiveTab('dashboard');
        actionTakenNotice += ' (Opened Main Weather Dashboard)';
      }

      // 4. Refresh GPS command
      if (lower.includes('refresh gps') || lower.includes('use my location') || lower.includes('gps location')) {
        locationService.requestLocationPermission().catch(() => {});
        actionTakenNotice += ' (Triggered GPS Location Refresh)';
      }

      // 5. Query resolution & weather query
      const resolvedLoc = await locationService.resolveLocationFromQuery(query, currentLoc);
      
      // If user requested weather for a specific city/PIN code (e.g., "Show Pune weather" or "Search Sangli")
      if (
        resolvedLoc && 
        (lower.includes('show') || lower.includes('search') || lower.includes('weather') || lower.includes('temp') || lower.includes('climate') || lower.includes('in ') || lower.includes('for '))
      ) {
        // Update main application location & weather state
        locationService.setManualLocation(resolvedLoc);
        if (resolvedLoc.latitude && resolvedLoc.longitude) {
          await weatherService.fetchWeatherData(resolvedLoc.latitude, resolvedLoc.longitude);
        }
        actionTakenNotice += ` (Updated app location to ${resolvedLoc.city || resolvedLoc.postOffice})`;
      }

      // Query AI Service
      const res = await mausamMitraAIService.queryMausamMitra({
        question: query,
        location: resolvedLoc || currentLoc,
        language: activeLang,
        history: messages
      });

      const aiMsg = {
        id: Date.now() + 1,
        sender: 'mitra',
        text: res.answer + actionTakenNotice,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        evidence: res.evidence
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error('Floating Chatbot error:', err);
      const errorMsg = {
        id: Date.now() + 2,
        sender: 'mitra',
        text: 'AI Service is temporarily offline. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleMicClick = () => {
    setVoiceError('');
    if (!voiceAssistantInstance.isSupported()) {
      setVoiceError('Voice input not supported in browser.');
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
      onResult: (text) => setInputQuery(text),
      onError: (msg) => {
        setIsListening(false);
        setVoiceError(msg);
      },
      onEnd: () => setIsListening(false)
    });
  };

  const quickActions = [
    { label: 'Show Pune weather', icon: MapPin },
    { label: 'Open Traveller', icon: Compass },
    { label: 'Open Heat Health', icon: Zap },
    { label: 'Open Map', icon: MapPin },
    { label: 'Switch to Farmer profile', icon: Users },
    { label: 'Switch language to Marathi', icon: Languages },
  ];

  return (
    <>
      {/* FLOATING TRIGGER BUTTON ON RIGHT SIDE */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-[#2196D3] to-[#1A82B8] hover:from-[#1A82B8] hover:to-[#172033] text-white p-3.5 sm:px-5 sm:py-3 rounded-full shadow-2xl flex items-center gap-2.5 transition-all transform hover:scale-105 group border-2 border-white/40"
          title="Open AI Assistant"
        >
          <div className="relative">
            <AiAssistantLogo className="w-6 h-6 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#FFC83D] rounded-full border-2 border-white"></span>
          </div>
          <span className="hidden sm:inline font-bold text-xs tracking-wide font-['Outfit']">
            MAUSAM MITRA AI
          </span>
        </button>
      )}

      {/* EXPANDED RIGHT SIDE ASSISTANT PANEL */}
      {isOpen && (
        <div className="fixed top-2 bottom-2 right-2 left-2 sm:left-auto sm:right-4 sm:top-4 sm:bottom-4 sm:w-[380px] md:w-[420px] z-50 bg-white border border-[#DCEAF3] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right-8 duration-300">
          
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-[#F4F9FD] to-[#E8F6FF] border-b border-[#DCEAF3] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-white rounded-xl border border-[#DCEAF3] shadow-sm">
                <AiAssistantLogo className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#172033] font-['Outfit']">MAUSAM MITRA AI</h3>
                  <span className="bg-[#2196D3] text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                    LIVE
                  </span>
                </div>
                <p className="text-[11px] text-[#667085]">Application & Weather Assistant</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Language Selector Pill */}
              <div className="flex items-center bg-white border border-[#DCEAF3] rounded-xl p-0.5 text-[10px]">
                {['en', 'hi', 'mr'].map(lang => (
                  <button
                    key={lang}
                    onClick={() => setActiveLang(lang)}
                    className={`px-1.5 py-0.5 rounded-md font-bold uppercase transition-all ${
                      activeLang === lang ? 'bg-[#2196D3] text-white' : 'text-[#667085] hover:text-[#172033]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-[#667085] hover:text-[#172033] hover:bg-white rounded-xl transition-colors"
                title="Minimize AI Assistant"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Action Chips Bar */}
          <div className="p-2.5 bg-[#F8FAFC] border-b border-[#E8F2F8] shrink-0 overflow-x-auto custom-scrollbar flex items-center gap-1.5 text-xs">
            <span className="text-[10px] text-[#667085] font-bold uppercase shrink-0">Actions:</span>
            {quickActions.map((act, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(act.label)}
                className="bg-white hover:bg-[#E8F6FF] text-[#172033] hover:text-[#2196D3] border border-[#DCEAF3] hover:border-[#2196D3]/40 px-2.5 py-1 rounded-xl text-[10px] font-semibold whitespace-nowrap transition-all shadow-sm flex items-center gap-1 shrink-0"
              >
                <span>{act.label}</span>
              </button>
            ))}
          </div>

          {/* Chat Messages Stream */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-3.5 custom-scrollbar bg-[#F8FAFC]">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 max-w-[90%] ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                >
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs ${
                    isUser ? 'bg-[#2196D3] text-white font-bold' : 'bg-[#E8F6FF] text-[#2196D3] border border-[#DCEAF3]'
                  }`}>
                    {isUser ? 'U' : <Bot className="w-4 h-4" />}
                  </div>

                  <div className={`p-3 rounded-2xl border text-xs leading-relaxed space-y-1.5 ${
                    isUser
                      ? 'bg-[#E8F6FF] border-[#2196D3]/30 text-[#172033] rounded-tr-none shadow-sm'
                      : 'bg-white border-[#DCEAF3] text-[#172033] rounded-tl-none shadow-sm'
                  }`}>
                    <div className="flex items-center justify-between gap-3 text-[10px] text-[#667085] pb-1 border-b border-[#E8F2F8]">
                      <span className="font-bold">{isUser ? 'You' : 'MAUSAM MITRA'}</span>
                      <div className="flex items-center gap-1.5">
                        <span>{msg.timestamp}</span>
                        {!isUser && (
                          <button
                            onClick={() => voiceAssistantInstance.speak(msg.text, activeLang)}
                            className="hover:text-[#2196D3]"
                            title="Read Aloud"
                          >
                            <Volume2 className="w-3 h-3 text-[#667085] hover:text-[#2196D3]" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="whitespace-pre-line font-medium text-xs text-[#172033]">{msg.text}</p>

                    {msg.evidence && (
                      <div className="mt-2 pt-1.5 border-t border-[#E8F2F8] text-[10px] text-[#667085] font-mono grid grid-cols-2 gap-1 bg-[#F4F9FD] p-2 rounded-xl">
                        <div>Loc: <strong className="text-[#172033]">{msg.evidence.locationName}</strong></div>
                        <div>Temp: <strong className="text-[#2196D3]">{msg.evidence.temperature}</strong></div>
                        <div>Humidity: <strong>{msg.evidence.humidity}</strong></div>
                        <div>Heat Risk: <strong className="text-[#E9A23B]">{msg.evidence.heatRisk}</strong></div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex gap-2.5 max-w-[85%] mr-auto">
                <div className="w-7 h-7 rounded-xl bg-[#E8F6FF] border border-[#DCEAF3] text-[#2196D3] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="p-3 bg-white border border-[#DCEAF3] rounded-2xl text-xs text-[#667085] flex items-center gap-2 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-[#2196D3] animate-ping"></span>
                  <span>Processing query & meteorological data...</span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Voice status notice */}
          {isListening && (
            <div className="px-3 py-1.5 bg-[#E8F6FF] border-t border-[#2196D3]/30 text-[#2196D3] text-[11px] flex items-center justify-between shrink-0 font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#2196D3] animate-ping"></span>
                <span>Listening... Speak into mic</span>
              </span>
              <button onClick={() => voiceAssistantInstance.stopListening()} className="text-[10px] bg-[#2196D3] text-white px-2 py-0.5 rounded">
                Stop
              </button>
            </div>
          )}

          {voiceError && !isListening && (
            <div className="px-3 py-1 bg-[#FFC83D]/10 border-t border-[#FFC83D]/30 text-[#172033] text-[10px] flex items-center justify-between shrink-0">
              <span>{voiceError}</span>
              <button onClick={() => setVoiceError('')} className="text-[#2196D3] font-bold">Dismiss</button>
            </div>
          )}

          {/* Input composer */}
          <div className="p-3 bg-white border-t border-[#E8F2F8] shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Ask Pune weather, Open Traveller..."
                className="flex-1 bg-[#F4F9FD] border border-[#DCEAF3] focus:border-[#2196D3] rounded-2xl px-3.5 py-2 text-xs text-[#172033] placeholder-[#94A3B8] focus:outline-none shadow-sm"
              />

              <button
                type="button"
                onClick={handleMicClick}
                className={`p-2 rounded-2xl border transition-all ${
                  isListening
                    ? 'bg-[#2196D3] text-white border-[#2196D3]'
                    : 'bg-white border-[#DCEAF3] text-[#667085] hover:text-[#2196D3]'
                }`}
                title="Voice Input"
              >
                <Mic className="w-4 h-4" />
              </button>

              <button
                type="submit"
                disabled={loading || !inputQuery.trim()}
                className="p-2 bg-[#2196D3] hover:bg-[#1A82B8] disabled:opacity-40 text-white font-bold rounded-2xl shadow-sm transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>
      )}
    </>
  );
}
