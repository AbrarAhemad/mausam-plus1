import React, { useState, useEffect } from 'react';
import { 
  UserCheck, 
  Compass, 
  Sprout, 
  Sliders, 
  ArrowUp, 
  ArrowDown, 
  RotateCcw, 
  CheckCircle2, 
  X,
  Sparkles
} from 'lucide-react';
import { profileService, DEFAULT_PROFILES_LIST } from '../../services/profileService';
import { translations } from '../../utils/translations';

export default function ProfileSelectorModal({ isOpen, onClose, activeLang, onSelectProfile }) {
  const t = translations[activeLang] || translations.en;
  
  const [profileOrder, setProfileOrder] = useState(profileService.profileOrder);
  const [activeId, setActiveId] = useState(profileService.activeProfileId);

  useEffect(() => {
    const unsub = profileService.subscribe(({ profileOrder: pOrder, activeProfileId: aId }) => {
      setProfileOrder(pOrder);
      setActiveId(aId);
    });
    return () => unsub();
  }, []);

  const profileMap = DEFAULT_PROFILES_LIST.reduce((acc, curr) => {
    acc[curr.id] = curr;
    return acc;
  }, {});

  const handleSelect = (id) => {
    profileService.setActiveProfile(id);
    onSelectProfile(id);
    onClose();
  };

  const handleMove = (id, dir) => {
    profileService.moveProfile(id, dir);
  };

  const handleRestore = () => {
    profileService.restoreDefaultProfileOrder();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl p-6 overflow-hidden">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <div className="p-2.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white font-['Outfit']">Profile Setup & Launch Order</h3>
            <p className="text-xs text-slate-400">
              Select your active profile or reorder profile launch sequence. The first profile opens automatically.
            </p>
          </div>
        </div>

        {/* Profiles List */}
        <div className="space-y-3 my-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
          {profileOrder.map((id, idx) => {
            const p = profileMap[id];
            if (!p) return null;
            const isSelected = activeId === id;

            return (
              <div
                key={id}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400 shadow-xl'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="pt-0.5">
                    <input
                      type="radio"
                      name="profileSelect"
                      checked={isSelected}
                      onChange={() => handleSelect(id)}
                      className="w-4 h-4 accent-amber-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-sm">{p.name}</h4>
                      {idx === 0 && (
                        <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">
                          LAUNCH FIRST
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{p.description}</p>

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {p.tags.map((tag, tIdx) => (
                        <span key={tIdx} className="bg-slate-900 border border-slate-800 text-slate-400 text-[10px] font-medium px-2 py-0.5 rounded-lg">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Move Up / Down Buttons */}
                <div className="flex items-center gap-1 shrink-0 justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-800">
                  <button
                    onClick={() => handleMove(id, -1)}
                    disabled={idx === 0}
                    className="p-1.5 bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 disabled:opacity-30 rounded-lg text-xs"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleMove(id, 1)}
                    disabled={idx === profileOrder.length - 1}
                    className="p-1.5 bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 disabled:opacity-30 rounded-lg text-xs"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer controls */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
          <button
            onClick={handleRestore}
            className="flex items-center gap-1.5 text-slate-400 hover:text-amber-400 font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restore Default Order
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow transition-all"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
