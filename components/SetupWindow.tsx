'use client';

import {
  Accessibility,
  ArrowRight,
  ArrowUpRight,
  Captions,
  Check,
  Globe,
  Layers3,
  Mic,
  Monitor,
  type LucideIcon,
} from 'lucide-react';
import Image from 'next/image';
import type { NativePermissionState } from '@/lib/nativePermissions';

export type SetupPermissionId =
  | 'accessibility'
  | 'screen-recording'
  | 'microphone'
  | 'automation'
  | 'browser-access'
  | 'live-captions';

export interface SetupPermission {
  id: SetupPermissionId;
  title: string;
  description: string;
  status: NativePermissionState;
  isRequired: boolean;
}

interface SetupWindowProps {
  permissionStates: SetupPermission[];
  allAllowed: boolean;
  captionsEnabled: boolean;
  statusMessage?: string;
  onPermissionAction: (permissionId: SetupPermissionId) => void;
  onCaptionsChange: (enabled: boolean) => void;
  onStartSession: () => void;
}

const PERMISSION_ICONS: Record<SetupPermissionId, LucideIcon> = {
  accessibility: Accessibility,
  'screen-recording': Monitor,
  microphone: Mic,
  automation: Layers3,
  'browser-access': Globe,
  'live-captions': Captions,
};

function PermissionAction({
  permission,
  onClick,
}: {
  permission: SetupPermission;
  onClick: () => void;
}) {
  if (permission.id === 'live-captions') return null;

  const isBrowser = permission.id === 'browser-access';
  const allowed = permission.status === 'allowed';
  const label = isBrowser ? (allowed ? 'Connected' : 'Connect') : allowed ? 'Allowed' : 'Allow';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} ${permission.title}`}
      className={`setup-action ${allowed ? 'setup-action-allowed' : ''}`}
    >
      {allowed ? <Check className="h-5 w-5" aria-hidden="true" /> : null}
      {label}
      {!allowed && !isBrowser ? <ArrowUpRight className="h-4 w-4" aria-hidden="true" /> : null}
    </button>
  );
}

function PermissionRow({
  permission,
  captionsEnabled,
  onAction,
  onCaptionsChange,
}: {
  permission: SetupPermission;
  captionsEnabled: boolean;
  onAction: () => void;
  onCaptionsChange: (enabled: boolean) => void;
}) {
  const Icon = PERMISSION_ICONS[permission.id];
  const statusText =
    permission.status === 'allowed'
      ? 'Allowed'
      : permission.status === 'not-allowed'
        ? 'Not allowed'
        : permission.id === 'browser-access'
          ? 'Not connected'
          : 'Status unavailable';

  return (
    <div className="setup-permission-row">
      <span className="setup-permission-icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="setup-permission-copy">
        <div className="setup-permission-title-line">
          <h2>{permission.title}</h2>
          {permission.id !== 'live-captions' && (
            <span
              className={`setup-permission-status ${
                permission.status === 'allowed' ? 'is-allowed' : ''
              }`}
            >
              {statusText}
            </span>
          )}
        </div>
        <p>{permission.description}</p>
      </div>

      {permission.id === 'live-captions' ? (
        <button
          type="button"
          role="switch"
          aria-checked={captionsEnabled}
          aria-label="Live captions"
          onClick={() => onCaptionsChange(!captionsEnabled)}
          className={`setup-switch ${captionsEnabled ? 'is-on' : ''}`}
        >
          <span />
        </button>
      ) : (
        <PermissionAction permission={permission} onClick={onAction} />
      )}
    </div>
  );
}

export function SetupWindow({
  permissionStates,
  allAllowed,
  captionsEnabled,
  statusMessage,
  onPermissionAction,
  onCaptionsChange,
  onStartSession,
}: SetupWindowProps) {
  return (
    <section className="setup-screen" aria-labelledby="setup-title">
      <header className="setup-header">
        <div className="setup-heading">
          <h1 id="setup-title">Set up your Mac</h1>
          <p>Choose what Screen Operator can see and control.</p>
        </div>
        <Image
          className="setup-orb"
          src="/operator-orb.png"
          alt=""
          width={112}
          height={112}
        />
      </header>

      <div className="setup-permissions" aria-label="Permission settings">
        {permissionStates.map((permission) => (
          <PermissionRow
            key={permission.id}
            permission={permission}
            captionsEnabled={captionsEnabled}
            onAction={() => onPermissionAction(permission.id)}
            onCaptionsChange={onCaptionsChange}
          />
        ))}
      </div>

      <footer className="setup-footer">
        <div className="setup-readiness" aria-live="polite">
          <span className={`setup-readiness-dot ${allAllowed ? 'is-ready' : ''}`} />
          <div>
            <span>{allAllowed ? 'Ready to start' : 'Setup incomplete'}</span>
            {statusMessage && <small>{statusMessage}</small>}
          </div>
        </div>
        <button
          type="button"
          onClick={onStartSession}
          disabled={!allAllowed}
          className="setup-start-button"
        >
          Start session
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </footer>
    </section>
  );
}
