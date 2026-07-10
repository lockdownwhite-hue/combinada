export interface ArcadeAccessibilitySettings {
  readonly reducedMotion: boolean;
}

const STORAGE_KEY = "combinada.accessibility";

let cachedSettings: ArcadeAccessibilitySettings | null = null;

export function getAccessibilitySettings(): ArcadeAccessibilitySettings {
  if (cachedSettings) {
    return cachedSettings;
  }

  const fallback = prefersReducedMotion();
  const stored = readStoredSettings();

  cachedSettings = {
    reducedMotion: stored?.reducedMotion ?? fallback
  };

  return cachedSettings;
}

export function isReducedMotionEnabled(): boolean {
  return getAccessibilitySettings().reducedMotion;
}

export function toggleReducedMotion(): ArcadeAccessibilitySettings {
  return setAccessibilitySettings({
    reducedMotion: !getAccessibilitySettings().reducedMotion
  });
}

export function setAccessibilitySettings(
  settings: Partial<ArcadeAccessibilitySettings>
): ArcadeAccessibilitySettings {
  cachedSettings = {
    ...getAccessibilitySettings(),
    ...settings
  };
  writeStoredSettings(cachedSettings);

  return cachedSettings;
}

function prefersReducedMotion(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readStoredSettings(): Partial<ArcadeAccessibilitySettings> | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<ArcadeAccessibilitySettings>;

    return typeof parsed.reducedMotion === "boolean" ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredSettings(settings: ArcadeAccessibilitySettings): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Local storage can be disabled in private windows; gameplay should continue.
  }
}
