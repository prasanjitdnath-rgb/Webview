/**
 * Clean-room configuration for the WebView Media Shell clone.
 * Point DEFAULT_URL at a web application you own or are authorized to embed.
 */
export const APP_CONFIG = {
  appName: 'MediaShell',
  appVersion: '1.0.0',
  defaultUrl: 'https://example.com',
  userAgentSuffix: ' /MediaShell v1.0',
  overlayAutoHideMs: 4000,
  splashDurationMs: 1800,
  toastDurationMs: 2800,
  storageKeys: {
    toggles: 'toggles',
  },
} as const;
