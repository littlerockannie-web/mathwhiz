import React from 'react';

interface MathMascotProps {
  status: 'IDLE' | 'THINKING' | 'SPEAKING' | 'HAPPY' | 'CELEBRATE';
  className?: string;
  onClick?: () => void;
}

export const MathMascot: React.FC<MathMascotProps> = ({ status, className = "", onClick }) => {
  // Simple SVG-based reactive face
  
  const getEyes = () => {
    switch(status) {
      case 'THINKING':
        return (
          <g className="animate-pulse">
            <circle cx="25" cy="40" r="4" fill="#334155" />
            <circle cx="55" cy="40" r="6" fill="#334155" />
          </g>
        );
      case 'HAPPY':
      case 'CELEBRATE':
        return (
           <g>
            <path d="M20 45 Q25 35 30 45" fill="none" stroke="#334155" strokeWidth="3" strokeLinecap="round"/>
            <path d="M50 45 Q55 35 60 45" fill="none" stroke="#334155" strokeWidth="3" strokeLinecap="round"/>
           </g>
        );
      case 'SPEAKING':
        return (
          <g>
            <circle cx="25" cy="40" r="5" fill="#334155" />
            <circle cx="55" cy="40" r="5" fill="#334155" />
          </g>
        );
      default: // IDLE
        return (
          <g>
             {/* Blink animation handles by CSS usually, simplifying here */}
            <circle cx="25" cy="40" r="5" fill="#334155" />
            <circle cx="55" cy="40" r="5" fill="#334155" />
          </g>
        );
    }
  };

  const getMouth = () => {
     switch(status) {
        case 'SPEAKING':
            return <circle cx="40" cy="65" r="6" fill="#ef4444" className="animate-ping" opacity="0.5"/>;
        case 'HAPPY':
        case 'CELEBRATE':
            return <path d="M30 60 Q40 70 50 60" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />;
        case 'THINKING':
            return <line x1="35" y1="65" x2="45" y2="65" stroke="#334155" strokeWidth="3" strokeLinecap="round" />;
        default:
            return <path d="M35 65 Q40 68 45 65" fill="none" stroke="#334155" strokeWidth="3" strokeLinecap="round" />;
     }
  };

  return (
    <div className={`relative cursor-pointer transition-transform hover:scale-105 ${className}`} onClick={onClick}>
        <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-lg">
            {/* Body/Head */}
            <rect x="10" y="15" width="60" height="55" rx="15" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
            {/* Screen Area */}
            <rect x="15" y="25" width="50" height="35" rx="8" fill="#f1f5f9" />
            
            {/* Antenna */}
            <line x1="40" y1="15" x2="40" y2="5" stroke="#64748b" strokeWidth="2" />
            <circle cx="40" cy="5" r="3" fill={status === 'THINKING' ? '#fbbf24' : '#ef4444'} className={status === 'THINKING' ? 'animate-bounce' : ''} />
            
            {/* Face Features */}
            {getEyes()}
            {getMouth()}
            
            {/* Graduation Cap (Optional accessory logic) */}
            <g transform="translate(10, -5) scale(0.8)">
                 <path d="M5 20 L40 5 L75 20 L40 35 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
                 <path d="M75 20 V30" stroke="#f59e0b" strokeWidth="2" />
                 <circle cx="75" cy="30" r="2" fill="#f59e0b" />
            </g>
        </svg>
    </div>
  );
};