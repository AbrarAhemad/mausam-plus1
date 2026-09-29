import React, { useState } from 'react';
import { 
  Sliders, 
  Eye, 
  EyeOff, 
  RotateCcw, 
  Sun, 
  Flame, 
  Activity, 
  Clock, 
  Sprout, 
  Briefcase, 
  Car, 
  Check
} from 'lucide-react';
import { translations } from '../../utils/translations';
import DefaultDashboard from './DefaultDashboard';
import TravellerDashboard from './TravellerDashboard';
import FarmerDashboard from './FarmerDashboard';

const DEFAULT_WIDGET_CONFIG = [
  { id: 'w-weather', name: 'Current Weather & Quick Stats', category: 'Weather', enabled: true, icon: Sun },
  { id: 'w-thermal', name: 'Human Thermal Stress Hub', category: 'Heat Intelligence', enabled: true, icon: Flame },
  { id: 'w-aqi', name: 'Air Quality Index (AQI Breakdown)', category: 'Environment', enabled: true, icon: Activity },
  { id: 'w-hourly', name: '24-Hour Forecast & WBGT Curve', category: 'Forecast', enabled: true, icon: Clock },
  { id: 'w-farmer', name: 'Farmer Spray Window Calculator', category: 'Agriculture', enabled: true, icon: Sprout },
  { id: 'w-travel', name: 'Travel Route & Packing List Generator', category: 'Travel', enabled: false, icon: Briefcase },
  { id: 'w-road', name: 'Highway Road Surface Heat Risks', category: 'Travel', enabled: false, icon: Car },
];

export default function CustomDashboard({ activeCity, activeLang, onOpenGIS }) {
  const t = translations[activeLang] || translations.en;
  const [widgets, setWidgets] = useState(DEFAULT_WIDGET_CONFIG);
  const [editMode, setEditMode] = useState(false);

  const toggleWidget = (id) => {
    setWidgets(prev => prev.map(w => w.id === id ? { ...w, enabled: !w.enabled } : w));
  };

  const resetWidgets = () => {
    setWidgets(DEFAULT_WIDGET_CONFIG);
  };

  const moveWidget = (index, direction) => {
    const newWidgets = [...widgets];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newWidgets.length) return;
    const [moved] = newWidgets.splice(index, 1);
    newWidgets.splice(targetIndex, 0, moved);
    setWidgets(newWidgets);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top Banner: Custom Dashboard Controls */}
      <div className="sky-card rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#E8F6FF] rounded-2xl border border-[#DCEAF3] text-[#2196D3]">
            <Sliders className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#172033] font-['Outfit']">{t.customizeDashboard}</h2>
              <span className="bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                CUSTOM LAYOUT
              </span>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              {t.dragToReorder}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setEditMode(!editMode)}
            className="px-4 py-2 bg-[#2196D3] hover:bg-[#1A82B8] text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2"
          >
            {editMode ? (
              <>
                <Check className="w-4 h-4" /> Save Custom Layout
              </>
            ) : (
              <>
                <Sliders className="w-4 h-4" /> Toggle / Reorder Widgets
              </>
            )}
          </button>

          <button
            onClick={resetWidgets}
            className="p-2 bg-white hover:bg-[#F4F9FD] border border-[#DCEAF3] text-[#667085] rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
            title={t.resetDefault}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Edit Mode Customizer Panel */}
      {editMode && (
        <div className="sky-card rounded-3xl p-6 space-y-4 animate-in slide-in-from-top duration-300">
          <h3 className="text-xs font-bold text-[#2196D3] uppercase tracking-wider">
            Active Widget Selection & Order
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {widgets.map((w, idx) => {
              const Icon = w.icon;
              return (
                <div
                  key={w.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                    w.enabled
                      ? 'bg-white border-[#2196D3]/40 text-[#172033]'
                      : 'bg-[#F4F9FD] border-[#DCEAF3] text-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-1 text-[#667085]">
                      <button 
                        onClick={() => moveWidget(idx, -1)}
                        disabled={idx === 0}
                        className="hover:text-[#2196D3] disabled:opacity-30 text-[10px]"
                      >
                        ▲
                      </button>
                      <button 
                        onClick={() => moveWidget(idx, 1)}
                        disabled={idx === widgets.length - 1}
                        className="hover:text-[#2196D3] disabled:opacity-30 text-[10px]"
                      >
                        ▼
                      </button>
                    </div>
                    <Icon className="w-5 h-5 text-[#2196D3] shrink-0" />
                    <div>
                      <div className="text-xs font-bold">{w.name}</div>
                      <div className="text-[10px] text-[#667085]">{w.category}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleWidget(w.id)}
                    className={`px-3 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                      w.enabled
                        ? 'bg-[#E8F6FF] text-[#2196D3] border border-[#2196D3]/30'
                        : 'bg-[#F4F9FD] text-[#667085] border border-[#DCEAF3]'
                    }`}
                  >
                    {w.enabled ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-[#2196D3]" /> Visible
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-[#94A3B8]" /> Hidden
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Render Selected Custom Widgets */}
      <div className="space-y-6">
        <DefaultDashboard activeCity={activeCity} activeLang={activeLang} onOpenGIS={onOpenGIS} />

        {widgets.find(w => w.id === 'w-farmer' && w.enabled) && (
          <div className="mt-6">
            <h3 className="text-xs font-bold text-[#2E9B68] uppercase tracking-wider mb-3">
              Agricultural Module
            </h3>
            <FarmerDashboard activeCity={activeCity} activeLang={activeLang} />
          </div>
        )}

        {widgets.find(w => w.id === 'w-travel' && w.enabled) && (
          <div className="mt-6">
            <h3 className="text-xs font-bold text-[#2196D3] uppercase tracking-wider mb-3">
              Travel Module
            </h3>
            <TravellerDashboard activeCity={activeCity} activeLang={activeLang} />
          </div>
        )}
      </div>

    </div>
  );
}

