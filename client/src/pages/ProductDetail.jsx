import React, { useState, useEffect } from 'react';
import ProductDetailPage from './ProductDetailPage';

export default function ProductDetail({ productSlug, onBack, onSelectProduct, onInstantBuy }) {
  const [productData, setProductData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!productSlug) return;
    setLoading(true);
    fetch(`/api/v1/products/${productSlug}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.product) {
          setProductData(data.product);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load product detail', err);
        setLoading(false);
      });
  }, [productSlug]);

  if (loading) {
    return (
      <div className="pt-28 sm:pt-36 pb-20 max-w-7xl mx-auto px-4 text-center">
        <div className="w-12 h-12 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-xs text-brand-muted tracking-widest uppercase">Loading Product Details...</p>
      </div>
    );
  }

  if (!productData) {
    return (
      <div className="pt-28 sm:pt-36 pb-20 max-w-7xl mx-auto px-4 text-center space-y-4">
        <h2 className="font-serif text-2xl text-brand-charcoal">Product not found</h2>
        <button
          onClick={onBack}
          className="px-6 py-2.5 bg-brand-charcoal text-brand-ivory text-xs font-semibold uppercase tracking-wider rounded-full hover:bg-brand-gold-dark transition-colors"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  return (
    <ProductDetailPage
      product={productData}
      onBack={onBack}
      onInstantBuy={onInstantBuy}
      onSelectProduct={onSelectProduct}
    />
  );
}
