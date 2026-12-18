/**
 * Global fetch router for `/api/v1/*` requests.
 * Routes API traffic to `VITE_API_URL` (or Render production fallback on non-local hosts)
 * with automatic cold-start retry handling, without bundling offline demo data.
 */
export function installApiFetchRouter() {
  if (typeof window === 'undefined') return;

  const originalFetch = window.fetch.bind(window);
  const rawEnvApiUrl =
    import.meta.env && import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.trim().replace(/\/+$/, '') : '';
  const isPlaceholderApiUrl = !rawEnvApiUrl || /your-render-app-name|<your-render-service>|example\.com/i.test(rawEnvApiUrl);
  const envApiUrl = isPlaceholderApiUrl ? '' : rawEnvApiUrl;
  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const configuredApiBase = envApiUrl || (!isLocalHost ? 'https://goodbee-api.onrender.com' : '');

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function fetchWithColdStartRetry(targetUrl, init) {
    const retryDelays = [2000, 4000, 6000, 8000];
    let lastError = null;

    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      let timeoutId = null;
      try {
        let fetchInit = init;
        if (!init?.signal && typeof AbortController !== 'undefined') {
          const controller = new AbortController();
          timeoutId = setTimeout(() => controller.abort(), 35000);
          fetchInit = { ...init, signal: controller.signal };
        }
        const response = await originalFetch(targetUrl, fetchInit);
        if (![502, 503, 504].includes(response.status) || attempt === retryDelays.length) {
          return response;
        }
      } catch (err) {
        lastError = err;
        if (attempt === retryDelays.length) break;
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('goodbee_server_waking', { detail: { attempt: attempt + 1 } }));
      }
      await sleep(retryDelays[attempt]);
    }

    throw lastError || new Error('Unable to reach Good Bee server');
  }

  window.fetch = async function (input, init = {}) {
    const rawUrl = typeof input === 'string' ? input : input && input.url ? input.url : '';

    if (rawUrl && (rawUrl.startsWith('/api/v1') || rawUrl.includes('/api/v1'))) {
      const targetUrl =
        configuredApiBase && !rawUrl.startsWith('http')
          ? `${configuredApiBase}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`
          : input;

      return fetchWithColdStartRetry(targetUrl, init);
    }

    return originalFetch(input, init);
  };
}
