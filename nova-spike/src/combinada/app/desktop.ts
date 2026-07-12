const MOTION_STORAGE_KEY = 'combinada.reduced-motion.v2';

export interface ClipboardPort {
  writeText(text: string): Promise<void>;
}

export interface PreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export async function copyText(
  text: string,
  clipboard: ClipboardPort | null | undefined,
  fallback: (text: string) => boolean,
): Promise<boolean> {
  if (clipboard) {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      // WebView2 and browsers may reject clipboard access without permission.
    }
  }
  return fallback(text);
}

export function loadMotionPreference(systemPreference: boolean, storage?: PreferenceStorage): boolean {
  try {
    const stored = storage?.getItem(MOTION_STORAGE_KEY);
    if (stored === 'true') return true;
    if (stored === 'false') return false;
  } catch {
    // Settings are optional when storage is unavailable.
  }
  return systemPreference;
}

export function saveMotionPreference(value: boolean, storage?: PreferenceStorage): void {
  try {
    storage?.setItem(MOTION_STORAGE_KEY, String(value));
  } catch {
    // Settings are optional when storage is unavailable.
  }
}
