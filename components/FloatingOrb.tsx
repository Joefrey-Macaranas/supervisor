'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'executing' | 'paused' | 'error';

interface OrbPosition {
  x: number; // 0.0 to 1.0
  y: number; // 0.0 to 1.0
}

interface OrbStateProps {
  position?: Partial<OrbPosition>;
  orbState?: OrbState;
  captionVisible?: boolean;
}

const STATE_COLORS: Record<OrbState, string> = {
  idle: 'rgba(251, 191, 36, 0.4)',
  listening: 'rgba(251, 191, 36, 0.5)',
  thinking: 'rgba(236, 72, 153, 0.4)',
  speaking: 'rgba(236, 72, 153, 0.5)',
  executing: 'rgba(236, 72, 153, 0.6)',
  paused: 'rgba(156, 163, 175, 0.3)',
  error: 'rgba(239, 68, 68, 0.4)',
};

const STATE_SHADOWS: Record<OrbState, string> = {
  idle: '0 0 20px rgba(251, 191, 36, 0.4)',
  listening: '0 0 25px rgba(251, 191, 36, 0.5)',
  thinking: '0 0 25px rgba(236, 72, 153, 0.4)',
  speaking: '0 0 25px rgba(236, 72, 153, 0.5)',
  executing: '0 0 30px rgba(236, 72, 153, 0.6)',
  paused: '0 0 10px rgba(156, 163, 175, 0.3)',
  error: '0 0 20px rgba(239, 68, 68, 0.4)',
};

const STATE_BG_OPACITY: Record<OrbState, number> = {
  idle: 0.4,
  listening: 0.5,
  thinking: 0.4,
  speaking: 0.5,
  executing: 0.6,
  paused: 0.3,
  error: 0.4,
};

const SIZE = 'h-14 w-14';

export function FloatingOrb({
  state,
}: { state: OrbStateProps }) {
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [position, setPosition] = useState<OrbPosition>({
    x: state.position?.x ?? 0.5,
    y: state.position?.y ?? 0.5,
  });
  const [captionVisible, setCaptionVisible] = useState(false);

  const initRef = useRef(true);

  // Sync orb state from parent state - initialize once using ref
  useEffect(() => {
    if (initRef.current) {
      initRef.current = false;
      setOrbState(state.orbState || 'idle');
      setPosition({
        x: state.position?.x ?? 0.5,
        y: state.position?.y ?? 0.5,
      });
      setCaptionVisible(state.captionVisible ?? false);
      return;
    }
    // After initial sync, update responsively
    setOrbState(state.orbState || 'idle');
  }, [state.orbState, state.position, state.captionVisible, initRef]);

  // Handle mouse down
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 2) {
      e.preventDefault();
      // Context menu toggle handled separately
      return;
    }

    if (e.button === 0) {
      // Left click - toggle captions
      setCaptionVisible(prev => !prev);
    }
  }, []);

  // Handle double click - toggle captions
  const lastClickTime = useRef(0);

  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const now = Date.now();
      if (now - lastClickTime.current < 500) {
        setCaptionVisible((visible) => !visible);
      }
      lastClickTime.current = now;
    };
    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, []);

  // Render orb visual
  const getOrbVisual = useCallback((orbState: OrbState) => {
    const bgColor = STATE_COLORS[orbState];
    const shadow = STATE_SHADOWS[orbState];
    const opacity = STATE_BG_OPACITY[orbState] || 0.4;

    return (
      <div
        className={`
        rounded-full
        ${SIZE}
        transition-all
        ease-out
        duration-300
        cursor-grab
        ${orbState === 'error' ? 'animate-shake' : ''}
        relative
        backdrop-blur-sm
        border ${opacity > 0.5 ? 'border-white/20' : 'border-transparent'}
      `}
        style={{ backgroundColor: bgColor, boxShadow: shadow }}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="opacity-90">
          <circle cx="12" cy="12" r="8" fill={bgColor} stroke="white/20" strokeWidth={2} />
          <path
            d="
              M12 2
              L15.09 6.253
              L16 7.5
              L12 13
              L8 7.5
              L8.91 6.253
              L12 2
              M12 4
              L12 20
            "
            className="absolute inset-0"
          />
        </svg>

        {orbState === 'error' && (
          <div className="absolute -top-1 -left-1 h-6 w-6 bg-red-500 rounded-full border-2 border-white/20 animate-pulse">
            <div className="h-2 w-2 bg-white rounded-full absolute -top-1/2 -left-1/2" />
          </div>
        )}

        {captionVisible && (
          <div className="absolute -bottom-4 -right-4 bg-black/60 text-white text-xs rounded px-2 py-1">
            {orbState === 'listening' && 'Listening...'}
            {orbState === 'thinking' && 'Thinking...'}
            {orbState === 'speaking' && 'Speaking...'}
            {orbState === 'executing' && 'Executing...'}
            {orbState === 'paused' && 'Paused'}
          </div>
        )}
      </div>
    );
  }, [captionVisible]);

  return (
    <div
      className="fixed select-none pointer-events-auto z-50 transition-all ease-out duration-300"
      style={{
        left: `${position.x * 100}%`,
        top: `${position.y * 100}%`,
        transform: `translate(-50%, -50%)`,
      }}
      onMouseDown={handleMouseDown}
      onClick={e => e.stopPropagation()}
      onContextMenu={e => {
        e.preventDefault();
        setCaptionVisible(!captionVisible);
      }}
    >
      {getOrbVisual(orbState)}
    </div>
  );
}