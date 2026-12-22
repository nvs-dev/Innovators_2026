import React, { useMemo } from 'react';

interface BubbleSpec {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
}

export const OceanBackground: React.FC = () => {
  const bubbles = useMemo<BubbleSpec[]>(() => {
    return Array.from({ length: 24 }, (_, idx) => {
      const seed = (idx * 37 + 13) % 100;
      return {
        id: idx,
        left: `${(idx * 4.3 + (seed % 5)) % 98}%`,
        size: 8 + (idx % 6) * 7 + (seed % 6),
        duration: 12 + (idx % 7) * 3.2,
        delay: -((idx * 2.1) % 18),
        drift: idx % 2 === 0 ? 18 + (idx % 4) * 9 : -(16 + (idx % 5) * 7),
        opacity: 0.25 + (idx % 4) * 0.12,
      };
    });
  }, []);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none ocean-bg"
      aria-hidden="true"
    >
      {/* Sunlit ocean rays */}
      <div className="ocean-ray absolute -top-24 left-[8%] w-52 h-[78vh] blur-2xl" />
      <div
        className="ocean-ray absolute -top-28 left-[42%] w-72 h-[82vh] blur-3xl"
        style={{ animationDelay: '-4s' }}
      />
      <div
        className="ocean-ray absolute -top-24 right-[10%] w-60 h-[76vh] blur-2xl"
        style={{ animationDelay: '-8s' }}
      />

      {/* Rising bubbles */}
      {bubbles.map((b) => (
        <span
          key={b.id}
          className="ocean-bubble absolute bottom-0 block"
          style={
            {
              left: b.left,
              width: `${b.size}px`,
              height: `${b.size}px`,
              '--bubble-duration': `${b.duration}s`,
              '--bubble-delay': `${b.delay}s`,
              '--bubble-drift': `${b.drift}px`,
              '--bubble-opacity': `${b.opacity}`,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Subtle deep-reef floor wave */}
      <svg
        className="absolute bottom-0 left-0 w-full h-36 opacity-35"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
      >
        <path
          fill="#021022"
          d="M0,96L60,101.3C120,107,240,117,360,112C480,107,600,85,720,80C840,75,960,85,1080,96C1200,107,1320,117,1380,122.7L1440,128L1440,160L1380,160C1320,160,1200,160,1080,160C960,160,840,160,720,160C600,160,480,160,360,160C240,160,120,160,60,160L0,160Z"
        />
        <path
          fill="#041c34"
          fillOpacity="0.65"
          d="M0,128L80,117.3C160,107,320,85,480,85.3C640,85,800,107,960,117.3C1120,128,1280,128,1360,128L1440,128L1440,160L0,160Z"
        />
      </svg>
    </div>
  );
};
