import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Star,
  ShoppingBag,
  ShieldCheck,
  CheckCircle2,
  Share2,
  Check,
  Zap,
  MessageSquarePlus,
  Heart,
  MapPin
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useLocationInfo } from '../context/LocationContext';
import { SEED_REVIEWS, DEFAULT_PRODUCT_REVIEWS } from '../data/reviewsData';
import { INITIAL_PRODUCTS } from '../data/productsData';
import { GoodBeeApi } from '../services/api';
import { resolveMediaUrl } from '../utils/mediaUrl';
import ProductCard from '../components/storefront/ProductCard';

function renderFormattedLine(text) {
  const colonIdx = typeof text === 'string' ? text.indexOf(':') : -1;
  if (colonIdx > 0 && colonIdx < 45) {
    return (
      <>
        <strong className="font-semibold text-brand-charcoal">{text.slice(0, colonIdx)}:</strong>
        <span>{text.slice(colonIdx + 1)}</span>
      </>
    );
  }
  return <span>{text}</span>;
}

export default function ProductDetailPage({ product, onBack, onInstantBuy, onSelectProduct }) {
  const { addToCart } = useCart();
  const { user, token } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { locationInfo, setIsLocationPromptOpen } = useLocationInfo();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);

  // Reviews state
  const [reviewsList, setReviewsList] = useState([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newHeadline, setNewHeadline] = useState('');
  const [newComment, setNewComment] = useState('');
  const [reviewSubmitSuccess, setReviewSubmitSuccess] = useState(false);
  const [isVerifiedPurchaser, setIsVerifiedPurchaser] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setSelectedImageIndex(0);
    setQuantity(1);

    if (product?.id) {
      GoodBeeApi.fetchProductReviews(product.id)
        .then((serverReviews) => {
          if (serverReviews && serverReviews.length > 0) {
            setReviewsList(serverReviews);
          } else {
            setReviewsList(SEED_REVIEWS[product.id] || DEFAULT_PRODUCT_REVIEWS);
          }
        })
        .catch(() => {
          setReviewsList(SEED_REVIEWS[product?.id] || DEFAULT_PRODUCT_REVIEWS);
        });

      GoodBeeApi.fetchProducts()
        .then((list) => {
          const others = (list || []).filter((p) => p.id !== product.id);
          const sameCategory = others.filter((p) => p.category === product.category);
          const complementary = others.filter((p) => p.category !== product.category);
          setRelatedProducts([...sameCategory, ...complementary].slice(0, 4));
        })
        .catch(() => {});
    }
  }, [product?.id, product?.category]);

  useEffect(() => {
    if (!token || !product?.id) {
      setIsVerifiedPurchaser(false);
      return;
    }
    fetch('/api/v1/orders/my', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data) => {
        const orders = data.orders || [];
        const bought = orders.some(
          (order) =>
            Array.isArray(order.items) &&
            order.items.some(
              (it) =>
                it.id === product.id ||
                it.productId === product.id ||
                it.title?.toLowerCase() === product.title?.toLowerCase()
            )
        );
        setIsVerifiedPurchaser(bought);
      })
      .catch(() => setIsVerifiedPurchaser(false));
  }, [token, product?.id, product?.title]);

  if (!product) return null;

  // Match canonical structured document sections even if live backend row omits productDetails
  const canonicalMatch = INITIAL_PRODUCTS.find((p) => p.id === product.id || p.slug === product.slug);
  const details =
    product.productDetails && (product.productDetails.about?.length || product.productDetails.benefits?.length)
      ? product.productDetails
      : canonicalMatch?.productDetails || null;

  const displayTitle = details ? (canonicalMatch?.title || product.title) : product.title;
  const displayTagline = details?.tagline || product.subtitle;
  const displayVolume = canonicalMatch?.volume || product.volume;

  const currentAvgRating =
    reviewsList.length > 0
      ? (reviewsList.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviewsList.length).toFixed(1)
      : product.rating
      ? Number(product.rating).toFixed(1)
      : null;
  const currentReviewsCount = reviewsList.length > 0 ? reviewsList.length : product.reviewsCount || 0;

  const productImages =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : product.image
      ? [product.image]
      : [];

  const gallery = productImages.map((url, idx) => ({
    url,
    label: idx === 0 ? 'Primary Pack' : `Angle ${idx + 1}`
  }));

  const effectiveMrp =
    product.mrp && product.mrp > product.price ? product.mrp : Math.round(product.price * 1.25);

  const discountPercent = Math.round(((effectiveMrp - product.price) / effectiveMrp) * 100);

  const handleAdd = () => {
    addToCart(product, quantity);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2500);
  };

  const handleShare = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (e) {}
  };

  const scrollToReviews = () => {
    const el = document.getElementById('product-reviews-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const howToUse = details?.howToUse ?? product.ritual;
  const safetyStorage = details?.safetyStorage ?? product.researchNotes;
  const benefits = details?.benefits || [];
  const docIngredients = details?.ingredients || [];
  const suitability = details?.suitability;
  const metaList = details?.meta || [];

  return (
    <div className="pt-[82px] sm:pt-[90px] pb-24 md:pb-16 bg-brand-ivory min-h-screen text-brand-charcoal">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Compact Breadcrumb & Navigation Bar */}
        <div className="flex items-center justify-between py-1.5 border-b border-gray-200/80 text-xs">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#5B0868] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="text-[11px] text-gray-400 hidden md:inline truncate max-w-sm lg:max-w-md">
              Home / {product.category} / <span className="text-gray-700 font-medium">{displayTitle}</span>
            </span>
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              className={`px-2.5 py-1 rounded-lg border transition-colors text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                isWishlisted(product.id)
                  ? 'bg-rose-50 border-rose-300 text-rose-700 font-semibold'
                  : 'bg-white border-gray-200 hover:border-[#5B0868] text-gray-700'
              }`}
              title={isWishlisted(product.id) ? 'Saved in Wishlist' : 'Add to Wishlist'}
            >
              <Heart className={`w-3.5 h-3.5 ${isWishlisted(product.id) ? 'fill-rose-500 text-rose-500' : 'text-[#5B0868]'}`} />
              <span>{isWishlisted(product.id) ? 'Saved' : 'Wishlist'}</span>
            </button>
            <button
              onClick={handleShare}
              className="px-2.5 py-1 bg-white rounded-lg border border-gray-200 hover:border-[#5B0868] transition-colors text-xs text-gray-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Share product URL"
            >
              <Share2 className="w-3.5 h-3.5 text-[#5B0868]" />
              <span>{copiedLink ? 'Link Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>

        {/* Product Showcase Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 xl:gap-10 items-start">
          {/* Left Column (Col 5): High-Resolution Gallery Stage */}
          <div className="lg:col-span-5 space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-[#FAF7F2] aspect-square max-h-[min(440px,calc(100vh-170px))] w-full shadow-xs group flex items-center justify-center">
              <img
                src={resolveMediaUrl(gallery[selectedImageIndex]?.url || product.image)}
                alt={displayTitle}
                className="w-full h-full object-contain p-2 sm:p-3 transition-transform duration-500 group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = resolveMediaUrl('/product_media/frankincense-essential-oil.jpg');
                }}
              />

              <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                {product.badge && (
                  <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-[#1e1e1e] text-white rounded-md shadow-md">
                    {product.badge}
                  </span>
                )}
                {discountPercent > 0 && (
                  <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-purple-100 text-[#5B0868] border border-purple-200 rounded shadow-2xs">
                    {discountPercent}% OFF MSRP
                  </span>
                )}
              </div>
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                {gallery.map((asset, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImageIndex(i)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all p-0.5 relative cursor-pointer bg-white ${
                      selectedImageIndex === i
                        ? 'border-[#5B0868] shadow-sm ring-1 ring-[#5B0868]'
                        : 'border-gray-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={resolveMediaUrl(asset.url)} alt={`Angle ${i + 1}`} className="w-full h-full object-cover rounded-lg" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column (Col 7): Title, Price, Purchase Controls, About This Product & Description */}
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-purple-50 text-[#5B0868] border border-purple-200">
                  {product.category}
                </span>
                {displayVolume && <span className="text-xs text-brand-muted font-mono">{displayVolume}</span>}
                {product.sku && <span className="text-xs text-brand-muted">• SKU: {product.sku}</span>}
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-medium text-brand-charcoal leading-tight">
                {displayTitle}
              </h1>

              {displayTagline && (
                <p className="text-sm text-brand-muted italic font-sans leading-relaxed">
                  {displayTagline}
                </p>
              )}

              {/* Verified Reviews Trigger */}
              <div className="flex flex-wrap items-center gap-2 text-xs pt-0.5">
                {currentReviewsCount > 0 ? (
                  <button
                    type="button"
                    onClick={scrollToReviews}
                    className="inline-flex items-center gap-2 cursor-pointer hover:opacity-80"
                  >
                    <div className="flex text-amber-500 gap-0.5">
                      {[...Array(5)].map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx < Math.round(Number(currentAvgRating) || 5)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-bold text-brand-charcoal">{currentAvgRating}</span>
                    <span className="text-brand-muted font-medium">
                      ({currentReviewsCount} {currentReviewsCount === 1 ? 'Verified Review' : 'Verified Reviews'})
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={scrollToReviews}
                    className="text-[11px] font-semibold text-[#5B0868] hover:underline cursor-pointer"
                  >
                    Customer Reviews →
                  </button>
                )}
              </div>
            </div>

            {/* Price & Savings Block */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-brand-gold/25 shadow-2xs flex items-baseline justify-between flex-wrap gap-2">
              <div className="space-y-0.5">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-serif text-2xl sm:text-3xl font-bold text-brand-charcoal">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  {effectiveMrp > product.price && (
                    <>
                      <span className="text-sm text-brand-muted line-through font-mono">
                        ₹{effectiveMrp.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        Save {discountPercent}%
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-gray-500">Inclusive of all taxes • Free express shipping above ₹999</p>
              </div>

              {typeof product.stock === 'number' && product.stock > 0 && product.stock < 15 && (
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  Only {product.stock} left in batch
                </span>
              )}
            </div>

            {/* Quantity Selector & Action Buttons */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center border border-brand-gold/35 rounded-xl bg-white px-2.5 py-2 text-xs shadow-2xs">
                  <span className="text-[10px] text-gray-500 mr-2">Qty:</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="font-bold px-2 py-0.5 hover:bg-purple-50 hover:text-[#5B0868] rounded text-brand-charcoal cursor-pointer active:scale-95"
                  >
                    -
                  </button>
                  <span className="font-bold px-2.5 text-xs">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="font-bold px-2 py-0.5 hover:bg-purple-50 hover:text-[#5B0868] rounded text-brand-charcoal cursor-pointer active:scale-95"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 py-3 px-4 bg-white hover:bg-purple-50 text-brand-charcoal border border-brand-gold/40 hover:border-[#5B0868] rounded-xl text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.97] shadow-2xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#5B0868]" />
                  <span>Add to Shopping Bag</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onInstantBuy && onInstantBuy(product, quantity)}
                className="w-full py-3.5 px-5 bg-[#5B0868] hover:bg-[#480653] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                <span>Instant Buy Now with Dynamic UPI (₹{((product.price || 0) * quantity).toLocaleString('en-IN')})</span>
              </button>

              {/* Pincode Delivery & Climate Check Strip */}
              <div className="p-3 rounded-xl bg-white border border-brand-gold/25 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-[#5B0868] flex-shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    {locationInfo?.pincode ? (
                      <>
                        <p className="text-gray-800 font-medium">
                          Delivery to <strong>{locationInfo.city} - {locationInfo.pincode}</strong> •{' '}
                          <span className="text-emerald-700 font-bold">{locationInfo.etaLabel}</span>
                          {locationInfo.codAvailable ? ' • COD Available' : ''}
                        </p>
                        {locationInfo.climateTip && (
                          <p className="text-[11px] text-gray-500 mt-0.5">{locationInfo.climateTip}</p>
                        )}
                      </>
                    ) : (
                      <p className="text-gray-600">Check delivery timeline &amp; regional skincare advice for your pincode</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLocationPromptOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-[#5B0868] text-[11px] font-bold flex-shrink-0 cursor-pointer"
                >
                  {locationInfo?.pincode ? 'Change PIN' : 'Detect PIN'}
                </button>
              </div>

              {addedNotice && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Added {quantity}x "{displayTitle}" to your shopping bag!</span>
                </div>
              )}
            </div>

            {/* About This Product */}
            {details?.about && details.about.length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-brand-gold/25 space-y-2.5 shadow-2xs">
                <h2 className="font-serif text-base font-semibold text-brand-charcoal">
                  {details.aboutTitle || 'About This Product'}
                </h2>
                <ul className="space-y-1.5 text-xs sm:text-sm text-brand-charcoal/85 font-sans">
                  {details.about.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5B0868] shrink-0 mt-1" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Product Description */}
            {(details?.description || product.description) && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-brand-gold/25 space-y-2 shadow-2xs">
                <h2 className="font-serif text-base font-semibold text-brand-charcoal">
                  {details?.descriptionTitle || 'Product Description'}
                </h2>
                <p className="text-xs sm:text-sm text-brand-charcoal/85 leading-relaxed font-sans">
                  {details?.description || product.description}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Document Specification Sections */}
        <div className="pt-6 border-t border-brand-gold/20 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Key Ingredients & Benefits (Rendered when present in doc) */}
          {docIngredients.length > 0 ? (
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-brand-gold/25 space-y-3 shadow-2xs">
              <h2 className="font-serif text-lg font-semibold text-brand-charcoal">
                {details?.ingredientsTitle || 'Key Ingredients & Benefits'}
              </h2>
              <ul className="space-y-2 text-xs sm:text-sm text-brand-charcoal/85 leading-relaxed font-sans">
                {docIngredients.map((ing, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5B0868] shrink-0 mt-2" />
                    <span>
                      <strong className="font-semibold text-brand-charcoal">{ing.name}</strong>
                      {ing.detail ? `: ${ing.detail}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            !details &&
            Array.isArray(product.ingredients) &&
            product.ingredients.length > 0 && (
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-brand-gold/25 space-y-3 shadow-2xs">
                <h2 className="font-serif text-lg font-semibold text-brand-charcoal">Ingredients</h2>
                <ul className="space-y-1.5 text-xs sm:text-sm text-brand-charcoal/85 font-sans">
                  {product.ingredients.map((ing, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B0868] shrink-0 mt-2" />
                      <span>{ing}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          )}

          {/* Key Benefits / Key Highlights / Health & Nutritional Benefits / Health & Wellness Benefits */}
          {benefits.length > 0 && (
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-brand-gold/25 space-y-3 shadow-2xs">
              <h2 className="font-serif text-lg font-semibold text-brand-charcoal">
                {details?.benefitsTitle || 'Key Benefits'}
              </h2>
              <ul className="space-y-2 text-xs sm:text-sm text-brand-charcoal/85 leading-relaxed font-sans">
                {benefits.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-1" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* How to Use */}
          {howToUse && (Array.isArray(howToUse) ? howToUse.length > 0 : String(howToUse).trim().length > 0) && (
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-brand-gold/25 space-y-3 shadow-2xs">
              <h2 className="font-serif text-lg font-semibold text-brand-charcoal">
                {details?.howToUseTitle || 'How to Use'}
              </h2>
              {Array.isArray(howToUse) ? (
                <ul className="space-y-2 text-xs sm:text-sm text-brand-charcoal/85 leading-relaxed font-sans">
                  {howToUse.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B0868] shrink-0 mt-2" />
                      <span>{renderFormattedLine(step)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs sm:text-sm text-brand-charcoal/85 leading-relaxed font-sans">{howToUse}</p>
              )}
            </div>
          )}

          {/* Suitable For / Recommended For + Safety & Storage + Doc Meta */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-brand-gold/25 space-y-4 shadow-2xs">
            {suitability && (Array.isArray(suitability) ? suitability.length > 0 : String(suitability).trim().length > 0) && (
              <div className="space-y-2">
                <h2 className="font-serif text-lg font-semibold text-brand-charcoal">
                  {details?.suitabilityTitle || 'Suitable For'}
                </h2>
                {Array.isArray(suitability) ? (
                  <ul className="space-y-1.5 text-xs sm:text-sm text-brand-charcoal/85 leading-relaxed font-sans">
                    {suitability.map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#5B0868] shrink-0 mt-2" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs sm:text-sm text-brand-charcoal/85 leading-relaxed font-sans">{suitability}</p>
                )}
              </div>
            )}

            {safetyStorage && (
              <div className="space-y-1.5">
                <h2 className="font-serif text-lg font-semibold text-brand-charcoal">
                  {details?.safetyTitle || 'Safety & Storage'}
                </h2>
                <p className="text-xs sm:text-sm text-brand-charcoal/85 leading-relaxed font-sans">
                  {safetyStorage}
                </p>
              </div>
            )}

            {metaList.length > 0 && (
              <div className="pt-3 border-t border-gray-100 space-y-1.5 text-xs sm:text-sm text-brand-charcoal/85 font-sans">
                {metaList.map((m, idx) => (
                  <p key={idx}>
                    <strong className="font-semibold text-brand-charcoal">{m.label}:</strong> {m.value}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Customer Reviews Section */}
        <div id="product-reviews-section" className="pt-6 border-t border-brand-gold/20 space-y-5">
          <div className="p-6 rounded-3xl bg-white border border-brand-gold/25 space-y-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-brand-gold/20 pb-4 gap-4">
              <div className="flex items-center gap-3">
                {currentReviewsCount > 0 ? (
                  <>
                    <span className="font-serif text-3xl font-bold text-brand-charcoal">{currentAvgRating}</span>
                    <div>
                      <div className="flex text-amber-500">
                        {[...Array(5)].map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${
                              idx < Math.round(Number(currentAvgRating) || 5)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-brand-muted">
                        {currentReviewsCount} Verified{' '}
                        {currentReviewsCount === 1 ? 'Customer Rating' : 'Customer Ratings'}
                      </span>
                    </div>
                  </>
                ) : (
                  <div>
                    <div className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                      <span className="font-serif text-lg font-semibold text-brand-charcoal">
                        No customer reviews yet
                      </span>
                    </div>
                    <p className="text-xs text-brand-muted">
                      Be the first verified purchaser to leave a rating and review.
                    </p>
                  </div>
                )}
              </div>

              {isVerifiedPurchaser ? (
                <button
                  type="button"
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-[#5B0868] bg-purple-50 hover:bg-purple-100 border border-purple-200 transition-colors cursor-pointer"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>{showReviewForm ? 'Cancel Review' : 'Write a Customer Review'}</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 text-gray-600 text-[11px] font-medium border border-gray-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{user ? 'Verified Purchasers Only' : 'Sign in to review (Purchasers only)'}</span>
                </div>
              )}
            </div>

            {!isVerifiedPurchaser && (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-xs flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-bold text-xs">Authentic & Verified Reviews Only</p>
                  <p className="text-[11px] text-amber-800/90 leading-relaxed">
                    {user
                      ? 'Ratings can only be submitted after purchasing this product through Good Bee. Once your order is placed, you can share your experience here.'
                      : 'Ratings can only be submitted by verified purchasers. Please sign in with the account used to place your order.'}
                  </p>
                </div>
              </div>
            )}

            {isVerifiedPurchaser && showReviewForm && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const data = await GoodBeeApi.submitProductReview(
                      product.id,
                      {
                        rating: Number(newRating),
                        headline: newHeadline,
                        comment: newComment,
                        authorCity: user?.city || 'Verified Buyer'
                      },
                      token
                    );
                    if (data.review) {
                      setReviewsList((prev) => [data.review, ...prev]);
                    }
                    setNewHeadline('');
                    setNewComment('');
                    setShowReviewForm(false);
                    setReviewSubmitSuccess(true);
                    setTimeout(() => setReviewSubmitSuccess(false), 3500);
                  } catch (err) {
                    alert(err.message || 'Unable to submit review.');
                  }
                }}
                className="p-4 rounded-2xl bg-brand-cream/40 border border-brand-gold/30 space-y-3"
              >
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-charcoal">
                  Share Your Experience with {displayTitle}
                </h4>

                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-1">Your Rating</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewRating(star)}
                        className="p-1 hover:scale-110 transition-transform cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= newRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-gray-600 ml-2">{newRating} of 5 Stars</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-1">Review Title</label>
                  <input
                    type="text"
                    required
                    value={newHeadline}
                    onChange={(e) => setNewHeadline(e.target.value)}
                    placeholder="Summary of your experience..."
                    className="w-full px-3 py-2 text-[16px] sm:text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-[#5B0868]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-1">Detailed Feedback</label>
                  <textarea
                    required
                    rows={3}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Share your feedback on this product..."
                    className="w-full px-3 py-2 text-[16px] sm:text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-[#5B0868]"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-gray-500">
                    Posting as: <strong className="text-gray-800">{user ? user.name : 'Verified Customer'}</strong>{' '}
                    (Verified Purchaser)
                  </span>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#5B0868] hover:bg-[#480653] shadow-xs cursor-pointer"
                  >
                    Publish Review
                  </button>
                </div>
              </form>
            )}

            {reviewSubmitSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Your authentic customer review has been recorded and verified!</span>
              </div>
            )}

            <div className="space-y-4 pt-2">
              {reviewsList.length === 0 ? (
                <div className="p-8 text-center bg-gray-50/80 rounded-2xl border border-gray-200/80 space-y-2">
                  <Star className="w-8 h-8 text-amber-400 mx-auto" />
                  <h4 className="font-serif text-sm font-semibold text-brand-charcoal">No Reviews Yet</h4>
                  <p className="text-xs text-brand-muted max-w-sm mx-auto">
                    Be the first verified purchaser to leave a rating and share your review.
                  </p>
                </div>
              ) : (
                reviewsList.map((rev, i) => (
                  <div key={rev.id || i} className="space-y-1.5 text-xs border-b border-gray-100 pb-3 last:border-b-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-brand-charcoal">{rev.authorName || rev.name}</span>
                        {(rev.authorCity || rev.city) && (
                          <span className="text-brand-muted text-[11px]">({rev.authorCity || rev.city})</span>
                        )}
                        {rev.verifiedPurchase !== false && (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 inline-flex items-center gap-1">
                            <Check className="w-2.5 h-2.5" />
                            <span>Verified Purchaser</span>
                          </span>
                        )}
                      </div>
                      <span className="text-brand-muted text-[10px]">{rev.date || 'Verified Review'}</span>
                    </div>

                    <div className="flex text-amber-500">
                      {[...Array(Number(rev.rating) || 5)].map((_, idx) => (
                        <Star key={idx} className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ))}
                    </div>

                    {rev.headline && <p className="font-bold text-xs text-gray-900 pt-0.5">{rev.headline}</p>}

                    <p className="text-brand-charcoal/80 leading-relaxed font-sans">"{rev.comment || rev.quote}"</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="pt-10 border-t border-brand-gold/20 space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1A1918]">
                  Frequently Paired Formulations
                </h2>
              </div>
              <button
                type="button"
                onClick={onBack}
                className="text-xs font-bold text-[#5B0868] hover:underline cursor-pointer"
              >
                Explore All →
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {relatedProducts.map((rel, idx) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  idx={idx}
                  onViewDetails={(prod) => {
                    if (onSelectProduct) onSelectProduct(prod);
                    else {
                      window.location.hash = `#product=${prod.id}`;
                    }
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sticky Bottom Buy Bar */}
      <div className="fixed bottom-0 inset-x-0 md:hidden z-30 apple-glass-chrome border-t border-brand-gold/25 px-4 py-2.5 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="font-serif text-lg font-bold text-[#1A1918] block leading-none">
              ₹{((product.price || 0) * quantity).toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-gray-500">Qty {quantity} • Incl. taxes</span>
          </div>
          <div className="flex items-center gap-2 flex-1 justify-end">
            <button
              type="button"
              onClick={handleAdd}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-brand-gold/40 text-[#1A1918] text-xs font-bold uppercase tracking-wider active:scale-95"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => onInstantBuy && onInstantBuy(product, quantity)}
              className="px-4 py-2.5 rounded-xl bg-[#5B0868] text-white text-xs font-bold uppercase tracking-wider shadow-sm active:scale-95"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
