import React, { useState } from 'react';
import { Star, ShoppingBag, Eye, Check, Heart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { CRAFT_TAG_BY_CATEGORY } from '../../data/productsData';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export default function ProductCard({ product, onViewDetails, onBuyNow, idx = 0 }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [isAdded, setIsAdded] = useState(false);

  const wishlisted = isWishlisted(product.id);

  const effectiveMrp =
    product.mrp && product.mrp > product.price
      ? product.mrp
      : Math.round(product.price * 1.25);

  const discountPercent = Math.round(((effectiveMrp - product.price) / effectiveMrp) * 100);

  const inspirationBadge =
    product.badge ||
    (idx % 3 === 0
      ? 'Bestseller'
      : idx % 3 === 1
      ? 'Small Batch'
      : '100% Natural');

  const craftLabel = CRAFT_TAG_BY_CATEGORY[product.category] || '100% Natural • Lab Stabilized';
  const shortVolume = product.volume ? product.volume.split('/')[0].trim() : '';

  const handleAddToCart = (e) => {
    e.stopPropagation();
    const added = addToCart(product, 1, true);
    if (added !== false) {
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 1600);
    }
  };

  const handleBuyNow = (e) => {
    e.stopPropagation();
    if (onBuyNow) {
      onBuyNow(product, 1);
      return;
    }
    addToCart(product, 1, false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('goodbee_instant_buy', { detail: { product, quantity: 1, skipAdd: true } }));
    }
  };

  const handleToggleWishlist = (e) => {
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <article
      onClick={() => onViewDetails && onViewDetails(product)}
      className="group relative bg-white rounded-2xl border border-brand-gold/25 overflow-hidden shadow-xs hover:shadow-xl hover:border-[#5B0868]/35 transition-all duration-300 flex flex-col justify-between cursor-pointer"
    >
      {/* Clean Studio Product Image Stage */}
      <div className="relative aspect-[4/4.2] overflow-hidden bg-[#FAF7F2]">
        <img
          src={resolveMediaUrl(product.image)}
          alt={product.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = resolveMediaUrl('/product_media/frankincense-essential-oil.jpg');
          }}
        />

        {/* Single Minimal Soft Pill Top-Left */}
        <div className="absolute top-2.5 left-2.5 z-10">
          <span className="px-2.5 py-0.5 text-[10px] font-semibold tracking-wide bg-white/95 backdrop-blur-xs text-[#1A1918] rounded-full border border-brand-gold/30 shadow-xs">
            {inspirationBadge}
          </span>
        </div>

        {/* Top-Right Wishlist Heart */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
          className={`absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full flex items-center justify-center border transition-all shadow-2xs cursor-pointer active:scale-90 ${
            wishlisted
              ? 'bg-rose-50 border-rose-200 text-rose-600'
              : 'bg-white/90 border-brand-gold/30 text-gray-500 hover:text-[#5B0868] hover:border-[#5B0868]/40 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>

        {/* Accessible Quick View Pill on Hover or Focus-Within */}
        <div className="absolute inset-x-0 bottom-2.5 flex justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity pointer-events-none z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails && onViewDetails(product);
            }}
            className="pointer-events-auto px-3 py-1 rounded-full bg-white/95 text-[#1A1918] text-[11px] font-semibold shadow-sm border border-brand-gold/30 hover:bg-purple-50 hover:text-[#5B0868] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Quick View</span>
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1.5">
          {/* Rating or Craft Method + Net Volume */}
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#635F59]">
            {product.reviewsCount && product.reviewsCount > 0 && product.rating ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#1A1918]">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 flex-shrink-0" />
                <span>{Number(product.rating).toFixed(1)}</span>
                <span className="text-gray-400 font-normal">({product.reviewsCount})</span>
              </span>
            ) : (
              <span className="text-[#5B0868] font-medium truncate">
                {craftLabel}
              </span>
            )}
            {shortVolume && (
              <span className="text-[10px] font-medium text-gray-500 flex-shrink-0">
                {shortVolume}
              </span>
            )}
          </div>

          <h3 className="font-serif text-[14px] sm:text-[15px] font-semibold text-[#1A1918] leading-snug group-hover:text-[#5B0868] transition-colors line-clamp-2 min-h-[2.45rem]">
            {product.title}
          </h3>
        </div>

        {/* Clean Price Row + Harmonious Actions */}
        <div className="pt-2 border-t border-brand-gold/15 space-y-2.5">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-serif text-[15px] sm:text-base font-bold text-[#1A1918]">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {effectiveMrp > product.price && (
              <>
                <span className="text-[11px] text-gray-400 line-through">
                  ₹{effectiveMrp.toLocaleString('en-IN')}
                </span>
                {discountPercent > 0 && (
                  <span className="text-[11px] font-semibold text-[#5B0868] ml-auto">
                    {discountPercent}% off
                  </span>
                )}
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              className={`px-2 py-2 rounded-xl text-[11px] font-semibold transition-all duration-200 inline-flex items-center justify-center gap-1.5 cursor-pointer border ${
                isAdded
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-[#FAF7F2] hover:bg-purple-50 text-[#5B0868] border-purple-200 active:scale-95'
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Add</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              className="px-2 py-2 rounded-xl text-[11px] font-semibold bg-[#5B0868] hover:bg-[#480653] text-white shadow-2xs active:scale-95 transition-all duration-200 inline-flex items-center justify-center cursor-pointer"
            >
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
