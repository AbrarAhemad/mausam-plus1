import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import LocationPermissionBar from './components/LocationPermissionBar';
import MausamMitraChatModal from './components/vayu/MausamMitraChatModal';
import FloatingAiChatbot from './components/vayu/FloatingAiChatbot';
import ProfileSelectorModal from './components/profiles/ProfileSelectorModal';
import DiagnosticsPanel from './components/diagnostics/DiagnosticsPanel';
import DefaultDashboard from './components/profiles/DefaultDashboard';
import TravellerDashboard from './components/profiles/TravellerDashboard';
import FarmerDashboard from './components/profiles/FarmerDashboard';
import CustomDashboard from './components/profiles/CustomDashboard';
import HeatHealthIntelligence from './components/intelligence/HeatHealthIntelligence';
import HyperlocalGISMap from './components/gis/HyperlocalGISMap';
import MunicipalActionCenter from './components/municipal/MunicipalActionCenter';
import AndroidAppBanner from './components/AndroidAppBanner';
import Logo from './components/Logo';
import { profileService } from './services/profileService';
import { weatherService } from './services/weatherService';
import { translations } from './utils/translations';
import { Smartphone, Sparkles, ShieldCheck } from 'lucide-react';

export default function App() {
  const [activeLang, setActiveLang] = useState('en');
  const [activeProfile, setActiveProfile] = useState(profileService.activeProfileId);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  const [isMitraChatOpen, setIsMitraChatOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);

  const [weatherCondition, setWeatherCondition] = useState('clear');

  useEffect(() => {
    const unsub = profileService.subscribe(({ activeProfileId }) => {
      setActiveProfile(activeProfileId);
    });
    const unsubWeather = weatherService.subscribe(({ weather }) => {
      if (weather?.condition) {
        setWeatherCondition(weather.condition.toLowerCase());
      }
    });
    return () => {
      unsub();
      unsubWeather();
    };
  }, []);

  const handleOpenGIS = () => {
    setActiveTab('gis');
  };

  // Weather-responsive light sky background gradient
  const getSkyBgClass = () => {
    if (weatherCondition.includes('rain') || weatherCondition.includes('drizzle')) {
      return 'from-[#E4EFF6] via-[#F2F8FC] to-white';
    }
    if (weatherCondition.includes('cloud') || weatherCondition.includes('overcast')) {
      return 'from-[#EBF5FA] via-[#F7FCFF] to-white';
    }
    if (weatherCondition.includes('storm') || weatherCondition.includes('thunder')) {
      return 'from-[#DFECF6] via-[#F0F6FB] to-white';
    }
    // Default Clear Morning Sky
    return 'from-[#EAF7FF] via-[#F7FCFF] to-white';
  };

  return (
    <div className={`min-h-screen bg-gradient-to-b ${getSkyBgClass()} text-[#172033] flex flex-col font-['Outfit',sans-serif] selection:bg-[#2196D3] selection:text-white overflow-x-hidden relative transition-colors duration-1000`}>
      
      {/* Soft atmospheric cloud overlay shape for natural sky feel */}
      <div className="absolute top-0 right-0 w-[500px] h-[300px] bg-gradient-to-br from-white/40 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-12 left-0 w-[400px] h-[300px] bg-gradient-to-tr from-[#E0F2FE]/50 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Top Location Bar (Permissions & Geocoding Search) */}
      <LocationPermissionBar activeLang={activeLang} />

      {/* Main App Header */}
      <Header
        activeLang={activeLang}
        setActiveLang={setActiveLang}
        activeProfile={activeProfile}
        setActiveProfile={(id) => profileService.setActiveProfile(id)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenVoiceModal={() => setIsMitraChatOpen(true)}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onOpenDiagnostics={() => setIsDiagnosticsOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
        
        {/* Prominent Android App Download Banner */}
        <AndroidAppBanner />

        {/* Render Tab Contents */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Profile Dashboards */}
            {activeProfile === 'DEFAULT' && (
              <DefaultDashboard
                activeLang={activeLang}
                onOpenGIS={handleOpenGIS}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeProfile === 'TRAVELLER' && (
              <TravellerDashboard
                activeLang={activeLang}
              />
            )}

            {activeProfile === 'FARMER' && (
              <FarmerDashboard
                activeLang={activeLang}
              />
            )}

            {activeProfile === 'CUSTOM' && (
              <CustomDashboard
                activeLang={activeLang}
                onOpenGIS={handleOpenGIS}
              />
            )}
          </div>
        )}

        {activeTab === 'intelligence' && (
          <HeatHealthIntelligence
            activeLang={activeLang}
            onOpenGIS={handleOpenGIS}
          />
        )}

        {activeTab === 'gis' && (
          <HyperlocalGISMap
            activeLang={activeLang}
          />
        )}

        {activeTab === 'municipal' && (
          <MunicipalActionCenter
            activeLang={activeLang}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="bg-white/80 border-t border-[#DCEAF3] py-8 px-4 mt-12 text-[#667085] text-xs backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Logo className="w-6 h-6" />
            <div>
              <div className="font-bold text-[#172033]">MAUSAM+ AI Platform</div>
              <div className="text-[11px] text-[#667085]">Personalized Weather & Heat-Health Intelligence</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5 text-[#2196D3]" /> Mobile & Desktop Responsive</span>
            <span className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#FFC83D]" /> MAUSAM MITRA AI (EN/HI/MR)</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-[#2E9B68]" /> Real Meteorological Data</span>
          </div>

          <div className="text-[11px] text-[#667085]">
            © 2026 MAUSAM+. All Rights Reserved.
          </div>
        </div>
      </footer>

      {/* Persistent Right-Side AI Assistant */}
      <FloatingAiChatbot
        activeLang={activeLang}
        setActiveLang={setActiveLang}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeProfile={activeProfile}
        setActiveProfile={(pId) => profileService.setActiveProfile(pId)}
      />

      {/* Modals */}
      <MausamMitraChatModal
        isOpen={isMitraChatOpen}
        onClose={() => setIsMitraChatOpen(false)}
        activeLang={activeLang}
        setActiveLang={setActiveLang}
        onNavigateTab={setActiveTab}
        onSwitchProfile={(pId) => profileService.setActiveProfile(pId)}
      />

      <ProfileSelectorModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        activeLang={activeLang}
        onSelectProfile={(pId) => setActiveProfile(pId)}
      />

      <DiagnosticsPanel
        isOpen={isDiagnosticsOpen}
        onClose={() => setIsDiagnosticsOpen(false)}
      />

    </div>
  );
}
