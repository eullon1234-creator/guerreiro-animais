/**
 * Configurações de Desempenho, Áudio e Controles Mobile — Guerreiro Animais Beta 4.0
 */

const SETTINGS_KEY = 'guerreiro_animais_settings_v1';

export function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches ||
      ('ontouchstart' in window && window.innerWidth <= 1024) ||
      window.innerWidth <= 920
  );
}

export function getDefaultSettings() {
  const mobile = isMobileViewport();
  return {
    graphics: mobile ? 'medium' : 'high',
    autoJump: true,
    touchSensitivity: 1.0,
    haptics: true,
    showFps: false,
    fastBattleCamera: false,
    soundVolume: 1.0,
    musicEnabled: true
  };
}

let cachedSettings = null;

export function loadSettings() {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      cachedSettings = defaults;
      return { ...defaults };
    }
    const parsed = JSON.parse(raw);
    cachedSettings = { ...defaults, ...(parsed || {}) };
    return { ...cachedSettings };
  } catch {
    cachedSettings = defaults;
    return { ...defaults };
  }
}

export function saveSettings(settings) {
  cachedSettings = { ...getDefaultSettings(), ...(settings || {}) };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(cachedSettings));
  } catch {
    // ignore storage quota error
  }
  return { ...cachedSettings };
}

export function vibrate(pattern = 18) {
  try {
    const s = cachedSettings || loadSettings();
    if (!s.haptics) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore
  }
}
