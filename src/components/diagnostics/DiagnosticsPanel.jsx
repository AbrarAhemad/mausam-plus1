import React, { useState, useEffect } from 'react';
import { Activity, CheckCircle2, AlertTriangle, RefreshCw, X, Radio } from 'lucide-react';
import { diagnosticsService } from '../../services/diagnosticsService';

export default function DiagnosticsPanel({ isOpen, onClose }) {
  const [services, setServices] = useState(diagnosticsService.getDiagnostics());

  useEffect(() => {
    const unsub = diagnosticsService.subscribe((data) => setServices({ ...data }));
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl p-6 overflow-hidden">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <div className="p-2.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white font-['Outfit']">Diagnostics & API Status Monitor</h3>
            <p className="text-xs text-slate-400">Live inspection of external weather APIs, geocoding endpoints, and latency metrics.</p>
          </div>
        </div>

        <div className="space-y-2.5 my-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
          {Object.entries(services).map(([key, srv]) => {
            const isConnected = srv.status === 'CONNECTED';
            const isDemo = srv.status === 'DEMO MODE';
            return (
              <div
                key={key}
                className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-white text-sm">{srv.name}</h4>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                      isConnected ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : isDemo ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}>
                      {srv.status}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-slate-400 mt-1 truncate max-w-xs">{srv.endpoint}</div>
                </div>

                <div className="flex items-center gap-4 text-right">
                  <div>
                    <div className="text-[10px] text-slate-400">Response Latency</div>
                    <div className="font-mono font-bold text-amber-400">{srv.latencyMs} ms</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Last Checked</div>
                    <div className="font-mono text-slate-300">{srv.lastCheck}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>All meteorological services operate in Real Mode via Open-Meteo.</span>
          <button onClick={onClose} className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold">
            Close Panel
          </button>
        </div>

      </div>
    </div>
  );
}
