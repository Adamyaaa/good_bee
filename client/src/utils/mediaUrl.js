const MEDIA_BASE_STORAGE_KEY = 'goodbee_media_base_url';

let runtimeMediaBaseUrl = (() => {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_MEDIA_BASE_URL
      ? String(import.meta.env.VITE_MEDIA_BASE_URL).trim().replace(/\/+$/, '')
      : '';
  if (envUrl) return envUrl;
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      return (localStorage.getItem(MEDIA_BASE_STORAGE_KEY) || '').trim().replace(/\/+$/, '');
    } catch {}
  }
  return '';
})();

export function getMediaBaseUrl() {
  return runtimeMediaBaseUrl;
}

export function setRuntimeMediaBaseUrl(url) {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_MEDIA_BASE_URL
      ? String(import.meta.env.VITE_MEDIA_BASE_URL).trim().replace(/\/+$/, '')
      : '';
  const clean = envUrl || String(url || '').trim().replace(/\/+$/, '');
  if (clean && clean !== runtimeMediaBaseUrl) {
    runtimeMediaBaseUrl = clean;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(MEDIA_BASE_STORAGE_KEY, clean);
      } catch {}
      window.dispatchEvent(new CustomEvent('goodbee_media_config_updated', { detail: { publicBaseUrl: clean } }));
    }
  }
}

export function resolveMediaUrl(pathOrUrl = '') {
  const raw = String(pathOrUrl || '').trim();
  if (!raw) return '';
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;

  const base = getMediaBaseUrl();
  if (!base) return raw;

  if (
    raw.startsWith('/product_media/') ||
    raw.startsWith('/assets/') ||
    raw.startsWith('/reels/') ||
    raw.startsWith('/cms/')
  ) {
    return `${base}/public${raw}`;
  }
  if (raw.startsWith('/public/')) {
    return `${base}${raw}`;
  }
  return raw;
}
