import React, { useState, useEffect } from 'react';
import { 
  UserCheck, 
  Compass, 
  Sprout, 
  Sliders, 
  Activity, 
  Map, 
  ShieldAlert,
  Flame,
  Languages,
  Mic,
  Settings,
  Smartphone
} from 'lucide-react';
import Logo from './Logo';
import AiAssistantLogo from './AiAssistantLogo';
import { profileService } from '../services/profileService';
import { translations } from '../utils/translations';

export default function Header({
  activeLang,
  setActiveLang,
  activeProfile,
  setActiveProfile,
  activeTab,
  setActiveTab,
  onOpenVoiceModal,
  onOpenProfileModal,
  onOpenDiagnostics
}) {
  const t = translations[activeLang] || translations.en;
  const [profileOrder, setProfileOrder] = useState(profileService.profileOrder);

  useEffect(() => {
    const unsub = profileService.subscribe(({ profileOrder: pOrder }) => {
      setProfileOrder(pOrder);
    });
    return () => unsub();
  }, []);

  const profileLabels = {
    DEFAULT: { label: t.profileDefault, icon: UserCheck },
    TRAVELLER: { label: t.profileTraveller, icon: Compass },
    FARMER: { label: t.profileFarmer, icon: Sprout },
    CUSTOM: { label: t.profileCustom, icon: Sliders },
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#DCEAF3] shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        
        {/* Upper Row: Brand Logo, Actions, Language */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="cursor-pointer flex items-center gap-3 group" onClick={() => setActiveTab('dashboard')}>
              <div className="p-1.5 bg-[#E8F6FF] rounded-xl border border-[#DCEAF3] group-hover:bg-[#DCEAF3] transition-colors">
                <Logo className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-[#172033] flex items-center gap-1 font-['Outfit'] leading-none">
                  MAUSAM<span className="text-[#2196D3]">+</span>
                </h1>
                <p className="text-[11px] text-[#667085] font-medium hidden sm:block mt-0.5">
                  {t.appSubtitle}
                </p>
              </div>
            </div>
          </div>

          {/* Controls & Triggers */}
          <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto justify-end">
            
            {/* MAUSAM MITRA AI Trigger */}
            <button
              onClick={onOpenVoiceModal}
              className="flex items-center gap-2 bg-[#2196D3] hover:bg-[#1A82B8] text-white px-3.5 py-1.5 rounded-xl font-semibold text-xs shadow-sm transition-all"
            >
              <AiAssistantLogo className="w-4 h-4" />
              <span>{t.mausamMitraBtn || 'MAUSAM MITRA AI'}</span>
            </button>

            {/* Android App Download Header Button */}
            <a
              href="/mausam-plus.apk"
              download="mausam-plus.apk"
              className="flex items-center gap-1.5 bg-gradient-to-r from-[#863BFF] to-[#2196D3] hover:from-[#7C3AED] hover:to-[#1A82B8] text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer group"
              title="Download MAUSAM+ Android App (.apk)"
            >
              <Smartphone className="w-3.5 h-3.5 text-white animate-pulse" />
              <span>App APK</span>
            </a>

            {/* Profile Setup */}
            <button
              onClick={onOpenProfileModal}
              className="flex items-center gap-1.5 bg-white border border-[#DCEAF3] hover:bg-[#F4F9FD] text-[#172033] px-3 py-1.5 rounded-xl text-xs font-medium shadow-sm transition-all"
              title="Profile Setup & Launch Order"
            >
              <Settings className="w-3.5 h-3.5 text-[#2196D3]" />
              <span className="hidden md:inline">{t.profileOrder || 'Profile Order'}</span>
            </button>

            {/* Diagnostics Monitor */}
            <button
              onClick={onOpenDiagnostics}
              className="p-1.5 bg-white border border-[#DCEAF3] hover:bg-[#F4F9FD] text-[#667085] hover:text-[#2196D3] rounded-xl text-xs font-semibold shadow-sm transition-all"
              title="API Data Diagnostics"
            >
              <Activity className="w-4 h-4 text-[#2E9B68]" />
            </button>

            {/* Language Switcher */}
            <div className="flex items-center bg-[#F4F9FD] border border-[#DCEAF3] rounded-xl p-0.5">
              <Languages className="w-3.5 h-3.5 text-[#667085] ml-2 mr-1" />
              {[
                { code: 'en', label: 'EN' },
                { code: 'hi', label: 'हिंदी' },
                { code: 'mr', label: 'मराठी' }
              ].map(lang => (
                <button
                  key={lang.code}
                  onClick={() => setActiveLang(lang.code)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                    activeLang === lang.code
                      ? 'bg-white text-[#2196D3] shadow-sm border border-[#DCEAF3]'
                      : 'text-[#667085] hover:text-[#172033]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

          </div>

        </div>

        {/* Lower Row: Main Navigation Tabs & Profiles Bar */}
        <div className="mt-3 pt-2.5 border-t border-[#E8F2F8] flex flex-col lg:flex-row items-center justify-between gap-3">
          
          {/* Main Tabs */}
          <nav className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto custom-scrollbar pb-1 lg:pb-0">
            {[
              { id: 'dashboard', label: t.tabDashboard, icon: Activity },
              { id: 'intelligence', label: t.tabHeatIntelligence, icon: Flame },
              { id: 'gis', label: t.tabGISMap, icon: Map },
              { id: 'municipal', label: t.tabMunicipalCenter, icon: ShieldAlert },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 shadow-sm'
                      : 'text-[#667085] hover:text-[#172033] hover:bg-[#F4F9FD]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#2196D3]' : 'text-[#667085]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Profiles Bar */}
          <div className="flex items-center gap-1 bg-[#F4F9FD] p-1 rounded-2xl border border-[#DCEAF3] w-full lg:w-auto justify-center overflow-x-auto custom-scrollbar">
            <span className="text-[10px] text-[#667085] uppercase tracking-wider font-bold px-2 hidden sm:inline">
              PROFILES:
            </span>
            {profileOrder.map((profId) => {
              const prof = profileLabels[profId];
              if (!prof) return null;
              const Icon = prof.icon;
              const isSelected = activeProfile === profId;

              return (
                <button
                  key={profId}
                  onClick={() => {
                    profileService.setActiveProfile(profId);
                    setActiveProfile(profId);
                    if (activeTab !== 'dashboard') setActiveTab('dashboard');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#2196D3] text-white shadow-sm'
                      : 'text-[#667085] hover:bg-white hover:text-[#172033]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{prof.label}</span>
                </button>
              );
            })}
          </div>

        </div>

      </div>
    </header>
  );
}

