const RAZORPAY_CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let loadingPromise = null;

/**
 * Dynamically loads Razorpay's Checkout script once on demand without blocking initial page render.
 */
export function loadRazorpayCheckoutScript(timeoutMs = 15000) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout requires a browser environment.'));
  }
  if (typeof window.Razorpay === 'function') {
    return Promise.resolve(window.Razorpay);
  }
  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_CHECKOUT_SRC}"]`);
    const script = existing || document.createElement('script');
    let settled = false;

    const cleanup = () => {
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      loadingPromise = null;
      if (!existing && script.parentNode) script.parentNode.removeChild(script);
      reject(new Error('Timed out loading Razorpay Checkout. Check your network and retry.'));
    }, timeoutMs);

    const onLoad = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      if (typeof window.Razorpay === 'function') {
        resolve(window.Razorpay);
      } else {
        loadingPromise = null;
        reject(new Error('Razorpay Checkout SDK initialized unexpectedly.'));
      }
    };

    const onError = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      loadingPromise = null;
      if (!existing && script.parentNode) script.parentNode.removeChild(script);
      reject(new Error('Unable to load Razorpay Checkout script. Please check internet connectivity.'));
    };

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    if (!existing) {
      script.src = RAZORPAY_CHECKOUT_SRC;
      script.async = true;
      document.body.appendChild(script);
    }
  });

  return loadingPromise;
}
