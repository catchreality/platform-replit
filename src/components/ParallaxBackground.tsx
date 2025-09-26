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
      {/* Primary network background layer */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${networkBg})`,
          backgroundSize: '120%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          transform: `translate(${scrollY * 0.1}px, ${scrollY * 0.3}px)`,
          opacity: 0.03,
          filter: 'blur(0.5px)',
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
          opacity: 0.02,
          filter: 'blur(1px)',
        }}
      />
      
      {/* Cool gradient overlay for atmosphere */}
      <div 
        className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-blue-600/3 to-indigo-700/5 dark:from-cyan-400/3 dark:via-blue-500/2 dark:to-indigo-600/4"
        style={{
          transform: `translateY(${scrollY * 0.15}px)`,
        }}
      />
      
      {/* Subtle animated mesh gradient */}
      <div 
        className="absolute inset-0 opacity-[0.015] dark:opacity-[0.01]"
        style={{
          background: 'radial-gradient(ellipse 800px 600px at 50% 0%, hsl(220 70% 50% / 0.3), transparent 50%), radial-gradient(ellipse 600px 400px at 80% 100%, hsl(200 80% 60% / 0.2), transparent 50%)',
          transform: `translateY(${scrollY * 0.1}px)`,
          animation: 'pulse 8s ease-in-out infinite alternate',
        }}
      />
    </div>
  );
}