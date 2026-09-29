import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, X, Sparkles, ArrowRight, CornerDownLeft } from 'lucide-react';
import { voiceAssistantInstance } from '../utils/voiceAssistant';
import { translations } from '../utils/translations';
import { CITIES_DATA } from '../data/mockData';

export default function VoiceAssistantModal({
  isOpen,
  onClose,
  activeLang,
  activeCity,
  setActiveCity,
  setActiveProfile,
  setActiveTab
}) {
  const t = translations[activeLang] || translations.en;
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const samplePrompts = {
    en: [
      "Switch to Farmer profile",
      "Show Nagpur heatwave early warning",
      "What is the WBGT heat index today?",
      "Travel weather packing list",
      "Open Municipal Heat Action Center"
    ],
    hi: [
      "किसान प्रोफाइल खोलें",
      "नागपुर हीट इंडेक्स बताओ",
      "स्प्रे विंडो क्या है?",
      "यात्री पैकिंग लिस्ट दिखाओ",
      "नगर निगम सेंटर"
    ],
    mr: [
      "शेतकरी प्रोफाईल निवडा",
      "नागपूर उष्मा निर्देशांक",
      "अचूक फवारणी वेळ काय आहे?",
      "प्रवासी हवामान"
    ]
  };

  useEffect(() => {
    if (isOpen) {
      handleStartListening();
    } else {
      voiceAssistantInstance.stopListening();
      setIsListening(false);
    }
  }, [isOpen]);

  const handleStartListening = () => {
    setErrorMsg('');
    setTranscript('');
    setAiResponse('');
    setIsListening(true);

    voiceAssistantInstance.startListening({
      lang: activeLang,
      onResult: (text) => {
        setTranscript(text);
        setIsListening(false);
        processCommand(text);
      },
      onError: (err) => {
        setIsListening(false);
        setErrorMsg(`Voice Error: ${err}`);
      },
      onEnd: () => {
        setIsListening(false);
      }
    });
  };

  const processCommand = async (text) => {
    const parsed = voiceAssistantInstance.parseCommand(text);
    let reply = "";

    if (parsed.type === 'CITY') {
      setActiveCity?.(parsed.value);
      reply = activeLang === 'hi' 
        ? `शहर बदल दिया गया है: ${parsed.value}।`
        : activeLang === 'mr'
        ? `शहर बदलले आहे: ${parsed.value}.`
        : `Switched location to ${parsed.value}.`;
    } else if (parsed.type === 'PROFILE') {
      setActiveProfile?.(parsed.value);
      setActiveTab?.('dashboard');
      reply = activeLang === 'hi'
        ? `${parsed.value} प्रोफाइल सक्रिय कर दिया गया है।`
        : activeLang === 'mr'
        ? `${parsed.value} प्रोफाईल निवडले गेले आहे.`
        : `Switched to ${parsed.value} profile dashboard.`;
    } else if (parsed.type === 'TAB') {
      setActiveTab?.(parsed.value);
      reply = activeLang === 'hi'
        ? `${parsed.value} टैब खोल दिया गया है।`
        : activeLang === 'mr'
        ? `${parsed.value} टॅब उघडले आहे.`
        : `Navigated to ${parsed.value} tab.`;
    } else {
      try {
        const res = await mausamMitraAIService.queryMausamMitra({
          question: text,
          language: activeLang
        });
        reply = res.answer;
      } catch (e) {
        reply = "Unable to fetch real-time weather information right now.";
      }
    }

    setAiResponse(reply);
    voiceAssistantInstance.speak(reply, activeLang);
  };


  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl p-6 overflow-hidden">
        
        {/* Glow ambient background */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-orange-600/20 rounded-full blur-3xl"></div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-800/80 hover:bg-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Title */}
        <div className="flex items-center gap-2 mb-6">
          <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white font-['Outfit']">
              MAUSAM+ Voice AI Assistant
            </h3>
            <p className="text-xs text-slate-400">
              Multilingual Voice Command Engine (EN / हिंदी / मराठी)
            </p>
          </div>
        </div>

        {/* Mic Visualizer Container */}
        <div className="flex flex-col items-center justify-center my-6">
          <button
            onClick={isListening ? () => voiceAssistantInstance.stopListening() : handleStartListening}
            className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all ${
              isListening
                ? 'bg-gradient-to-br from-red-500 to-orange-600 shadow-2xl shadow-red-500/50 scale-110'
                : 'bg-gradient-to-br from-amber-500 to-orange-600 hover:scale-105 shadow-xl shadow-orange-500/30'
            }`}
          >
            {isListening && (
              <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-50"></span>
            )}
            <Mic className="w-10 h-10 text-slate-950 z-10" />
          </button>

          <p className="mt-4 text-xs font-semibold text-slate-300 animate-pulse text-center">
            {isListening ? t.voiceListening : t.voiceSpeakPrompt}
          </p>
        </div>

        {/* Transcript Box */}
        {transcript && (
          <div className="mb-4 p-3 bg-slate-950/80 border border-slate-800 rounded-2xl">
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-1">
              YOU SAID:
            </div>
            <p className="text-sm text-slate-200 font-medium">"{transcript}"</p>
          </div>
        )}

        {/* AI Spoken Response Box */}
        {aiResponse && (
          <div className="mb-4 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start gap-3">
            <Volume2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-bounce" />
            <div>
              <div className="text-[10px] text-amber-400 uppercase tracking-wider font-bold mb-0.5">
                MAUSAM+ AI RESPONSE:
              </div>
              <p className="text-xs text-amber-200 font-medium leading-relaxed">{aiResponse}</p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-950/60 border border-red-800 text-red-300 text-xs rounded-xl">
            {errorMsg}
          </div>
        )}

        {/* Sample Prompt Chips */}
        <div className="mt-4 pt-3 border-t border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold mb-2">
            Try Asking:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(samplePrompts[activeLang] || samplePrompts.en).map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setTranscript(prompt);
                  processCommand(prompt);
                }}
                className="text-[11px] bg-slate-800/80 hover:bg-amber-500/20 hover:text-amber-300 border border-slate-700/60 px-2.5 py-1 rounded-xl text-slate-300 transition-colors flex items-center gap-1"
              >
                <span>{prompt}</span>
                <CornerDownLeft className="w-3 h-3 text-slate-500" />
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
