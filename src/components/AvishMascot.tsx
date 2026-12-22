import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { MASCOT_SRC } from '../types';

interface AvishMascotProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animation?: 'float' | 'swim' | 'still';
  message?: string;
  accessory?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-12 h-12 rounded-xl',
  md: 'w-20 h-20 rounded-2xl',
  lg: 'w-28 h-28 rounded-2xl',
  xl: 'w-44 h-44 sm:w-52 sm:h-52 rounded-3xl',
};

const AURA_MAP: Record<string, string> = {
  golden_shell: 'ring-2 ring-amber-300/75 shadow-[0_0_28px_rgba(251,191,36,0.35)]',
  aqua_shades: 'ring-2 ring-cyan-300/80 shadow-[0_0_26px_rgba(34,211,238,0.38)]',
  star_compass: 'ring-2 ring-sky-300/80 shadow-[0_0_26px_rgba(56,189,248,0.38)]',
  calm_lantern: 'ring-2 ring-teal-300/80 shadow-[0_0_28px_rgba(45,212,191,0.38)]',
};

export const AvishMascot: React.FC<AvishMascotProps> = ({
  size = 'md',
  animation = 'float',
  message,
  accessory = '',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const animClass =
    animation === 'swim' ? 'mascot-swim' : animation === 'float' ? 'mascot-float' : '';
  const auraClass =
    AURA_MAP[accessory] || 'ring-1 ring-sky-200/30 shadow-[0_12px_36px_rgba(2,18,38,0.55)]';

  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      <div
        className={`relative shrink-0 overflow-hidden bg-gradient-to-br from-sky-500/30 to-blue-950 ${SIZE_MAP[size]} ${auraClass} ${animClass}`}
      >
        {!imgFailed ? (
          <img
            src={MASCOT_SRC}
            alt="Shelly the blue tortoise wearing cool shades"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-sky-200 p-2 text-center">
            <ShieldCheck className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-semibold">Shelly</span>
          </div>
        )}
      </div>

      {message && (
        <div className="glass-panel rounded-2xl px-4 py-2.5 text-sm leading-relaxed text-sky-50/95 max-w-md">
          <p className="text-xs font-medium text-sky-300 mb-0.5">Shelly</p>
          <p>{message}</p>
        </div>
      )}
    </div>
  );
};
