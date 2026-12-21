'use client';

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';

type SessionState =
  | 'idle'
  | 'ready'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'executing'
  | 'paused'
  | 'error'
  | 'stopped';

interface SessionStateValue {
  state: SessionState;
  isReady: boolean;
  isRunning: boolean;
  isPaused: boolean;
  hasError: boolean;
  errorMessage?: string;
  progress: number;
  onStateChange: (state: SessionState, metadata?: object) => void;
  transition: (nextState: SessionState, metadata?: object) => void;
  setError: (message: string) => void;
  clearError: () => void;
  reset: () => void;
}

const SessionStateContext = createContext<SessionStateValue | undefined>(undefined);

const VALID_TRANSITIONS: Record<SessionState, SessionState[]> = {
  idle: ['ready', 'error'],
  ready: ['idle', 'listening', 'error'],
  listening: ['thinking', 'paused', 'stopped', 'error'],
  thinking: ['speaking', 'listening', 'paused', 'stopped', 'error'],
  speaking: ['executing', 'listening', 'paused', 'stopped', 'error'],
  executing: ['listening', 'paused', 'stopped', 'error'],
  paused: ['listening', 'stopped', 'error'],
  error: ['idle', 'ready'],
  stopped: ['idle', 'ready'],
};

const RUNNING_STATES: SessionState[] = ['listening', 'thinking', 'speaking', 'executing'];

export function useSessionState(): SessionStateValue {
  const context = useContext(SessionStateContext);
  if (!context) {
    throw new Error('useSessionState must be used within a SessionStateProvider.');
  }
  return context;
}

export function SessionStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [progress, setProgress] = useState(0);

  const onStateChange = useCallback((nextState: SessionState, metadata?: object) => {
    console.info(`Session state changed: ${nextState}`, metadata || '');
  }, []);

  const transition = useCallback(
    (nextState: SessionState, metadata?: object) => {
      if (nextState === state || !VALID_TRANSITIONS[state].includes(nextState)) return;

      setState(nextState);
      if (nextState === 'error') {
        setErrorMessage('An unexpected session error occurred.');
      } else if (state === 'error') {
        setErrorMessage(undefined);
      }

      if (nextState === 'executing') {
        setProgress((current) => Math.min(100, current + 10));
      } else if (nextState === 'idle' || nextState === 'stopped') {
        setProgress(0);
      }

      onStateChange(nextState, metadata);
    },
    [onStateChange, state]
  );

  const setError = useCallback((message: string) => {
    setErrorMessage(message);
    setState('error');
  }, []);

  const clearError = useCallback(() => {
    setErrorMessage(undefined);
    setProgress(0);
    setState('idle');
  }, []);

  const reset = useCallback(() => {
    setErrorMessage(undefined);
    setProgress(0);
    setState('idle');
  }, []);

  return (
    <SessionStateContext.Provider
      value={{
        state,
        isReady: state === 'ready',
        isRunning: RUNNING_STATES.includes(state),
        isPaused: state === 'paused',
        hasError: state === 'error',
        errorMessage,
        progress,
        onStateChange,
        transition,
        setError,
        clearError,
        reset,
      }}
    >
      {children}
    </SessionStateContext.Provider>
  );
}

export function useSessionTransition() {
  const {
    state,
    isReady,
    isRunning,
    isPaused,
    hasError,
    errorMessage,
    progress,
    transition,
    setError,
  } = useSessionState();

  const startSession = useCallback(() => {
    transition('ready');
  }, [transition]);

  const beginSession = useCallback(() => {
    if (isReady) transition('listening');
  }, [isReady, transition]);

  const pauseSession = useCallback(() => {
    if (isRunning && !isPaused) transition('paused');
  }, [isPaused, isRunning, transition]);

  const resumeSession = useCallback(() => {
    if (isPaused) transition('listening');
  }, [isPaused, transition]);

  const stopSession = useCallback(() => {
    if (state !== 'stopped' && state !== 'idle') transition('stopped');
  }, [state, transition]);

  const errorSession = useCallback(
    (message: string) => setError(message),
    [setError]
  );

  return {
    state,
    isReady,
    isRunning,
    isPaused,
    hasError,
    errorMessage,
    progress,
    startSession,
    beginSession,
    pauseSession,
    resumeSession,
    stopSession,
    errorSession,
  };
}
