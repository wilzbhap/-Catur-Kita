import React, { useRef } from 'react';

interface SpotlightCardProps {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  featured?: boolean;
  ariaLabel?: string;
}

/**
 * Interactive card with radial spotlight tracking pointer & touch coordinates.
 * Requested by user when selecting game types.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  onClick,
  className = '',
  featured = false,
  ariaLabel,
}) => {
  const ref = useRef<HTMLButtonElement>(null);

  const updateSpot = (clientX: number, clientY: number, alpha: string) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--spot-alpha', alpha);
  };

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`spotlight-card ${featured ? 'featured' : ''} ${className}`}
      onPointerMove={(e) => updateSpot(e.clientX, e.clientY, '1')}
      onPointerEnter={(e) => updateSpot(e.clientX, e.clientY, '1')}
      onPointerLeave={() => ref.current?.style.setProperty('--spot-alpha', '0')}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) updateSpot(t.clientX, t.clientY, '1');
      }}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) updateSpot(t.clientX, t.clientY, '1');
      }}
      onTouchEnd={() => ref.current?.style.setProperty('--spot-alpha', '0')}
    >
      {children}
    </button>
  );
};
