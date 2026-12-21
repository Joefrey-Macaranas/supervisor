'use client';

import { useState, useEffect } from 'react';

/**
 * CaptionPanel - Voice output transcript display
 * 
 * Displays the spoken transcript during a live Gemini session.
 * Shows a helpful message when no transcript is available.
 */
interface CaptionPanelProps {
  /** The current transcript text */
  transcript: string;
  /** Whether the live session is active */
  isSessionActive: boolean;
}

/**
 * CaptionPanel - Voice output transcript display
 * 
 * Features:
 * - Shows placeholder when no session is active
 * - Displays transcript when available
 * - Responsive design
 */
export function CaptionPanel({ transcript, isSessionActive }: CaptionPanelProps) {
  // Directly compute whether to show transcript or placeholder
  // based on isSessionActive, no separate state needed
  const showTranscript = isSessionActive;

  return (
    <div>
      <h3 className="text-xs font-semibold text-slate-300">
        Voice output transcript
      </h3>
      {showTranscript ? (
        <p
          className="max-h-40 overflow-auto text-xs leading-relaxed text-slate-300"
        >
          {transcript}
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-slate-500">
          Replies spoken by voice Mako (24 kHz PCM) appear here during a live session.
        </p>
      )}
    </div>
  );
}