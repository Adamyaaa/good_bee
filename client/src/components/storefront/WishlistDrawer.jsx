import React from 'react';
import { X, Heart, ShoppingBag, Zap, Trash2, ArrowRight } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { useCart } from '../../context/CartContext';

export default function WishlistDrawer({ onBuyNow, onViewProduct }) {
  const {
    wishlistProducts,
    wishlistCount,
    isWishlistOpen,
    setIsWishlistOpen,
    removeFromWishlist
  } = useWishlist();
  const { addToCart } = useCart();

  if (!isWishlistOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-brand-charcoal/50 backdrop-blur-sm"
        onClick={() => setIsWishlistOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-md w-full bg-brand-ivory shadow-2xl border-l border-brand-gold/30 flex flex-col justify-between animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-brand-gold/20 flex items-center justify-between bg-brand-cream/40">
          <div className="flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-[#5B0868] fill-[#5B0868]" />
            <h2 className="font-serif text-xl font-medium text-brand-charcoal">
              My Wishlist ({wishlistCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsWishlistOpen(false)}
            className="p-1.5 text-brand-charcoal hover:text-[#5B0868] rounded-full hover:bg-brand-sand/30 transition-colors cursor-pointer"
            aria-label="Close wishlist"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5">
          {wishlistProducts.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-purple-50 border border-purple-200 flex items-center justify-center text-[#5B0868]">
                <Heart className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-lg text-brand-charcoal">Your Wishlist is Empty</h3>
                <p className="text-xs text-brand-muted max-w-xs mx-auto">
                  Tap the heart icon on any Good Bee formulation to save your favorite soaps, oils, and mists for later.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsWishlistOpen(false)}
                className="px-6 py-2.5 bg-[#5B0868] text-white rounded-full text-xs font-bold uppercase tracking-wider hover:bg-[#480653] transition-colors cursor-pointer"
              >
                Explore Formulations
              </button>
            </div>
          ) : (
            wishlistProducts.map((product) => (
              <div
                key={product.id}
                className="flex gap-3.5 bg-white p-3.5 rounded-2xl border border-brand-gold/25 shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsWishlistOpen(false);
                    onViewProduct?.(product);
                  }}
                  className="w-20 h-20 rounded-xl bg-[#FAF7F2] border border-brand-gold/20 overflow-hidden flex-shrink-0 cursor-pointer"
                >
                  <img
                    src={resolveMediaUrl(product.image)}
                    alt={product.title}
                    className="w-full h-full object-contain p-1"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = resolveMediaUrl('/product_media/frankincense-essential-oil.jpg');
                    }}
                  />
                </button>

                <div className="flex-1 min-w-0 flex flex-col justify-between space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsWishlistOpen(false);
                          onViewProduct?.(product);
                        }}
                        className="font-serif text-sm font-semibold text-brand-charcoal hover:text-[#5B0868] text-left line-clamp-2 cursor-pointer"
                      >
                        {product.title}
                      </button>
                      <span className="text-[10px] text-brand-muted block">
                        {product.volume || product.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(product.id)}
                      className="text-gray-400 hover:text-rose-600 transition-colors p-1 cursor-pointer"
                      title="Remove from Wishlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm font-bold text-[#1A1918]">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(product, 1);
                          setIsWishlistOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-[#FAF7F2] hover:bg-purple-50 text-[10px] font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1 cursor-pointer"
                      >
                        <ShoppingBag className="w-3 h-3 text-[#5B0868]" />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsWishlistOpen(false);
                          onBuyNow?.(product, 1);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#5B0868] hover:bg-[#480653] text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                      >
                        <Zap className="w-3 h-3 text-amber-300" />
                        <span>Buy</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {wishlistProducts.length > 0 && (
          <div className="p-5 bg-white border-t border-brand-gold/25">
            <button
              type="button"
              onClick={() => {
                wishlistProducts.forEach((p) => addToCart(p, 1));
                setIsWishlistOpen(false);
              }}
              className="w-full py-3 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Move All ({wishlistProducts.length}) to Bag</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
