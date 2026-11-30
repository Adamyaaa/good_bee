import React, { useState } from 'react';
import { X, Star, ShoppingBag, MessageCircle, ShieldCheck, Droplets, FlaskConical, Check, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export default function ProductQuickViewModal({ product, onClose, onInstantBuy, onOpenDedicatedPage }) {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(product?.image || '');
  const [addedNotice, setAddedNotice] = useState(false);

  if (!product) return null;

  const effectiveMrp =
    product.mrp && product.mrp > product.price
      ? product.mrp
      : Math.round(product.price * 1.25);

  const discountPercent = Math.round(((effectiveMrp - product.price) / effectiveMrp) * 100);

  const handleAddToCart = () => {
    addToCart(product, quantity);
    setAddedNotice(true);
    setTimeout(() => {
      setAddedNotice(false);
      onClose();
    }, 1500);
  };

  const whatsappInquiryUrl = `https://wa.me/919963075000?text=${encodeURIComponent(
    `Hello Good Bee Concierge, I am inquiring regarding the ${product.title} (SKU: ${product.sku || 'N/A'}, ₹${product.price}). Could you provide guidance on its formulation?`
  )}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-brand-charcoal/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-brand-ivory rounded-3xl border border-brand-gold/40 shadow-2xl max-w-4xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 text-brand-charcoal hover:text-brand-gold-dark bg-brand-cream/80 backdrop-blur-sm rounded-full transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8">
          
          {/* Gallery Col (5) */}
          <div className="md:col-span-5 space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-[#FAF7F2] aspect-square shadow-sm">
              <img
                src={selectedImage || product.image}
                alt={product.title}
                className="w-full h-full object-contain p-2"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/product_media/frankincense-essential-oil.jpg';
                }}
              />
              {product.badge && (
                <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-brand-charcoal text-brand-ivory rounded-md">
                  {product.badge}
                </span>
              )}
            </div>

            {product.gallery && product.gallery.length > 1 && (
              <div className="flex gap-2">
                {product.gallery.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(img)}
                    className={`w-14 h-14 rounded-lg overflow-hidden border ${
                      selectedImage === img ? 'border-brand-gold' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img} alt="Thumb" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details Col (7) */}
          <div className="md:col-span-7 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-brand-cream text-brand-gold-dark border border-brand-gold/20">
                  {product.category}
                </span>
                <span className="text-xs text-brand-muted">{product.volume}</span>
              </div>

              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-brand-charcoal leading-snug">
                {product.title}
              </h2>

              <p className="text-xs text-brand-muted italic font-sans">{product.subtitle}</p>

              <div className="flex items-center gap-2 text-xs">
                {product.reviewsCount && product.reviewsCount > 0 && product.rating ? (
                  <>
                    <div className="flex text-amber-600">
                      {[...Array(5)].map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      ))}
                    </div>
                    <span className="font-bold text-brand-charcoal">{Number(product.rating).toFixed(1)}</span>
                    <span className="text-[11px] text-brand-muted">({product.reviewsCount} {product.reviewsCount === 1 ? 'review' : 'reviews'})</span>
                  </>
                ) : (
                  <span className="text-[11px] text-[#586959] font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#586959]" />
                    <span>{product.category}</span>
                  </span>
                )}
              </div>

              {/* Price Row */}
              <div className="p-3 bg-brand-cream/60 rounded-xl border border-brand-gold/20 flex items-baseline gap-3">
                <span className="font-sans text-xl font-bold text-brand-charcoal">
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-brand-muted line-through">
                  ₹{effectiveMrp.toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded uppercase border border-emerald-300/50">
                  Save {discountPercent}%
                </span>
              </div>

              {/* Low Stock Alert (Only shown when under 10) */}
              {typeof product.stock === 'number' && product.stock > 0 && product.stock < 10 && (
                <div className="p-2.5 bg-rose-50/60 rounded-xl border border-rose-200">
                  <span className="text-xs text-rose-700 font-bold">
                    Only a few units remaining
                  </span>
                </div>
              )}

              <p className="text-xs text-brand-charcoal/80 leading-relaxed">
                {product.productDetails?.description || product.description || product.shortDescription}
              </p>

              {/* Key Highlights / About This Product Snippet */}
              {(product.productDetails?.about?.length > 0 || (product.ingredients && product.ingredients.length > 0)) && (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B0868] block">
                    {product.productDetails?.aboutTitle || 'About This Product'}
                  </span>
                  <p className="text-xs text-brand-charcoal font-medium">
                    {product.productDetails?.about?.length > 0
                      ? product.productDetails.about.slice(0, 2).join(' • ')
                      : Array.isArray(product.ingredients)
                      ? product.ingredients.slice(0, 3).join(' • ')
                      : product.ingredients}
                  </p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="space-y-3 pt-3 border-t border-gray-100">
              <div className="flex items-center gap-3">
                {/* Qty */}
                <div className="flex items-center border border-gray-200 rounded-xl bg-gray-50 px-3 py-1.5 text-xs">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="font-bold px-1.5 cursor-pointer">-</button>
                  <span className="font-bold px-2.5">{quantity}</span>
                  <button onClick={() => setQuantity(quantity + 1)} className="font-bold px-1.5 cursor-pointer">+</button>
                </div>

                <button
                  onClick={handleAddToCart}
                  className="flex-1 py-3 bg-white text-brand-charcoal border border-gray-200 hover:bg-gray-50 text-xs font-semibold uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#5B0868]" />
                  <span>Add to Bag</span>
                </button>

                <button
                  onClick={() => {
                    onClose();
                    onInstantBuy(product, quantity);
                  }}
                  className="px-5 py-3 bg-[#5B0868] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#480653] transition-colors shadow-sm flex items-center gap-1 cursor-pointer"
                >
                  <span>Buy Now</span>
                </button>
              </div>

              {addedNotice && (
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-medium flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Item added to your shopping bag.</span>
                </div>
              )}

              <a
                href={whatsappInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 bg-transparent border border-emerald-700/30 text-emerald-800 text-xs font-semibold rounded-full hover:bg-emerald-50 transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>Enquire via WhatsApp Concierge</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onOpenDedicatedPage) {
                    onOpenDedicatedPage(product);
                  } else {
                    window.location.hash = `#product=${product.id || product.slug}`;
                  }
                }}
                className="w-full py-2.5 bg-brand-cream/80 hover:bg-brand-cream text-brand-charcoal text-xs font-semibold rounded-xl border border-brand-gold/40 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs mt-2"
              >
                <span>View Full Product Details</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand-gold-dark" />
              </button>
              <span className="hidden">
</span>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
