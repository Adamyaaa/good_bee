import QRCode from 'qrcode';

// Rich seed data for resilient offline/Netlify preview
import { INITIAL_PRODUCTS } from '../data/productsData.js';
export { INITIAL_PRODUCTS };

export class GoodBeeApi {
  static async fetchProducts(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`/api/v1/products${query ? '?' + query : ''}`);
    if (res.ok) {
      const data = await res.json();
      return data.products || [];
    }

    if (import.meta.env && import.meta.env.VITE_OFFLINE_DEMO === 'true') {
      let list = [...INITIAL_PRODUCTS];
      if (params.category && params.category !== 'All') {
        list = list.filter((p) => p.category.toLowerCase() === params.category.toLowerCase());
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
            p.title.toLowerCase().includes(q) ||
            p.subtitle.toLowerCase().includes(q) ||
            p.ingredients.some((ing) => ing.toLowerCase().includes(q))
        );
      }
      return list;
    }

    throw new Error('Failed to load products from Good Bee API');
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
