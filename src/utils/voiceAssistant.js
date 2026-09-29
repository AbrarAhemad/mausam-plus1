/**
 * AI Voice Assistant & Speech Recognition / Synthesis Utility
 * Supports English, Hindi (hi-IN), and Marathi (mr-IN).
 */

export class VoiceAssistant {
  constructor() {
    this.SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    this.synth = window.speechSynthesis || null;
    this.activeRecognition = null;
    this.isListening = false;
  }

  isSupported() {
    return !!this.SpeechRecognition;
  }

  startListening({ onResult, onError, onEnd, lang = 'en-US' }) {
    if (!this.SpeechRecognition) {
      if (onError) onError('Speech Recognition is not supported in this browser. Please use text input.');
      return;
    }

    try {
      // Abort any existing recognition instance to prevent conflict
      if (this.activeRecognition) {
        try { this.activeRecognition.abort(); } catch (e) {}
      }

      const recognition = new this.SpeechRecognition();
      this.activeRecognition = recognition;

      recognition.continuous = false;
      recognition.interimResults = true; // Show interim text live for better feedback
      
      if (lang === 'hi') recognition.lang = 'hi-IN';
      else if (lang === 'mr') recognition.lang = 'mr-IN';
      else recognition.lang = 'en-IN';

      let finalTranscript = '';

      recognition.onstart = () => {
        this.isListening = true;
        console.log('[VoiceAssistant] Speech recognition started');
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        const currentText = finalTranscript || interim;
        if (onResult && currentText) {
          onResult(currentText);
        }
      };

      recognition.onerror = (event) => {
        this.isListening = false;
        console.warn('[VoiceAssistant] Speech recognition error:', event.error);
        const friendlyMsg = this.getFriendlyErrorMessage(event.error);
        if (onError) onError(friendlyMsg, event.error);
      };

      recognition.onend = () => {
        this.isListening = false;
        this.activeRecognition = null;
        console.log('[VoiceAssistant] Speech recognition ended');
        if (onEnd) onEnd();
      };

      recognition.start();
    } catch (e) {
      this.isListening = false;
      this.activeRecognition = null;
      console.error('[VoiceAssistant] Exception starting speech recognition:', e);
      if (onError) onError(this.getFriendlyErrorMessage('network'), 'exception');
    }
  }

  stopListening() {
    if (this.activeRecognition) {
      try {
        this.activeRecognition.stop();
      } catch (e) {}
      this.activeRecognition = null;
      this.isListening = false;
    }
  }

  getFriendlyErrorMessage(errorCode) {
    switch (errorCode) {
      case 'network':
        return 'Speech service blocked by browser privacy shield (e.g. Brave Shields / Chrome privacy settings). Allow speech services or type your question.';
      case 'not-allowed':
      case 'permission-denied':
        return 'Microphone permission is blocked. Please allow microphone access in your browser address bar.';
      case 'no-speech':
        return 'No speech detected. Please speak closer to your microphone and try again.';
      case 'audio-capture':
        return 'No microphone detected on your system. Please connect a microphone.';
      case 'aborted':
        return 'Voice recognition stopped.';
      default:
        return `Voice recognition error (${errorCode}). You can type your question directly.`;
    }
  }


  speak(text, lang = 'en') {
    if (!this.synth) return;

    // Cancel ongoing speech
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    const voices = this.synth.getVoices();
    let selectedVoice = null;

    if (lang === 'hi') {
      utterance.lang = 'hi-IN';
      selectedVoice = voices.find(v => v.lang.includes('hi') || v.name.includes('Hindi'));
    } else if (lang === 'mr') {
      utterance.lang = 'mr-IN';
      selectedVoice = voices.find(v => v.lang.includes('mr') || v.lang.includes('hi'));
    } else {
      utterance.lang = 'en-IN';
      selectedVoice = voices.find(v => v.lang.includes('en-IN') || v.name.includes('India') || v.lang.includes('en'));
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    this.synth.speak(utterance);
  }

  // Smart command parsing
  parseCommand(text) {
    const lower = text.toLowerCase();

    // City switching
    if (lower.includes('nagpur') || lower.includes('नागपुर')) return { type: 'CITY', value: 'Nagpur' };
    if (lower.includes('delhi') || lower.includes('दिल्ली')) return { type: 'CITY', value: 'New Delhi' };
    if (lower.includes('mumbai') || lower.includes('मुंबई')) return { type: 'CITY', value: 'Mumbai' };
    if (lower.includes('pune') || lower.includes('पुणे')) return { type: 'CITY', value: 'Pune' };
    if (lower.includes('jaipur') || lower.includes('जयपुर')) return { type: 'CITY', value: 'Jaipur' };

    // Profile switching
    if (lower.includes('farmer') || lower.includes('kisan') || lower.includes('किसान') || lower.includes('शेतकरी') || lower.includes('crop') || lower.includes('spray')) {
      return { type: 'PROFILE', value: 'FARMER' };
    }
    if (lower.includes('traveller') || lower.includes('travel') || lower.includes('yatri') || lower.includes('यात्री') || lower.includes('प्रवासी') || lower.includes('packing') || lower.includes('route')) {
      return { type: 'PROFILE', value: 'TRAVELLER' };
    }
    if (lower.includes('custom') || lower.includes('कस्टम') || lower.includes('widget')) {
      return { type: 'PROFILE', value: 'CUSTOM' };
    }
    if (lower.includes('default') || lower.includes('normal') || lower.includes('डिफ़ॉल्ट')) {
      return { type: 'PROFILE', value: 'DEFAULT' };
    }

    // Navigation Tabs
    if (lower.includes('gis') || lower.includes('ward') || lower.includes('map') || lower.includes('वार्ड') || lower.includes('नक्शा')) {
      return { type: 'TAB', value: 'gis' };
    }
    if (lower.includes('heat') || lower.includes('stress') || lower.includes('wbgt') || lower.includes('utci') || lower.includes('garmi') || lower.includes('गर्मी') || lower.includes('उष्णता')) {
      return { type: 'TAB', value: 'intelligence' };
    }
    if (lower.includes('municipal') || lower.includes('city action') || lower.includes('nagar nigam') || lower.includes('नगर निगम') || lower.includes('महानगरपालिका')) {
      return { type: 'TAB', value: 'municipal' };
    }

    return { type: 'QUERY', value: text };
  }
}

export const voiceAssistantInstance = new VoiceAssistant();
