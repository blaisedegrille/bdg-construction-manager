/** Validates the configured API URL and reduces it to a bare origin. */
export function parseApiOrigin(value: string | undefined): string {
  const url = new URL(value || 'http://localhost:3000');
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Unsupported API URL: ${url.href}`);
  }
  return url.origin;
}

export function buildCsp(apiOrigin: string, devServerUrl?: string): string {
  // Vite's dev server needs inline scripts (React Refresh) and a websocket (HMR).
  const devScript = devServerUrl ? " 'unsafe-inline'" : '';
  const devConnect = devServerUrl ? ` ${new URL(devServerUrl).origin.replace(/^http/, 'ws')}` : '';
  return [
    "default-src 'none'",
    `script-src 'self'${devScript}`,
    // Emotion (MUI) injects <style> elements at runtime.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src 'self' ${apiOrigin}${devConnect}`,
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}
