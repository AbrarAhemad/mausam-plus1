import React from 'react';

/**
 * Modern, Minimal MAUSAM+ Weather Brand Logo
 * Clean sky-blue backdrop, white cloud curve, and golden sun '+' badge.
 */
export default function Logo({ className = "w-7 h-7" }) {
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
      <svg 
        viewBox="0 0 32 32" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Sky Circle Background */}
        <circle cx="16" cy="16" r="14" fill="url(#mausam-sky-grad)" stroke="#BDE0F7" strokeWidth="1" />
        
        {/* Soft Sun Ray Ring */}
        <circle cx="12" cy="12" r="5" fill="#FFC83D" fillOpacity="0.9" />

        {/* Minimal White Cloud Silhouette */}
        <path 
          d="M10 22C8.3 22 7 20.7 7 19C7 17.5 8.1 16.3 9.6 16.1C10.2 13.8 12.3 12 14.8 12C17.7 12 20.1 14.2 20.4 17.1C21.9 17.4 23 18.7 23 20.2C23 21.8 21.7 23 20.1 23H10Z" 
          fill="#FFFFFF" 
        />

        {/* Plus Badge (+) */}
        <rect x="20" y="7" width="9" height="9" rx="4.5" fill="#2196D3" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M24.5 9.5V13.5M22.5 11.5H26.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />

        <defs>
          <linearGradient id="mausam-sky-grad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E0F2FE" />
            <stop offset="1" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
