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
      <div 
        className="absolute inset-0 bg-background"
        style={{
          backgroundImage: `url(${networkBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          transform: `translateY(${scrollY * 0.5}px)`,
          opacity: 0.1,
        }}
      />
      <div 
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(135deg, var(--gradient-orb), transparent)',
          transform: `translateY(${scrollY * 0.3}px)`,
          opacity: 0.05,
        }}
      />
    </div>
  );
}