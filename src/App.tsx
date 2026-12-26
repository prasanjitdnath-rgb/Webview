import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import DeviceInfo from 'react-native-device-info';
import Orientation, {OrientationType} from 'react-native-orientation-locker';
import SystemSetting from 'react-native-system-setting';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {WebView, WebViewMessageEvent} from 'react-native-webview';
import {ControlsModal} from './components/ControlsModal';
import {CustomIOSSlider} from './components/CustomIOSSlider';
import {ErrorView} from './components/ErrorView';
import {OfflineView} from './components/OfflineView';
import {SplashScreen} from './components/SplashScreen';
import {ToastBanner} from './components/ToastBanner';
import {APP_CONFIG} from './config';
import {COLORS} from './theme';
import {DEFAULT_TOGGLE_SETTINGS, ToastState, ToastVariant, ToggleSettings} from './types';

export default function App() {
  const webViewRef = useRef<WebView<{}> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [showSplash, setShowSplash] = useState(true);
  const [isConnected, setIsConnected] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userAgent, setUserAgent] = useState<string | undefined>(undefined);

  const [controlsVisible, setControlsVisible] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [unlockPromptVisible, setUnlockPromptVisible] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const [brightness, setBrightness] = useState(0.7);
  const [volume, setVolume] = useState(0.5);
  const [toggles, setToggles] = useState<ToggleSettings>(DEFAULT_TOGGLE_SETTINGS);

  const [toast, setToast] = useState<ToastState>({
    visible: false,
    title: '',
    variant: 'done',
  });

  const showToast = useCallback(
    (title: string, message: string | undefined, variant: ToastVariant = 'done') => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({visible: true, title, message, variant});
      if (variant !== 'spinner') {
        toastTimerRef.current = setTimeout(() => {
          setToast(prev => ({...prev, visible: false}));
        }, APP_CONFIG.toastDurationMs);
      }
    },
    [],
  );

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const resetHideTimer = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => {
      setControlsVisible(false);
      setUnlockPromptVisible(false);
    }, APP_CONFIG.overlayAutoHideMs);
  }, [clearHideTimer]);

  // Fetch device UA and append shell identifier
  useEffect(() => {
    let mounted = true;
    DeviceInfo.getUserAgent()
      .then(ua => {
        if (mounted) {
          setUserAgent(`${ua}${APP_CONFIG.userAgentSuffix}`);
        }
      })
      .catch(() => {
        if (mounted) {
          setUserAgent(`Mozilla/5.0${APP_CONFIG.userAgentSuffix}`);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Load persisted overlay toggles
  useEffect(() => {
    AsyncStorage.getItem(APP_CONFIG.storageKeys.toggles)
      .then(raw => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ToggleSettings>;
          setToggles({...DEFAULT_TOGGLE_SETTINGS, ...parsed});
        }
      })
      .catch(() => {});
  }, []);

  // Read initial brightness and volume
  useEffect(() => {
    SystemSetting.getAppBrightness()
      .then(level => {
        if (typeof level === 'number' && !Number.isNaN(level) && level >= 0) {
          setBrightness(Math.max(0, Math.min(1, level)));
        }
      })
      .catch(() => {});
    SystemSetting.getVolume()
      .then(vol => {
        if (typeof vol === 'number' && !Number.isNaN(vol)) {
          setVolume(Math.max(0, Math.min(1, vol)));
        }
      })
      .catch(() => {});

    const volumeListener = SystemSetting.addVolumeListener(data => {
      if (data && typeof data.value === 'number') {
        setVolume(Math.max(0, Math.min(1, data.value)));
      }
    });

    return () => {
      SystemSetting.removeVolumeListener(volumeListener);
    };
  }, []);

  // Network reachability listener
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsConnected(online);
    });
    return () => unsubscribe();
  }, []);

  // Orientation change listener
  useEffect(() => {
    const handleOrientationChange = (orientation: OrientationType) => {
      const landscape =
        orientation === 'LANDSCAPE-LEFT' || orientation === 'LANDSCAPE-RIGHT';
      setIsLandscape(landscape);
    };
    Orientation.addOrientationListener(handleOrientationChange);
    return () => {
      Orientation.removeOrientationListener(handleOrientationChange);
    };
  }, []);

  // Android hardware back button -> invoke optional page hook `window.pressfromAPP()`
  useEffect(() => {
    const backAction = () => {
      if (modalVisible) {
        setModalVisible(false);
        return true;
      }
      if (isLocked) {
        setUnlockPromptVisible(true);
        resetHideTimer();
        return true;
      }
      webViewRef.current?.injectJavaScript(`
        if (typeof pressfromAPP === 'function') {
          pressfromAPP();
        }
        true;
      `);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => sub.remove();
  }, [isLocked, modalVisible, resetHideTimer]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearHideTimer();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearHideTimer]);

  const handleBrightnessChange = useCallback((value: number) => {
    setBrightness(value);
    SystemSetting.setAppBrightness(value);
    resetHideTimer();
  }, [resetHideTimer]);

  const handleVolumeChange = useCallback((value: number) => {
    setVolume(value);
    SystemSetting.setVolume(value, {showUI: false});
    resetHideTimer();
  }, [resetHideTimer]);

  const handleScreenTouch = useCallback(() => {
    if (isLocked) {
      setUnlockPromptVisible(true);
      resetHideTimer();
      return;
    }
    setControlsVisible(prev => {
      const next = !prev;
      if (next) {
        resetHideTimer();
      } else {
        clearHideTimer();
      }
      return next;
    });
  }, [clearHideTimer, isLocked, resetHideTimer]);

  const handleToggleRotate = useCallback(() => {
    if (isLandscape) {
      Orientation.lockToPortrait();
      setIsLandscape(false);
    } else {
      Orientation.lockToLandscape();
      setIsLandscape(true);
    }
    resetHideTimer();
  }, [isLandscape, resetHideTimer]);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen(prev => !prev);
    resetHideTimer();
  }, [resetHideTimer]);

  const handleLock = useCallback(() => {
    setIsLocked(true);
    setControlsVisible(false);
    setUnlockPromptVisible(true);
    resetHideTimer();
  }, [resetHideTimer]);

  const handleUnlock = useCallback(() => {
    setIsLocked(false);
    setUnlockPromptVisible(false);
    setControlsVisible(true);
    resetHideTimer();
  }, [resetHideTimer]);

  const toggleButton = useCallback(
    async (key: keyof ToggleSettings) => {
      const next: ToggleSettings = {...toggles, [key]: !toggles[key]};
      setToggles(next);
      try {
        await AsyncStorage.setItem(APP_CONFIG.storageKeys.toggles, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
    },
    [toggles],
  );

  const handleWebViewMessage = useCallback(
    (event: WebViewMessageEvent) => {
      const raw = event.nativeEvent.data;
      if (raw === 'rotate_landscape') {
        Orientation.lockToLandscape();
        setIsLandscape(true);
        return;
      }
      if (raw === 'rotate_portrait') {
        Orientation.lockToPortrait();
        setIsLandscape(false);
        return;
      }
      if (raw.startsWith('downloadStart=')) {
        const target = raw.slice('downloadStart='.length).trim();
        if (target.startsWith('https://') || target.startsWith('http://')) {
          showToast('Download Starting', 'Opening link in your browser.', 'done');
          Linking.openURL(target).catch(() => {
            showToast('Download Error', 'Could not open download link.', 'error');
          });
        } else {
          showToast('Download Error', 'No valid download URL provided.', 'error');
        }
      }
    },
    [showToast],
  );

  const handleRetry = useCallback(() => {
    setHasError(false);
    setLoading(true);
    NetInfo.fetch().then(state => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsConnected(online);
      if (online) {
        webViewRef.current?.reload();
      }
    });
  }, []);

  const renderIconButton = (
    iconName: string,
    onPress: () => void,
    active = false,
  ) => (
    <TouchableOpacity
      style={[
        styles.iconButton,
        active ? styles.iconButtonActive : styles.iconButtonDefault,
      ]}
      onPress={onPress}
      activeOpacity={0.75}>
      <MaterialIcons
        name={iconName}
        size={22}
        color={active ? COLORS.backgroundBlack : COLORS.textWhite}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.root}>
      <StatusBar hidden={isFullscreen || isLandscape} backgroundColor={COLORS.backgroundBlack} />

      {!isConnected ? (
        <OfflineView onRetry={handleRetry} />
      ) : hasError ? (
        <ErrorView onRetry={handleRetry} />
      ) : (
        <View style={styles.webViewContainer}>
          <WebView<{}>
            ref={webViewRef}
            source={{uri: APP_CONFIG.defaultUrl}}
            userAgent={userAgent}
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            javaScriptEnabled
            domStorageEnabled
            allowsFullscreenVideo
            mediaPlaybackRequiresUserAction={false}
            onMessage={handleWebViewMessage}
            onLoadStart={() => {
              setLoading(true);
              setHasError(false);
            }}
            onLoadEnd={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setHasError(true);
            }}
            style={styles.webView}
          />

          {loading ? (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color={COLORS.accentRed} />
            </View>
          ) : null}

          {/* Invisible edge handle to summon floating controls */}
          {!isLocked && !controlsVisible ? (
            <Pressable style={styles.edgeTrigger} onPress={handleScreenTouch} />
          ) : null}

          {/* Locked touch-blocker */}
          {isLocked ? (
            <Pressable style={styles.lockOverlay} onPress={handleScreenTouch}>
              {unlockPromptVisible ? (
                <TouchableOpacity style={styles.unlockButton} onPress={handleUnlock}>
                  <MaterialIcons name="lock-open" size={22} color={COLORS.textWhite} />
                  <Text style={styles.unlockText}>Tap to Unlock</Text>
                </TouchableOpacity>
              ) : null}
            </Pressable>
          ) : null}

          {/* Floating quick-controls overlay */}
          {controlsVisible && !isLocked ? (
            <View style={styles.controlsOverlay} pointerEvents="box-none">
              <Pressable style={StyleSheet.absoluteFill} onPress={handleScreenTouch} />

              <View style={styles.topBar} pointerEvents="box-none">
                {renderIconButton('tune', () => {
                  clearHideTimer();
                  setModalVisible(true);
                })}
                <View style={styles.topRightActions}>
                  {renderIconButton('cast', () =>
                    showToast('Cast', 'Cast option available soon.', 'error'),
                  )}
                  {toggles.rotate ? renderIconButton('screen-rotation', handleToggleRotate, isLandscape) : null}
                  {toggles.fullscreen
                    ? renderIconButton(
                        isFullscreen ? 'fullscreen-exit' : 'fullscreen',
                        handleToggleFullscreen,
                        isFullscreen,
                      )
                    : null}
                  {toggles.lock ? renderIconButton('lock-outline', handleLock) : null}
                </View>
              </View>

              <View style={styles.sideSliders} pointerEvents="box-none">
                {toggles.brightness ? (
                  <CustomIOSSlider
                    value={brightness}
                    onValueChange={handleBrightnessChange}
                    icon={<MaterialIcons name="brightness-high" size={18} color={COLORS.textWhite} />}
                  />
                ) : (
                  <View />
                )}
                {toggles.volume ? (
                  <CustomIOSSlider
                    value={volume}
                    onValueChange={handleVolumeChange}
                    icon={<MaterialIcons name="volume-up" size={18} color={COLORS.textWhite} />}
                  />
                ) : (
                  <View />
                )}
              </View>
            </View>
          ) : null}
        </View>
      )}

      <ControlsModal
        visible={modalVisible}
        toggles={toggles}
        onToggle={toggleButton}
        onClose={() => {
          setModalVisible(false);
          resetHideTimer();
        }}
      />

      <ToastBanner toast={toast} />

      {showSplash ? <SplashScreen onFinish={() => setShowSplash(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.backgroundBlack,
  },
  webViewContainer: {
    flex: 1,
    backgroundColor: COLORS.backgroundBlack,
  },
  webView: {
    flex: 1,
    backgroundColor: COLORS.backgroundBlack,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backdropMedium,
  },
  edgeTrigger: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    zIndex: 20,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceOverlay,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  unlockText: {
    color: COLORS.textWhite,
    fontSize: 14,
    fontWeight: '600',
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 40,
    justifyContent: 'space-between',
    padding: 18,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  iconButtonDefault: {
    backgroundColor: COLORS.buttonDark,
    borderColor: COLORS.glassBorder,
  },
  iconButtonActive: {
    backgroundColor: COLORS.textWhite,
    borderColor: COLORS.buttonBorder,
  },
  sideSliders: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
});
