export type ToastVariant = 'spinner' | 'done' | 'error';

export interface ToastState {
  visible: boolean;
  title: string;
  message?: string;
  variant: ToastVariant;
}

export interface ToggleSettings {
  brightness: boolean;
  volume: boolean;
  rotate: boolean;
  fullscreen: boolean;
  lock: boolean;
}

export const DEFAULT_TOGGLE_SETTINGS: ToggleSettings = {
  brightness: true,
  volume: true,
  rotate: true,
  fullscreen: true,
  lock: true,
};
