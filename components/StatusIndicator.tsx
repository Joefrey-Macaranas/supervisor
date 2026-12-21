'use client';

import { useState } from 'react';

/**
 * StatusIndicator - Premium status badge/component
 * 
 * Displays a colored indicator with text label for various states:
 * - Connected/Active, Disconnected/Inactive, Error, Warning, Connecting
 * 
 * Can be used standalone or with a label.
 */
interface StatusIndicatorProps {
  /** Current status level */
  level: 'safe' | 'confirm' | 'risky' | 'blocked' | 'connected' | 'disconnected' | 'error' | 'warning' | 'idle';
  /** Optional custom label text */
  label?: string;
  /** Show small indicator dot only */
  dotOnly?: boolean;
  /** Custom className overrides */
  className?: string;
}

/**
 * StatusIndicator - Premium status badge/component
 * 
 * Features:
 * - Colored badges for all risk/connection levels
 * - Smooth hover/focus transitions
 * - Accessible text labels
 * - Dot-only mode for compact UI
 * - Consistent styling with design tokens
 */
export function StatusIndicator({
  level,
  label,
  dotOnly = false,
  className,
}: StatusIndicatorProps) {
  const [isHover, setIsHover] = useState(false);

  const statusMap: Record<string, [string, string, string]> = {
    safe: ['rgba(53, 212, 119, 0.20)', '#35D477', 'rgba(53, 212, 119, 0.30)'],
    confirm: ['rgba(255, 181, 71, 0.20)', '#FFB547', 'rgba(255, 181, 71, 0.30)'],
    risky: ['rgba(255, 108, 34, 0.20)', '#FF8C32', 'rgba(255, 108, 34, 0.30)'],
    blocked: ['rgba(240, 91, 91, 0.20)', '#F05B5B', 'rgba(240, 91, 91, 0.30)'],
    connected: ['rgba(69, 189, 234, 0.20)', '#3b82f6', 'rgba(69, 189, 234, 0.30)'],
    disconnected: ['rgba(107, 114, 128, 0.20)', '#727989', 'rgba(107, 114, 128, 0.30)'],
    error: ['rgba(248, 113, 113, 0.20)', '#F05B5B', 'rgba(248, 113, 113, 0.30)'],
    warning: ['rgba(245, 158, 66, 0.20)', '#F2B84B', 'rgba(245, 158, 66, 0.30)'],
    idle: ['rgba(170, 181, 193, 0.20)', '#727989', 'rgba(170, 181, 193, 0.30)'],
  };

  const entry = statusMap[level] || statusMap.idle;
  const [bg, color, border] = entry;

  const baseClasses = [
    'inline-flex',
    'items-center',
    'rounded-full',
    'px-2.5',
    'py-1',
    'text-xs',
    'font-medium',
    'transition-all',
    'duration-150',
  ];

  const dotOnlyClasses = dotOnly ? ['w-3', 'h-3'] : ['gap-1.5'];

  const hoverClasses = [`hover:${color}`];
  const focusClasses = [
    'focus-visible:outline-none',
    'focus-visible:ring-2',
    'focus-visible:ring-amber/30',
    'focus-visible:ring-offset-2',
  ];
  const disabledClasses = ['disabled:opacity-40', 'disabled:cursor-not-allowed'];

  const extraClass = className || '';

  const allClasses = [
    ...baseClasses,
    ...dotOnlyClasses,
    bg,
    color,
    border,
    ...hoverClasses,
    ...focusClasses,
    ...disabledClasses,
    extraClass,
  ];

  return (
    <div
      className={allClasses.join(' ')}
    >
      {dotOnly ? (
        <div
          className={`w-3 h-3 rounded-full ${
            color === 'white' || color === '#F5F6FA' ? 'bg-white' : color
          }`}
        />
      ) : (
        <span className="select-none">{label || level}</span>
      )}
    </div>
  );
}