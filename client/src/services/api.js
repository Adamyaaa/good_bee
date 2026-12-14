import QRCode from 'qrcode';

// Rich seed data for resilient offline/Netlify preview & 0ms instant startup
import { INITIAL_PRODUCTS } from '../data/productsData.js';
import { evaluatePincodeLocal } from '../data/storePolicies.js';
import { resolveMediaUrl } from '../utils/mediaUrl.js';
export { INITIAL_PRODUCTS };

function normalizeProductMedia(p) {
  if (!p) return p;
  return {
    ...p,
    image: resolveMediaUrl(p.image),
    gallery: Array.isArray(p.gallery) ? p.gallery.map(resolveMediaUrl) : p.image ? [resolveMediaUrl(p.image)] : [],
    fieldPhotos: Array.isArray(p.fieldPhotos) ? p.fieldPhotos.map(resolveMediaUrl) : [],
    fieldVideos: Array.isArray(p.fieldVideos) ? p.fieldVideos.map(resolveMediaUrl) : [],
    processingUnitPhotos: Array.isArray(p.processingUnitPhotos)
      ? p.processingUnitPhotos.map(resolveMediaUrl)
      : []
  };
}

const CATALOG_CACHE_KEY = 'goodbee_catalog_cache_v1';

let liveProductsCache = null;
let liveCatalogPromise = null;

function readPersistedCatalog() {
  if (liveProductsCache && liveProductsCache.length > 0) {
    return liveProductsCache;
  }
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(CATALOG_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          liveProductsCache = parsed;
          return parsed;
        }
      }
    } catch {}
  }
  return INITIAL_PRODUCTS;
}

function writePersistedCatalog(list) {
  if (!Array.isArray(list) || list.length === 0) return;
  liveProductsCache = list;
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(list));
    } catch {}
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('goodbee_catalog_updated', (e) => {
    if (e?.detail?.source !== 'live-sync') {
      liveProductsCache = null;
    }
  });
  window.addEventListener('goodbee_media_config_updated', () => {
    window.dispatchEvent(new CustomEvent('goodbee_catalog_updated', { detail: { source: 'media-config' } }));
  });
}

function filterCatalogList(sourceList, params = {}) {
  let list = [...(sourceList || [])].map(normalizeProductMedia);
  if (params.category && params.category !== 'All') {
    list = list.filter((p) => p.category?.toLowerCase() === params.category.toLowerCase());
  }
  if (params.concern && params.concern !== 'All') {
    const q = params.concern.toLowerCase();
    list = list.filter(
      (p) =>
        p.concerns?.some((c) => c.toLowerCase() === q || c.toLowerCase().includes(q) || q.includes(c.toLowerCase())) ||
        p.category?.toLowerCase() === q
    );
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    list = list.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.subtitle?.toLowerCase().includes(q) ||
        p.ingredients?.some((ing) => ing.toLowerCase().includes(q))
    );
  }
  return list;
}

function loadLiveCatalogInBackground() {
  if (liveCatalogPromise) return liveCatalogPromise;
  if (typeof fetch !== 'function') return Promise.resolve(INITIAL_PRODUCTS);

  liveCatalogPromise = fetch('/api/v1/products')
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const fetched = Array.isArray(data.products) ? data.products : [];
      if (fetched.length > 0) {
        writePersistedCatalog(fetched);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('goodbee_catalog_updated', { detail: { source: 'live-sync' } }));
        }
      }
      return fetched;
    })
    .finally(() => {
      liveCatalogPromise = null;
    });

  return liveCatalogPromise;
}

export class GoodBeeApi {
  /**
   * Synchronous zero-latency catalog read (localStorage cache -> bundled canonical catalog).
   * Eliminates skeleton screen delays on app launch while background sync refreshes live inventory.
   */
  static getInitialProductsSync(params = {}) {
    return filterCatalogList(readPersistedCatalog(), params);
  }

  /**
   * Non-blocking warm-up ping invoked during the 0.75s splash screen.
   */
  static warmUp() {
    if (typeof fetch !== 'function') return;
    if (import.meta.env && import.meta.env.VITE_OFFLINE_DEMO === 'true') return;
    loadLiveCatalogInBackground().catch(() => {});
  }

  static async fetchProducts(params = {}) {
    if (import.meta.env && import.meta.env.VITE_OFFLINE_DEMO === 'true') {
      return filterCatalogList(INITIAL_PRODUCTS, params);
    }

    const immediate = readPersistedCatalog();
    if (immediate && immediate.length > 0 && !params.forceRefresh) {
      // Stale-while-revalidate: refresh quietly in background without delaying UI render
      loadLiveCatalogInBackground().catch(() => {});
      return filterCatalogList(immediate, params);
    }

    const liveFetch = loadLiveCatalogInBackground();
    try {
      const liveList = await Promise.race([
        liveFetch,
        new Promise((_, reject) => setTimeout(() => reject(new Error('Catalog cold-start timeout')), 1200))
      ]);
      if (liveList && liveList.length > 0) {
        return filterCatalogList(liveList, params);
      }
    } catch {
      liveFetch.catch(() => {});
    }

    return filterCatalogList(INITIAL_PRODUCTS, params);
  }

  static async lookupPincodeDetails(rawPincode) {
    const cleanPin = String(rawPincode || '').replace(/\D/g, '').slice(0, 6);
    const localFallback = evaluatePincodeLocal(cleanPin);
    if (!localFallback.valid) return localFallback;

    let city = localFallback.city;
    let state = localFallback.state;

    // Enrich district/state via PostalPincode API if reachable, bounded by a short timeout
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 3000) : null;
      const [postalRes, serverRes] = await Promise.allSettled([
        fetch(`https://api.postalpincode.in/pincode/${cleanPin}`, controller ? { signal: controller.signal } : undefined),
        fetch(`/api/v1/config/pincode/${cleanPin}`, controller ? { signal: controller.signal } : undefined)
      ]);
      if (timer) clearTimeout(timer);

      let serverData = null;
      if (serverRes.status === 'fulfilled' && serverRes.value.ok) {
        serverData = await serverRes.value.json().catch(() => null);
      }

      if (postalRes.status === 'fulfilled' && postalRes.value.ok) {
        const pData = await postalRes.value.json().catch(() => null);
        if (Array.isArray(pData) && pData[0]?.Status === 'Success' && pData[0]?.PostOffice?.length > 0) {
          const po = pData[0].PostOffice[0];
          city = po.District || po.Block || city;
          state = po.State || state;
        }
      }

      if (serverData && serverData.valid) {
        return {
          ...serverData,
          city: city !== 'Your Area' ? city : serverData.city,
          state: state !== 'India' ? state : serverData.state
        };
      }
    } catch {}

    return evaluatePincodeLocal(cleanPin, { city, state });
  }

  static async generateClientDynamicQr(orderId, amount) {
    const vpa = 'goodbee.official@okaxis';
    const payeeName = 'GOOD BEE Skincare Laboratory';
    const note = `Good Bee Order ${orderId}`;
    const upiIntentString = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(
      payeeName
    )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}&tr=${encodeURIComponent(orderId)}`;

    const qrDataUrl = await QRCode.toDataURL(upiIntentString, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 400,
      color: {
        dark: '#1A1918',
        light: '#FAF7F2'
      }
    });

    return {
      orderId,
      amount,
      vpa,
      payeeName,
      upiIntentString,
      qrDataUrl
    };
  }

  static async fetchProductReviews(productId) {
    const res = await fetch(`/api/v1/products/${productId}/reviews`);
    if (res.ok) {
      const data = await res.json();
      return data.reviews || [];
    }
    return [];
  }

  static async submitProductReview(productId, reviewData, token) {
    const res = await fetch(`/api/v1/products/${productId}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(reviewData)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit review');
    }
    return data;
  }
}
