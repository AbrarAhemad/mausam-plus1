import React from 'react';
import { Smartphone, Download, ShieldCheck, Sparkles } from 'lucide-react';

export default function AndroidAppBanner({ compact = false }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#172033] via-[#0F172A] to-[#1E293B] text-white p-4 sm:p-5 shadow-lg border border-[#334155]/60 transition-all hover:shadow-xl`}>
      {/* Decorative Glow elements */}
      <div className="absolute -top-12 -right-12 w-40 h-40 bg-[#863BFF]/20 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-[#0284C7]/20 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left Side: App Icon & Information */}
        <div className="flex items-center gap-3.5 w-full md:w-auto">
          {/* Custom Android / MAUSAM+ Badge Icon */}
          <div className="shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-[#863BFF] to-[#0284C7] p-0.5 shadow-md flex items-center justify-center">
            <div className="w-full h-full bg-[#0F172A] rounded-[10px] flex items-center justify-center text-[#38BDF8]">
              <Smartphone className="w-6 h-6 animate-pulse" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white font-['Outfit']">
                MAUSAM<span className="text-[#38BDF8]">+</span> Android App
              </h3>
              <span className="inline-flex items-center gap-1 bg-[#0284C7]/20 text-[#38BDF8] border border-[#0284C7]/40 text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3 text-[#38BDF8]" />
                Android • Free
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#94A3B8] font-medium mt-0.5">
              Get the MAUSAM+ Android app for a better mobile experience.
            </p>
          </div>
        </div>

        {/* Right Side: Download CTA Button */}
        <div className="w-full md:w-auto shrink-0">
          <a
            href="/mausam-plus.apk"
            download="mausam-plus.apk"
            className="w-full md:w-auto min-h-[44px] inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#863BFF] via-[#6D28D9] to-[#0284C7] hover:from-[#7C3AED] hover:to-[#0369A1] text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0 text-center cursor-pointer group"
          >
            <Download className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
            <span>Download MAUSAM+ App</span>
          </a>
        </div>
      </div>
    </div>
  );
}
