export type NativePermissionState = 'allowed' | 'not-allowed' | 'unknown';

export type SystemPermissionId =
  | 'accessibility'
  | 'screen-recording'
  | 'microphone'
  | 'automation';

export interface NativePermissionStatuses {
  accessibility: NativePermissionState;
  'screen-recording': NativePermissionState;
  microphone: NativePermissionState;
  automation: NativePermissionState;
}

interface ScreenOperatorDesktopBridge {
  getPermissionStatuses: (
    checkAutomation: boolean
  ) => Promise<NativePermissionStatuses>;
  requestSystemPermission: (
    permission: SystemPermissionId
  ) => Promise<NativePermissionStatuses>;
}

declare global {
  interface Window {
    screenOperator?: ScreenOperatorDesktopBridge;
  }
}

export const UNKNOWN_PERMISSION_STATUSES: NativePermissionStatuses = {
  accessibility: 'unknown',
  'screen-recording': 'unknown',
  microphone: 'unknown',
  automation: 'unknown',
};
