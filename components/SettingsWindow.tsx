'use client';

import { useCallback, useState } from 'react';
import { useFirebaseAuth } from './FirebaseProvider';
import { useSessionState } from '@/components/SessionStateContext';
import { ToggleSwitch } from './ToggleSwitch';

type SettingsSection = 'general' | 'computer' | 'browser' | 'voice-captions' | 'privacy';

interface SettingsState {
  // GENERAL
  launchAtLogin: boolean;
  startMinimized: boolean;
  rememberOrbPosition: boolean;
  
  // COMPUTER
  accessibilityStatus: boolean;
  screenRecordingStatus: boolean;
  automationStatus: boolean;
  
  // BROWSER
  browserSelection: string;
  browserConnectionStatus: string;
  
  // VOICE & CAPTIONS
  microphoneSelection: string;
  voiceSettings: {
    model: string;
    voiceName: string;
    speed: number;
    volume: number;
  };
  captionToggle: boolean;
  
  // PRIVACY
  screenAccessInfo: string;
  microphoneAccessInfo: string;
  privacyPreferences: string;
}

interface SettingsSectionConfig {
  key: SettingsSection;
  title: string;
  icon: string;
}

const SECTIONS: SettingsSectionConfig[] = [
  { key: 'general', title: 'General', icon: 'Gear' },
  { key: 'computer', title: 'Computer', icon: 'Desktop' },
  { key: 'browser', title: 'Browser', icon: 'Globe' },
  { key: 'voice-captions', title: 'Voice & Captions', icon: 'Mic' },
  { key: 'privacy', title: 'Privacy', icon: 'Lock' },
];

const SECTION_CONTENTS: Record<SettingsSection, React.ReactNode> = {
  general: (
    <div className="space-y-6">
      <label className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-200">Launch at login</span>
        <ToggleSwitch
          checked={false}
          onChange={() => {}}
        />
      </label>
      <label className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-200">Start minimized</span>
        <ToggleSwitch
          checked={false}
          onChange={() => {}}
        />
      </label>
      <label className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-200">Remember orb position</span>
        <ToggleSwitch
          checked={false}
          onChange={() => {}}
        />
      </label>
    </div>
  ),
  computer: (
    <div className="space-y-6">
      <label className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-200">Accessibility</span>
        <ToggleSwitch
          checked={false}
          onChange={() => {}}
        />
      </label>
      <label className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-200">Screen Recording</span>
        <ToggleSwitch
          checked={false}
          onChange={() => {}}
        />
      </label>
      <label className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-200">Automation</span>
        <ToggleSwitch
          checked={false}
          onChange={() => {}}
        />
      </label>
    </div>
  ),
  browser: (
    <div className="space-y-6">
      <label className="flex items-center gap-3">
        <span className="text-sm font-medium text-slate-200">Browser</span>
        <span className="text-xs text-slate-500 capitalize">Chrome</span>
      </label>
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-400">Connection:</span>
        <span className="font-medium text-slate-200" id="browser-status">Disconnected</span>
      </div>
      <button
        onClick={() => {}}
        className="px-3 py-1 rounded bg-white/[0.1] text-sm text-slate-300 hover:bg-white/[0.2] transition-colors"
        aria-label="Reconnect browser"
      >
        Reconnect
      </button>
    </div>
  ),
  'voice-captions': (
    <div className="space-y-6">
      <label className="flex items-center gap-3">
        <span className="text-sm font-medium text-slate-200">Microphone</span>
        <span className="text-xs text-slate-500">Default microphone</span>
      </label>
      <label className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-200">Voice</span>
        <span className="font-mono text-slate-300">Mako</span>
      </label>
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-400">Model:</span>
        <span className="font-mono text-slate-300">models/gemini-live-1</span>
      </div>
      <label className="flex items-center gap-3">
        <span className="text-sm font-medium text-slate-200">Caption toggle</span>
        <ToggleSwitch
          checked={false}
          onChange={() => {}}
        />
      </label>
    </div>
  ),
  privacy: (
    <div className="space-y-6">
      <div className="p-3 rounded bg-white/[0.05] border border-white/[0.1]">
        <p className="text-sm text-slate-400">
          <span className="font-medium">Screen access:</span> This application requires screen recording permissions to capture and display your screen. Without this permission, the operator cannot visualize your display.
        </p>
      </div>
      <div className="p-3 rounded bg-white/[0.05] border border-white/[0.1]">
        <p className="text-sm text-slate-400">
          <span className="font-medium">Microphone access:</span> This application requires microphone permissions to capture and process audio input. Without this permission, voice commands cannot be processed.
        </p>
      </div>
      <div className="p-3 rounded bg-white/[0.05] border border-white/[0.1]">
        <p className="text-sm text-slate-400">
          <span className="font-medium">Privacy preferences:</span> Data is collected locally and not shared without explicit consent. Review permissions in your system settings.
        </p>
      </div>
    </div>
  ),
};

export function SettingsWindow() {
  const { user, authReady, authError, signingIn, signIn, signOut } = useFirebaseAuth();
  const { state, isReady, isRunning, isPaused, hasError, errorMessage, progress } = useSessionState();
  
  // Initialize settings state
  const initialState: SettingsState = {
    // GENERAL
    launchAtLogin: false,
    startMinimized: false,
    rememberOrbPosition: true,
    
    // COMPUTER
    accessibilityStatus: false,
    screenRecordingStatus: false,
    automationStatus: false,
    
    // BROWSER
    browserSelection: 'Chrome',
    browserConnectionStatus: 'Disconnected',
    
    // VOICE & CAPTIONS
    microphoneSelection: 'Default microphone',
    voiceSettings: {
      model: 'models/gemini-live-1',
      voiceName: 'Mako',
      speed: 1,
      volume: 1,
    },
    captionToggle: false,
    
    // PRIVACY
    screenAccessInfo: 'Camera and screen recording permissions required',
    microphoneAccessInfo: 'Microphone permissions required',
    privacyPreferences: 'Local-only data collection',
  };
  
  const [settings, setSettings] = useState<SettingsState>(initialState);
  
  const switchSection = useCallback((section: SettingsSection) => {
    // Handle section switching - could animate or just update state
    console.log('Switching to section:', section);
  }, []);
  
  const handleSave = useCallback(() => {
    // Handle saving settings - preserve during current session
    console.log('Saving settings:', settings);
  }, [settings]);
  
  const handleCancel = useCallback(() => {
    // Handle cancel - revert to last saved
    console.log('Cancelling settings');
  }, []);
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div
        className="w-full max-w-2xl rounded-2xl border border-white/[0.1] bg-[#13161c] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <h2 className="text-base font-semibold text-white">
            {SECTIONS[0].title} Settings
          </h2>
          <button
            onClick={() => {}}
            aria-label="Close settings"
            className="p-2 rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {/* Section tabs */}
        <div className="flex border-b border-white/[0.08]">
          {SECTIONS.map((section) => (
            <button
              key={section.key}
              onClick={() => switchSection(section.key)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${isReady ? 'text-white' : 'text-slate-400'} ${section.key === 'general' ? 'text-white border-b-2 border-blue-500' : 'border-b-transparent'}`}
            >
              {section.title}
            </button>
          ))}
        </div>
        
        {/* Section content */}
        <div className="p-6">{SECTION_CONTENTS.general}</div>
        
        <div className="p-6 hidden" id="computer-section">{SECTION_CONTENTS.computer}</div>
        <div className="p-6 hidden" id="browser-section">{SECTION_CONTENTS.browser}</div>
        <div className="p-6 hidden" id="voice-captions-section">
          {SECTION_CONTENTS['voice-captions']}
        </div>
        <div className="p-6 hidden" id="privacy-section">{SECTION_CONTENTS.privacy}</div>
        
        <div className="flex justify-end border-t border-white/[0.08] px-6 py-3.5">
          <button
            onClick={handleCancel}
            className="min-h-[40px] rounded-lg bg-[#13161c] px-5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-[#1b1f27]"
            aria-label="Cancel"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="min-h-[40px] rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
            aria-label="Save settings"
          >
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}