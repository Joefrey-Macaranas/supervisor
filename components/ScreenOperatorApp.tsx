'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  CircleHelp,
  LayoutDashboard,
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
import type { WindowBounds } from '@/lib/safety';
import type { ActionLogEntry } from '@/lib/tools';

type WorkspaceView = 'setup' | 'operator' | 'activity' | 'helper';

const INITIAL_PERMISSIONS: SetupPermission[] = [
  {
    id: 'accessibility',
    title: 'Accessibility',
    description: 'Let the local helper click, type, and scroll in apps.',
    status: 'not-allowed',
    isRequired: true,
  },
  {
    id: 'screen-recording',
    title: 'Screen Recording',
    description: 'Allow your browser to share the screen you choose.',
    status: 'not-allowed',
    isRequired: true,
  },
  {
    id: 'automation',
    title: 'Automation',
    description: 'Let the local helper switch apps and control windows.',
    status: 'not-allowed',
    isRequired: true,
  },
  {
    id: 'microphone',
    title: 'Microphone',
    description: 'Use voice commands during an operator session.',
    status: 'not-allowed',
    isRequired: false,
  },
  {
    id: 'browser-access',
    title: 'Browser access',
    description: 'Choose a browser when you need to work with web forms.',
    status: 'not-allowed',
    isRequired: false,
  },
  {
    id: 'live-captions',
    title: 'Live captions',
    description: 'Show speech transcripts while a session is active.',
    status: 'not-allowed',
    isRequired: false,
  },
];

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  icon: LucideIcon;
}> = [
  { id: 'setup', label: 'Setup', icon: ShieldCheck },
  { id: 'operator', label: 'Operator', icon: LayoutDashboard },
  { id: 'activity', label: 'Activity log', icon: Activity },
  { id: 'helper', label: 'Local helper', icon: Wrench },
];

const VIEW_TITLES: Record<WorkspaceView, string> = {
  setup: 'Setup',
  operator: 'Operator',
  activity: 'Activity log',
  helper: 'Local helper',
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
  const [permissions, setPermissions] = useState(INITIAL_PERMISSIONS);
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [actionLog, setActionLog] = useState<ActionLogEntry[]>([]);
  const [helperUrl, setHelperUrl] = useState('ws://127.0.0.1:8765');
  const [helperToken, setHelperToken] = useState('');
  const [helperStatus, setHelperStatus] = useState<HelperStatus>('disconnected');
  const [helperMessage, setHelperMessage] = useState<string>();
  const [screenBounds, setScreenBounds] = useState<WindowBounds | null>(null);
  const helperClient = useRef<LocalHelperClient | null>(null);

  const requiredPermissionsAllowed = permissions
    .filter((permission) => permission.isRequired)
    .every((permission) => permission.status === 'allowed');

  useEffect(() => {
    return () => helperClient.current?.disconnect();
  }, []);

  const togglePermission = (permissionId: string) => {
    setPermissions((current) =>
      current.map((permission) =>
        permission.id === permissionId
          ? {
              ...permission,
              status: permission.status === 'allowed' ? 'not-allowed' : 'allowed',
            }
          : permission
      )
    );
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
            onPermissionToggle={togglePermission}
            allAllowed={requiredPermissionsAllowed}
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
          <section className="mx-auto w-full max-w-6xl" aria-labelledby="helper-title">
            <div className="mb-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
                Desktop connection
              </p>
              <h1 id="helper-title" className="text-2xl font-semibold text-white">
                Local macOS helper
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Pair the browser with the helper running on this Mac.
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0f1217]">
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
    }
  };

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-[#0B0D12] text-[#F5F6FA]">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.08] bg-[#10131a] lg:flex">
        <div className="flex h-[72px] items-center gap-3 border-b border-white/[0.08] px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#1a140b] shadow-lg shadow-amber-950/30">
            <MonitorUp className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">Screen Operator</p>
            <p className="text-[11px] text-slate-500">Supervised desktop control</p>
          </div>
        </div>

        <div className="px-3 pt-6">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">
            Workspace
          </p>
          <nav aria-label="Main navigation" className="space-y-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveView(id)}
                  className={`flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors ${
                    active
                      ? 'bg-amber-500/[0.12] font-medium text-amber-200'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                  {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/[0.08] p-4">
          <div className="rounded-xl border border-white/[0.08] bg-[#0c0e12] p-3">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  helperStatus === 'connected' ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
              <span className="text-xs font-medium text-slate-300">
                Helper {helperStatus === 'connected' ? 'connected' : 'not connected'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('helper')}
              className="mt-2 text-xs text-amber-300 transition-colors hover:text-amber-200"
            >
              {helperStatus === 'connected' ? 'Manage connection' : 'Pair local helper'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="mt-3 flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-slate-200"
          >
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            Settings
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[68px] items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0f1217] px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="lg:hidden">
              <MonitorUp className="h-5 w-5 text-amber-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">{VIEW_TITLES[activeView]}</p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                {activeView === 'setup'
                  ? 'Prepare your workspace for a supervised session'
                  : 'Screen Operator workspace'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <SessionStateBadge state={state} />
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <nav
          aria-label="Mobile navigation"
          className="flex gap-1 overflow-x-auto border-b border-white/[0.08] bg-[#10131a] px-3 py-2 lg:hidden"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={activeView === id ? 'page' : undefined}
              onClick={() => setActiveView(id)}
              className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-medium ${
                activeView === id
                  ? 'bg-amber-500/[0.12] text-amber-200'
                  : 'text-slate-400 hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>

        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {renderView()}
        </main>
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
