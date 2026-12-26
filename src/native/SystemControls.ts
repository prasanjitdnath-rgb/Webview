import {NativeModules} from 'react-native';

interface SystemControlsNative {
  getBrightness(): Promise<number>;
  setBrightness(level: number): void;
  getVolume(): Promise<number>;
  setVolume(level: number): void;
  lockToLandscape(): void;
  lockToPortrait(): void;
  setFullscreen(enabled: boolean): void;
}

const native: SystemControlsNative | undefined = NativeModules.SystemControls;

export const SystemControls: SystemControlsNative = {
  getBrightness: () => (native ? native.getBrightness() : Promise.resolve(0.7)),
  setBrightness: level => {
    native?.setBrightness(Math.max(0.01, Math.min(1, level)));
  },
  getVolume: () => (native ? native.getVolume() : Promise.resolve(0.5)),
  setVolume: level => {
    native?.setVolume(Math.max(0, Math.min(1, level)));
  },
  lockToLandscape: () => {
    native?.lockToLandscape();
  },
  lockToPortrait: () => {
    native?.lockToPortrait();
  },
  setFullscreen: enabled => {
    native?.setFullscreen(enabled);
  },
};
