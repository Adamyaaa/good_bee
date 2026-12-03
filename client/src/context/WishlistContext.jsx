import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { GoodBeeApi } from '../services/api';

const WishlistContext = createContext();
const STORAGE_KEY = 'goodbee_wishlist';

function readStoredIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }) {
  const { user, token } = useAuth();
  const [wishlistIds, setWishlistIds] = useState(readStoredIds);
  const [allProducts, setAllProducts] = useState(() => GoodBeeApi.getInitialProductsSync());
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds]);

  useEffect(() => {
    const refreshCatalog = () => {
      setAllProducts(GoodBeeApi.getInitialProductsSync());
    };
    window.addEventListener('goodbee_catalog_updated', refreshCatalog);
    return () => window.removeEventListener('goodbee_catalog_updated', refreshCatalog);
  }, []);

  // Merge guest wishlist with server account wishlist when logged in
  useEffect(() => {
    if (!token || !user?.id) return;
    let active = true;
    const localIds = readStoredIds();

    fetch('/api/v1/auth/wishlist', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const serverIds = Array.isArray(data.productIds) ? data.productIds : [];
        const merged = [...new Set([...localIds, ...serverIds])];
        setWishlistIds(merged);
        if (merged.length > serverIds.length) {
          fetch('/api/v1/auth/wishlist', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ productIds: merged })
          }).catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user?.id, token]);

  const isWishlisted = (productOrId) => {
    const id = typeof productOrId === 'object' ? productOrId?.id : productOrId;
    return Boolean(id && wishlistIds.includes(id));
  };

  const toggleWishlist = (productOrId) => {
    const id = typeof productOrId === 'object' ? productOrId?.id : productOrId;
    if (!id) return false;

    const currentlySaved = wishlistIds.includes(id);
    const nextIds = currentlySaved
      ? wishlistIds.filter((item) => item !== id)
      : [id, ...wishlistIds];

    setWishlistIds(nextIds);

    if (token) {
      fetch('/api/v1/auth/wishlist/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ productId: id })
      }).catch(() => {});
    }

    return !currentlySaved;
  };

  const removeFromWishlist = (productId) => {
    if (!productId || !wishlistIds.includes(productId)) return;
    const nextIds = wishlistIds.filter((id) => id !== productId);
    setWishlistIds(nextIds);
    if (token) {
      fetch('/api/v1/auth/wishlist', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ productIds: nextIds })
      }).catch(() => {});
    }
  };

  const clearWishlist = () => {
    setWishlistIds([]);
    if (token) {
      fetch('/api/v1/auth/wishlist', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ productIds: [] })
      }).catch(() => {});
    }
  };

  const wishlistProducts = useMemo(() => {
    return wishlistIds
      .map((id) => allProducts.find((p) => p.id === id))
      .filter(Boolean);
  }, [wishlistIds, allProducts]);

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistProducts,
        wishlistCount: wishlistIds.length,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
        isWishlistOpen,
        setIsWishlistOpen
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);
