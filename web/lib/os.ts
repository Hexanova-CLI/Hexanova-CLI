export type Os = 'macos' | 'windows' | 'linux';

/** The visitor's system, or null on a phone, where there is nothing to install. Browser only. */
export function detectOs(): Os | null {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|Android/i.test(ua)) return null;
  if (/Windows/i.test(ua)) return 'windows';
  if (/Mac/i.test(ua)) return 'macos';
  return /Linux|X11/i.test(ua) ? 'linux' : null;
}
