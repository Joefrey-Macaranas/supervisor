'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Activity,
  CheckCircle2,
  CircleHelp,
  Globe,
  Laptop,
  Mic,
  MonitorUp,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Square,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { ActionLogPanel } from '@/components/ActionLogPanel';
import { HelperPanel } from '@/components/HelperPanel';
import { SessionStateProvider, useSessionState } from '@/components/SessionStateContext';
import { SettingsModal, type OperatorSettings } from '@/components/SettingsModal';
import { SetupWindow, type SetupPermission } from '@/components/SetupWindow';
import {
  LocalHelperClient,
  type HelperStatus,
} from '@/lib/helperClient';
import {
  UNKNOWN_PERMISSION_STATUSES,
  type NativePermissionStatuses,
  type SystemPermissionId,
} from '@/lib/nativePermissions';
import type { WindowBounds } from '@/lib/safety';
import type { ActionLogEntry } from '@/lib/tools';

type WorkspaceView = 'setup' | 'operator' | 'activity' | 'helper' | 'voice' | 'privacy';

const INITIAL_PERMISSIONS: SetupPermission[] = [
  {
    id: 'accessibility',
    title: 'Accessibility',
    description: 'Click, type and scroll in apps.',
    status: 'unknown',
    isRequired: true,
  },
  {
    id: 'screen-recording',
    title: 'Screen Recording',
    description: 'See the screen you share.',
    status: 'unknown',
    isRequired: true,
  },
  {
    id: 'microphone',
    title: 'Microphone',
    description: 'Hear your voice commands.',
    status: 'unknown',
    isRequired: false,
  },
  {
    id: 'automation',
    title: 'Automation',
    description: 'Switch apps and control windows.',
    status: 'unknown',
    isRequired: true,
  },
  {
    id: 'browser-access',
    title: 'Browser access',
    description: 'Work with tabs and web forms.',
    status: 'not-allowed',
    isRequired: true,
  },
  {
    id: 'live-captions',
    title: 'Live captions',
    description: 'Show live speech transcripts while a session is active.',
    status: 'not-allowed',
    isRequired: false,
  },
];

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  icon: LucideIcon;
}> = [
  { id: 'setup', label: 'Setup', icon: Settings2 },
  { id: 'operator', label: 'Computer', icon: Laptop },
  { id: 'helper', label: 'Browser', icon: Globe },
  { id: 'voice', label: 'Voice & captions', icon: Mic },
  { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
];

const VIEW_TITLES: Record<WorkspaceView, string> = {
  setup: 'Set up your Mac',
  operator: 'Computer',
  activity: 'Activity log',
  helper: 'Browser',
  voice: 'Voice & captions',
  privacy: 'Privacy',
};

const SYSTEM_SETTINGS_LINKS: Record<SystemPermissionId, string> = {
  accessibility:
    'x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility',
  'screen-recording':
    'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture',
  microphone:
    'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone',
  automation:
    'x-apple.systempreferences:com.apple.preference.security?Privacy_Automation',
};

const INITIAL_SETTINGS: OperatorSettings = {
  fps: 1,
  maxActions: 50,
  confirmEveryAction: true,
  targetAppName: '',
  model: 'models/gemini-live-1',
};

function SessionStateBadge({ state }: { state: string }) {
  const isReady = state === 'ready';
  const isActive = ['listening', 'thinking', 'speaking', 'executing'].includes(state);

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
        isActive
          ? 'border-emerald-500/25 bg-emerald-500/[0.08] text-emerald-300'
          : isReady
            ? 'border-amber-500/25 bg-amber-500/[0.08] text-amber-300'
            : 'border-white/[0.1] bg-white/[0.04] text-slate-400'
      }`}
      aria-live="polite"
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive ? 'bg-emerald-400' : isReady ? 'bg-amber-400' : 'bg-slate-500'
        }`}
      />
      {state.charAt(0).toUpperCase() + state.slice(1)}
    </span>
  );
}

export function ScreenOperatorApp() {
  return (
    <SessionStateProvider>
      <OperatorWorkspace />
    </SessionStateProvider>
  );
}

function OperatorWorkspace() {
  const { state, transition } = useSessionState();
  const [activeView, setActiveView] = useState<WorkspaceView>('setup');
  const [nativePermissions, setNativePermissions] = useState<NativePermissionStatuses>(
    UNKNOWN_PERMISSION_STATUSES
  );
  const [automationProbeRequested, setAutomationProbeRequested] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [permissionMessage, setPermissionMessage] = useState<string>();
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [actionLog, setActionLog] = useState<ActionLogEntry[]>([]);
  const [helperUrl, setHelperUrl] = useState('ws://127.0.0.1:8765');
  const [helperToken, setHelperToken] = useState('');
  const [helperStatus, setHelperStatus] = useState<HelperStatus>('disconnected');
  const [helperMessage, setHelperMessage] = useState<string>();
  const [screenBounds, setScreenBounds] = useState<WindowBounds | null>(null);
  const helperClient = useRef<LocalHelperClient | null>(null);

  const permissions: SetupPermission[] = INITIAL_PERMISSIONS.map((permission) => {
    if (permission.id === 'browser-access') {
      return {
        ...permission,
        status: helperStatus === 'connected' ? 'allowed' : 'not-allowed',
      };
    }
    if (permission.id === 'live-captions') {
      return {
        ...permission,
        status: captionsEnabled ? 'allowed' : 'not-allowed',
      };
    }
    return { ...permission, status: nativePermissions[permission.id] };
  });

  const requiredPermissionsAllowed = permissions
    .filter((permission) => permission.isRequired)
    .every((permission) => permission.status === 'allowed');

  useEffect(() => {
    return () => helperClient.current?.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (!window.screenOperator) {
        if (active) {
          setNativePermissions(UNKNOWN_PERMISSION_STATUSES);
          setPermissionMessage(
            'Open this screen in the macOS app to verify system permissions.'
          );
        }
        return;
      }

      try {
        const status = await window.screenOperator.getPermissionStatuses(
          automationProbeRequested
        );
        if (active) {
          setNativePermissions(status);
          setPermissionMessage(undefined);
        }
      } catch (error) {
        if (active) {
          setPermissionMessage(
            error instanceof Error ? error.message : 'Could not check macOS permissions.'
          );
        }
      }
    };

    void refresh();
    window.addEventListener('focus', refresh);
    const intervalId = window.setInterval(refresh, 3000);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
      window.clearInterval(intervalId);
    };
  }, [automationProbeRequested]);

  const handlePermissionAction = async (permissionId: SetupPermission['id']) => {
    if (permissionId === 'browser-access') {
      setActiveView('helper');
      return;
    }
    if (permissionId === 'live-captions') {
      setCaptionsEnabled((enabled) => !enabled);
      return;
    }

    if (permissionId === 'automation') setAutomationProbeRequested(true);
    try {
      if (window.screenOperator) {
        const status = await window.screenOperator.requestSystemPermission(permissionId);
        setNativePermissions(status);
        setPermissionMessage(undefined);
      } else {
        window.location.assign(SYSTEM_SETTINGS_LINKS[permissionId]);
        setPermissionMessage(
          'System Settings opened. Permission status can only be verified in the macOS app.'
        );
      }
    } catch (error) {
      setPermissionMessage(
        error instanceof Error ? error.message : 'Could not open macOS System Settings.'
      );
    }
  };

  const continueToOperator = () => {
    if (!requiredPermissionsAllowed) return;
    if (state !== 'ready') transition('ready');
    setActiveView('operator');
  };

  const connectHelper = async () => {
    const client =
      helperClient.current ??
      new LocalHelperClient((status, message) => {
        setHelperStatus(status);
        setHelperMessage(message);
      });
    helperClient.current = client;

    try {
      await client.connect(helperUrl, helperToken);
      const response = await client.getScreenSize();
      if (response.ok && response.data) {
        setScreenBounds(response.data);
      } else {
        setHelperMessage(response.error || 'Connected, but screen size could not be read.');
      }
    } catch (error) {
      setHelperMessage(error instanceof Error ? error.message : 'Could not connect to the local helper.');
    }
  };

  const disconnectHelper = () => {
    helperClient.current?.disconnect();
    helperClient.current = null;
    setScreenBounds(null);
  };

  const refreshScreenSize = async () => {
    const response = await helperClient.current?.getScreenSize();
    if (response?.ok && response.data) {
      setScreenBounds(response.data);
      setHelperMessage(undefined);
    } else {
      setHelperMessage(response?.error || 'Local helper is not connected.');
    }
  };

  const exportActionLog = () => {
    const blob = new Blob([JSON.stringify(actionLog, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'screen-operator-actions.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const renderView = () => {
    switch (activeView) {
      case 'setup':
        return (
          <SetupWindow
            permissionStates={permissions}
            allAllowed={requiredPermissionsAllowed}
            captionsEnabled={captionsEnabled}
            statusMessage={permissionMessage}
            onPermissionAction={handlePermissionAction}
            onCaptionsChange={setCaptionsEnabled}
            onStartSession={continueToOperator}
          />
        );
      case 'operator':
        return (
          <OperatorPanel
            state={state}
            maxActions={settings.maxActions}
            onOpenSetup={() => setActiveView('setup')}
            onStart={() => transition('listening')}
            onPause={() => transition('paused')}
            onResume={() => transition('listening')}
            onStop={() => transition('stopped')}
            onRestart={() => transition('ready')}
          />
        );
      case 'activity':
        return (
          <section className="mx-auto w-full max-w-6xl" aria-labelledby="activity-title">
            <div className="mb-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
                Session history
              </p>
              <h1 id="activity-title" className="text-2xl font-semibold text-white">
                Activity log
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Review operator actions and their results.
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0f1217]">
              <ActionLogPanel
                entries={actionLog}
                onExportJson={exportActionLog}
                onClear={() => setActionLog([])}
              />
            </div>
          </section>
        );
      case 'helper':
        return (
          <section className="macos-page-body" aria-labelledby="helper-title">
            <div className="macos-page-card">
              <HelperPanel
                url={helperUrl}
                token={helperToken}
                status={helperStatus}
                statusMessage={helperMessage}
                screenBounds={screenBounds}
                onUrlChange={setHelperUrl}
                onTokenChange={setHelperToken}
                onConnect={() => void connectHelper()}
                onDisconnect={disconnectHelper}
                onRefreshScreenSize={() => void refreshScreenSize()}
              />
            </div>
          </section>
        );
      case 'voice':
        return (
          <section className="macos-page-body" aria-labelledby="voice-title">
            <div className="macos-page-card">
              <div className="macos-page-section-heading">
                <h2 id="voice-title">Voice &amp; captions</h2>
                <p>Manage microphone access and live transcript display.</p>
              </div>
              <div className="macos-setting-row">
                <div>
                  <h3>Microphone</h3>
                  <p>
                    {nativePermissions.microphone === 'allowed'
                      ? 'Microphone access is allowed.'
                      : nativePermissions.microphone === 'not-allowed'
                        ? 'Microphone access is not allowed.'
                        : 'Microphone access has not been verified.'}
                  </p>
                </div>
                <button
                  type="button"
                  className="macos-secondary-button"
                  onClick={() => void handlePermissionAction('microphone')}
                >
                  Open Settings
                  <MonitorUp className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="macos-setting-row">
                <div>
                  <h3>Live captions</h3>
                  <p>
                    {captionsEnabled
                      ? 'Captions are enabled for the next operator session.'
                      : 'Show speech transcripts while a session is active.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={captionsEnabled}
                  aria-label="Live captions"
                  onClick={() => setCaptionsEnabled((enabled) => !enabled)}
                  className={`setup-switch ${captionsEnabled ? 'is-on' : ''}`}
                >
                  <span />
                </button>
              </div>
            </div>
          </section>
        );
      case 'privacy':
        return (
          <section className="macos-page-body" aria-labelledby="privacy-title">
            <div className="macos-page-card">
              <div className="macos-page-section-heading">
                <h2 id="privacy-title">Privacy &amp; permissions</h2>
                <p>System access is checked from macOS and is never marked allowed by a manual toggle.</p>
              </div>
              {permissions
                .filter((permission) => permission.id !== 'live-captions')
                .map((permission) => (
                  <div className="macos-setting-row" key={permission.id}>
                    <div>
                      <h3>{permission.title}</h3>
                      <p>
                        {permission.id === 'browser-access'
                          ? helperStatus === 'connected'
                            ? 'The local helper is connected.'
                            : 'Connect the local helper to use browser and desktop controls.'
                          : permission.status === 'allowed'
                            ? 'Allowed by macOS.'
                            : permission.status === 'not-allowed'
                              ? 'Not allowed by macOS.'
                              : 'Status unavailable until checked in the macOS app.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="macos-secondary-button"
                      onClick={() => void handlePermissionAction(permission.id)}
                    >
                      {permission.id === 'browser-access' ? 'Connect' : 'Open Settings'}
                      <MonitorUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              <div className="macos-page-actions">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="macos-secondary-button"
                >
                  Capture &amp; safety settings
                </button>
              </div>
            </div>
          </section>
        );
    }
  };

  const activeSubtitle: Record<WorkspaceView, string> = {
    setup: 'Choose what Screen Operator can see and control.',
    operator: 'Review and supervise your active desktop session.',
    helper: 'Connect the local helper to control your Mac.',
    voice: 'Configure voice input and live captions.',
    privacy: 'Review and manage macOS permissions.',
    activity: 'Review recent operator actions.',
  };

  return (
    <div className="macos-desktop">
      <div className="macos-window">
        <aside className="macos-sidebar">
          <div className="macos-brand">
            <Image src="/operator-orb.png" alt="" width={48} height={48} />
            <span>Screen Operator</span>
          </div>
          <nav className="macos-navigation" aria-label="Main navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveView(id)}
                  className={`macos-nav-item ${active ? 'is-active' : ''}`}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="macos-sidebar-bottom">
            <div className="macos-helper-status">
              <span className={helperStatus === 'connected' ? 'is-connected' : ''} />
              <span>Helper {helperStatus === 'connected' ? 'connected' : 'not connected'}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('activity')}
              className={`macos-nav-item macos-utility-link ${
                activeView === 'activity' ? 'is-active' : ''
              }`}
            >
              <Activity aria-hidden="true" />
              <span>Activity log</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('helper')}
              className="macos-nav-item macos-utility-link"
            >
              <CircleHelp aria-hidden="true" />
              <span>Help</span>
            </button>
          </div>
        </aside>

        <div className="macos-main">
          {activeView === 'setup' ? (
            renderView()
          ) : (
            <>
              <header className="macos-page-header">
                <div>
                  <h1>{VIEW_TITLES[activeView]}</h1>
                  <p>{activeSubtitle[activeView]}</p>
                </div>
                <Image src="/operator-orb.png" alt="" width={112} height={112} />
              </header>
              <main className="macos-page-scroll">{renderView()}</main>
            </>
          )}
        </div>
      </div>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={setSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

function OperatorPanel({
  state,
  maxActions,
  onOpenSetup,
  onStart,
  onPause,
  onResume,
  onStop,
  onRestart,
}: {
  state: string;
  maxActions: number;
  onOpenSetup: () => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onRestart: () => void;
}) {
  const { hasError, errorMessage, progress } = useSessionState();
  const active = ['listening', 'thinking', 'speaking', 'executing'].includes(state);

  return (
    <section className="mx-auto w-full max-w-6xl" aria-labelledby="operator-title">
      <div className="mb-7">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
          Supervised control
        </p>
        <h1 id="operator-title" className="text-2xl font-semibold text-white sm:text-3xl">
          Operator workspace
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          Check setup, review the session state, and keep access under your control.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0f1217] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">Session status</h2>
                {state === 'ready' && (
                  <CheckCircle2 className="h-4 w-4 text-amber-300" aria-label="Ready" />
                )}
              </div>
              <p className="mt-1 text-sm text-slate-400">
                {state === 'idle' && 'Complete the required setup checks before continuing.'}
                {state === 'ready' && 'Setup is confirmed. Start when you are ready.'}
                {active && 'The session is active. Pause or stop it at any time.'}
                {state === 'paused' && 'The session is paused. Resume when you are ready.'}
                {state === 'stopped' && 'The session has stopped. You can return to ready.'}
                {state === 'error' && 'The session needs attention before it can continue.'}
              </p>
            </div>
            <SessionStateBadge state={state} />
          </div>

          {hasError && errorMessage && (
            <p role="alert" className="mt-4 rounded-lg border border-red-500/20 bg-red-500/[0.06] p-3 text-sm text-red-300">
              {errorMessage}
            </p>
          )}

          {state === 'idle' ? (
            <button
              type="button"
              onClick={onOpenSetup}
              className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-[#18130b] hover:bg-amber-400"
            >
              Review setup
            </button>
          ) : (
            <div className="mt-6 flex flex-wrap gap-2.5">
              {state === 'ready' && (
                <button
                  type="button"
                  onClick={onStart}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-[#18130b] hover:bg-amber-400"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Start session
                </button>
              )}
              {active && (
                <>
                  <button
                    type="button"
                    onClick={onPause}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/[0.1] bg-[#1b1f27] px-4 py-2 text-sm font-medium text-slate-200 hover:bg-[#252a34]"
                  >
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    Pause
                  </button>
                  <button
                    type="button"
                    onClick={onStop}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/[0.08] px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/[0.14]"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    Stop
                  </button>
                </>
              )}
              {state === 'paused' && (
                <>
                  <button
                    type="button"
                    onClick={onResume}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-[#18130b] hover:bg-amber-400"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={onStop}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/[0.08] px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/[0.14]"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    Stop
                  </button>
                </>
              )}
              {state === 'stopped' && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-[#18130b] hover:bg-amber-400"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Return to ready
                </button>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#0f1217] p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-300">
              <CircleHelp className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Before you begin</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Keep the helper paired and share only the screen you want the operator to see.
                Review every approval before it is carried out.
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-3 border-t border-white/[0.08] pt-4">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-500">Local helper</span>
              <span className="text-slate-300">Open Local helper to check pairing</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-500">Action limit</span>
              <span className="font-mono text-slate-300">{maxActions}</span>
            </div>
            {progress > 0 && (
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-500">Session progress</span>
                <span className="font-mono text-slate-300">{progress}%</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
