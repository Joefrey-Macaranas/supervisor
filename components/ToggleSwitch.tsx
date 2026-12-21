'use client';

import { useState } from 'react';

/**
 * ToggleSwitch - Reposable platform toggle switch
 * 
 * A styled checkbox-like toggle for boolean settings.
 * Accessible with keyboard and screen readers.
 */
interface ToggleSwitchProps {
  /** Current checked state */
  checked: boolean;
  /** Callback when state changes */
  onChange: (checked: boolean) => void;
  /** Aria label for screen readers */
  'aria-label'?: string;
  /** Disabled state */
  disabled?: boolean;
}

/**
 * ToggleSwitch - Reposable platform toggle switch
 * 
 * Features:
 * - Smooth slide animation
 * - Proper accessibility (role="switch", aria-checked)
 * - Keyboard support (Space/Enter)
 * - Disabled state support
 * - Platform-styled (macOS friendly)
 */
export function ToggleSwitch({
  checked,
  onChange,
  'aria-label': ariaLabel = 'Toggle',
  disabled = false,
}: ToggleSwitchProps) {
  const [isPressing, setIsPressing] = useState(false);

  const handleMouseDown = () => setIsPressing(true);
  const handleMouseUp = () => setIsPressing(false);
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Space' || e.key === 'Enter') {
      e.preventDefault();
      onChange(!checked);
    }
  };

  return (
    <div
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      tabIndex={0}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onKeyDown={handleKeyDown}
      className={`
        relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-amber-600' : 'bg-white/[0.14]'
        } ${disabled ? 'cursor-not-allowed opacity-50' : ''}
      `}
      onClick={() => onChange(!checked)}
    >
      <div
        className={`
          inline-block h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-1'
          } ${isPressing ? 'translate-x-[3px]' : ''}
       `}
      />
    </div>
  );
}