import React from 'react';

export default function AppLogo({ className = 'w-10 h-10' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      className={className}
      aria-label="Logo Sổ Chi Tiêu & Nhắc Việc"
    >
      <defs>
        <linearGradient id="appSqBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="52%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="appCoinGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="appWalletLeather" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c27849" />
          <stop offset="100%" stopColor="#854d27" />
        </linearGradient>
        <linearGradient id="appBadgeGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#16a34a" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill="url(#appSqBg)" />
      <circle cx="212" cy="176" r="46" fill="url(#appCoinGold)" stroke="#fef08a" strokeWidth="5" />
      <text
        x="212"
        y="193"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontWeight="bold"
        fontSize="48"
        fill="#92400e"
      >
        $
      </text>
      <circle cx="292" cy="144" r="42" fill="url(#appCoinGold)" stroke="#fef08a" strokeWidth="5" />
      <text
        x="292"
        y="160"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontWeight="bold"
        fontSize="44"
        fill="#92400e"
      >
        $
      </text>
      <rect x="112" y="188" width="276" height="190" rx="34" fill="#0f4c5c" stroke="#1e293b" strokeWidth="4" />
      <rect x="112" y="216" width="276" height="136" rx="28" fill="url(#appWalletLeather)" />
      <rect x="308" y="254" width="92" height="58" rx="20" fill="#9a5b32" stroke="#fcd34d" strokeWidth="3" />
      <circle cx="338" cy="283" r="11" fill="#fde047" />
      <circle cx="384" cy="378" r="56" fill="url(#appBadgeGreen)" stroke="#ffffff" strokeWidth="8" />
      <path
        d="M356 378l20 20 38-40"
        fill="none"
        stroke="#ffffff"
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
