'use client';

import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Globe,
  Mic,
  MonitorUp,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

export interface SetupPermission {
  id: string;
  title: string;
  description: string;
  status: 'allowed' | 'not-allowed';
  isRequired: boolean;
}

interface SetupWindowProps {
  permissionStates: SetupPermission[];
  onPermissionToggle: (permissionId: string) => void;
  allAllowed: boolean;
  onStartSession: () => void;
}

const PERMISSION_ICONS: Record<string, LucideIcon> = {
  accessibility: Settings,
  'screen-recording': MonitorUp,
  automation: ShieldCheck,
  microphone: Mic,
  'browser-access': Globe,
  'live-captions': CheckCircle2,
};

function PermissionCard({
  permission,
  onToggle,
  compact = false,
}: {
  permission: SetupPermission;
  onToggle: () => void;
  compact?: boolean;
}) {
  const Icon = PERMISSION_ICONS[permission.id] ?? ShieldCheck;
  const confirmed = permission.status === 'allowed';

  return (
    <article
      className={`flex flex-col justify-between rounded-xl border transition-colors ${
        compact ? 'min-h-28 p-3' : 'min-h-32 p-4'
      } ${
        confirmed
          ? 'border-amber-500/30 bg-amber-500/[0.06]'
          : 'border-white/[0.08] bg-[#12151D]'
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            confirmed ? 'bg-amber-500/15 text-amber-300' : 'bg-white/[0.05] text-slate-400'
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-100">{permission.title}</h3>
            <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              {permission.isRequired ? 'Required' : 'Optional'}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{permission.description}</p>
        </div>
      </div>

      <div className={`${compact ? 'mt-3' : 'mt-4'} flex items-center justify-between gap-3`}>
        <span className={`inline-flex items-center gap-1.5 text-xs ${
          confirmed ? 'text-amber-300' : 'text-slate-500'
        }`}>
          {confirmed ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Circle className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {confirmed ? 'Confirmed by you' : 'Needs confirmation'}
        </span>
        <button
          type="button"
          aria-pressed={confirmed}
          onClick={onToggle}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            confirmed
              ? 'border border-white/[0.1] text-slate-300 hover:bg-white/[0.06]'
              : 'bg-[#252a34] text-slate-100 hover:bg-[#303744]'
          }`}
        >
          {confirmed ? 'Undo' : 'I enabled this'}
        </button>
      </div>
    </article>
  );
}

export function SetupWindow({
  permissionStates,
  onPermissionToggle,
  allAllowed,
  onStartSession,
}: SetupWindowProps) {
  const systemPermissions = permissionStates.filter((permission) =>
    ['accessibility', 'screen-recording', 'automation'].includes(permission.id)
  );
  const optionalPermissions = permissionStates.filter(
    (permission) => !['accessibility', 'screen-recording', 'automation'].includes(permission.id)
  );
  const requiredCount = permissionStates.filter((permission) => permission.isRequired).length;
  const confirmedCount = permissionStates.filter(
    (permission) => permission.isRequired && permission.status === 'allowed'
  ).length;

  return (
    <section className="mx-auto w-full max-w-6xl" aria-labelledby="setup-title">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
            First launch
          </p>
          <h1 id="setup-title" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Set up your Mac
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            Review the access Screen Operator needs before sharing a screen or controlling apps.
          </p>
        </div>

        <div className="min-w-48 rounded-xl border border-white/[0.08] bg-[#12151D] px-4 py-3">
          <div className="flex items-center justify-between gap-4 text-xs">
            <span className="text-slate-400">Required checks</span>
            <span className="font-mono font-medium text-slate-200">
              {confirmedCount} / {requiredCount}
            </span>
          </div>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.08]"
            role="progressbar"
            aria-label="Required setup checks"
            aria-valuemin={0}
            aria-valuemax={requiredCount}
            aria-valuenow={confirmedCount}
          >
            <div
              className="h-full rounded-full bg-amber-400 transition-all"
              style={{ width: `${requiredCount ? (confirmedCount / requiredCount) * 100 : 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-slate-300">
          This page cannot grant or inspect macOS permissions. Enable each required permission in
          System Settings, then confirm it here. Screen sharing will also ask for browser access
          when you start sharing.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.8fr)]">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0f1217] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white">System access</h2>
            <p className="mt-1 text-xs text-slate-500">
              Required to see and safely operate your desktop.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {systemPermissions.map((permission) => (
              <PermissionCard
                key={permission.id}
                permission={permission}
                onToggle={() => onPermissionToggle(permission.id)}
              />
            ))}
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
            Find these under System Settings → Privacy &amp; Security. Accessibility and Automation
            are granted to the local helper; Screen Recording is granted to your browser.
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#0f1217] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white">Optional features</h2>
            <p className="mt-1 text-xs text-slate-500">
              Enable only the capabilities you plan to use.
            </p>
          </div>
          <div className="grid gap-2">
            {optionalPermissions.map((permission) => (
              <PermissionCard
                key={permission.id}
                permission={permission}
                onToggle={() => onPermissionToggle(permission.id)}
                compact
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#12151D] p-5 sm:flex-row sm:items-center sm:px-6">
        <p className="max-w-xl text-xs leading-relaxed text-slate-400">
          {allAllowed
            ? 'Required checks are confirmed. You can continue to the operator workspace.'
            : 'Confirm the three required system checks to continue. Optional features can be enabled later.'}
        </p>
        <button
          type="button"
          onClick={onStartSession}
          disabled={!allAllowed}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-[#18130b] transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-[#252a34] disabled:text-slate-500"
        >
          Continue to operator
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
