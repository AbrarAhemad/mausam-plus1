import React from 'react';

/**
 * Modern, Minimal AI Assistant Logo for MAUSAM MITRA
 * Clean sky-blue emblem with warm intelligence spark.
 */
export default function AiAssistantLogo({ className = "w-7 h-7" }) {
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
      <svg 
        viewBox="0 0 32 32" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Soft Sky Blue Shield/Orb Background */}
        <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#ai-bg-grad)" stroke="#C8E3F5" strokeWidth="1" />
        
        {/* Cloud Contour Line */}
        <path 
          d="M10 19.5C8.6 19.5 7.5 18.4 7.5 17C7.5 15.7 8.5 14.6 9.8 14.5C10.3 12.5 12.1 11 14.2 11C16.8 11 18.8 12.9 19.1 15.4C20.2 15.6 21 16.6 21 17.7C21 19 19.9 20 18.6 20H10Z" 
          fill="#FFFFFF" 
          fillOpacity="0.9"
        />

        {/* Intelligence Spark Motif */}
        <path 
          d="M20.5 8L21.3 10.2L23.5 11L21.3 11.8L20.5 14L19.7 11.8L17.5 11L19.7 10.2L20.5 8Z" 
          fill="#FFC83D" 
        />
        <path 
          d="M11 7L11.5 8.5L13 9L11.5 9.5L11 11L10.5 9.5L9 9L10.5 8.5L11 7Z" 
          fill="#0284C7" 
        />

        <defs>
          <linearGradient id="ai-bg-grad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E0F2FE" />
            <stop offset="1" stopColor="#BAE6FD" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
