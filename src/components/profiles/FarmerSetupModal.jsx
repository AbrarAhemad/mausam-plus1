import React, { useState } from 'react';
import { Sprout, Save, X, MapPin, CheckCircle2 } from 'lucide-react';
import { profileService } from '../../services/profileService';

export default function FarmerSetupModal({ isOpen, onClose }) {
  const currentSetup = profileService.farmerSetup;
  
  const [farmName, setFarmName] = useState(currentSetup.farmName);
  const [primaryCrop, setPrimaryCrop] = useState(currentSetup.primaryCrop);
  const [cropStage, setCropStage] = useState(currentSetup.cropStage);
  const [farmLocation, setFarmLocation] = useState(currentSetup.farmLocation);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    profileService.saveFarmerSetup({
      farmName,
      primaryCrop,
      cropStage,
      farmLocation,
    });
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl p-6 overflow-hidden">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-6">
          <div className="p-2.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white font-['Outfit']">Farmer Profile Setup</h3>
            <p className="text-xs text-slate-400">Configure your farm details for customized weather advisories.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-300 mb-1">Farm Name:</label>
            <input
              type="text"
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              placeholder="e.g. Shirpur Bio-Farm"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Primary Crop:</label>
            <select
              value={primaryCrop}
              onChange={(e) => setPrimaryCrop(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="Cotton (Kapas)">Cotton (Kapas)</option>
              <option value="Wheat (Gehun)">Wheat (Gehun)</option>
              <option value="Soybean">Soybean</option>
              <option value="Sugarcane (Ganna)">Sugarcane (Ganna)</option>
              <option value="Paddy / Rice (Dhan)">Paddy / Rice (Dhan)</option>
              <option value="Citrus / Orange">Citrus / Orange</option>
              <option value="Vegetables">Vegetables</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Crop Growth Stage:</label>
            <select
              value={cropStage}
              onChange={(e) => setCropStage(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="Sowing / Germination">Sowing / Germination</option>
              <option value="Vegetative Growth">Vegetative Growth</option>
              <option value="Flowering / Pod Formation">Flowering / Pod Formation</option>
              <option value="Maturation / Harvesting">Maturation / Harvesting</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Farm Location / District:</label>
            <input
              type="text"
              value={farmLocation}
              onChange={(e) => setFarmLocation(e.target.value)}
              placeholder="e.g. Shirpur, Maharashtra"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          {saved && (
            <div className="p-3 bg-emerald-950/80 border border-emerald-500 text-emerald-300 rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Farm setup saved successfully!</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-bold rounded-xl shadow-lg flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save Setup
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
