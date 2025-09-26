import { useEffect, useState } from 'react';
import networkBg from '@/assets/network-bg.png';

export function ParallaxBackground() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      {/* Base gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-900 dark:via-blue-950/40 dark:to-indigo-950/60" />
      
      {/* Primary network background layer */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${networkBg})`,
          backgroundSize: '120%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          transform: `translate(${scrollY * 0.1}px, ${scrollY * 0.3}px)`,
          opacity: 0.08,
          filter: 'blur(0.5px) hue-rotate(200deg) saturate(1.2)',
          mixBlendMode: 'soft-light',
        }}
      />
      
      {/* Secondary network layer for depth */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${networkBg})`,
          backgroundSize: '150%',
          backgroundPosition: '20% 30%',
          backgroundRepeat: 'no-repeat',
          transform: `translate(${scrollY * -0.05}px, ${scrollY * 0.2}px)`,
          opacity: 0.05,
          filter: 'blur(1px) hue-rotate(180deg) saturate(0.8)',
          mixBlendMode: 'multiply',
        }}
      />
      
      {/* Cool gradient overlay for atmosphere */}
      <div 
        className="absolute inset-0 bg-gradient-to-br from-cyan-200/20 via-blue-300/15 to-indigo-400/25 dark:from-cyan-500/10 dark:via-blue-600/8 dark:to-indigo-700/15"
        style={{
          transform: `translateY(${scrollY * 0.15}px)`,
        }}
      />
      
      {/* Subtle animated mesh gradient */}
      <div 
        className="absolute inset-0 opacity-30 dark:opacity-20"
        style={{
          background: 'radial-gradient(ellipse 1200px 800px at 30% 0%, hsl(220 60% 85% / 0.15), transparent 60%), radial-gradient(ellipse 800px 600px at 70% 100%, hsl(200 70% 80% / 0.1), transparent 50%)',
          transform: `translateY(${scrollY * 0.1}px)`,
          animation: 'pulse 12s ease-in-out infinite alternate',
        }}
      />
    </div>
  );
}