import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useLocationInfo } from '../context/LocationContext';
import { useVisitorContact } from '../context/VisitorContactContext';
import { STORE_POLICIES } from '../data/storePolicies';
import { resolveMediaUrl } from '../utils/mediaUrl';
import {
  User,
  Package,
  Award,
  MapPin,
  MessageCircle,
  Heart,
  Headphones,
  FileText,
  ShoppingBag,
  Zap,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Navigation,
  Mail,
  Clock,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Save
} from 'lucide-react';

export default function CustomerPortal({ onNavigateHome, onBuyNow, onOpenTrackOrder, onOpenPartnerApplication }) {
  const { user, token, updateProfile } = useAuth();
  const { addToCart } = useCart();
  const { wishlistProducts, removeFromWishlist } = useWishlist();
  const { locationInfo, setPincodeManually, requestGpsLocation, detecting } = useLocationInfo();
  const { visitorPhone } = useVisitorContact();

  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [roleApplications, setRoleApplications] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [policies, setPolicies] = useState(STORE_POLICIES);
  const [expandedPolicy, setExpandedPolicy] = useState('shipping');

  const defaultAddr = Array.isArray(user?.addresses) && user.addresses.length > 0 ? user.addresses[0] : {};

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || visitorPhone || '',
    street: defaultAddr?.street || '',
    city: user?.city || defaultAddr?.city || locationInfo?.city || '',
    state: user?.state || defaultAddr?.state || locationInfo?.state || '',
    pincode: user?.pincode || defaultAddr?.pincode || locationInfo?.pincode || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' });

  // Sync profile form when user or GPS location updates
  useEffect(() => {
    const addr = Array.isArray(user?.addresses) && user.addresses.length > 0 ? user.addresses[0] : {};
    setProfileForm((prev) => ({
      name: user?.name || prev.name || '',
      phone: user?.phone || visitorPhone || prev.phone || '',
      street: addr?.street || prev.street || '',
      city: user?.city || addr?.city || locationInfo?.city || prev.city || '',
      state: user?.state || addr?.state || locationInfo?.state || prev.state || '',
      pincode: user?.pincode || addr?.pincode || locationInfo?.pincode || prev.pincode || ''
    }));
  }, [user?.id, user?.name, user?.phone, visitorPhone, user?.city, user?.state, user?.pincode, user?.addresses, locationInfo?.pincode, locationInfo?.city, locationInfo?.state]);

  // Fetch customer order history
  useEffect(() => {
    let active = true;
    async function loadMyOrders() {
      if (!token) {
        setOrders([]);
        setLoadingOrders(false);
        return;
      }
      setLoadingOrders(true);
      try {
        const res = await fetch('/api/v1/orders/my', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (active) setOrders(data.orders || []);
        } else if (active) {
          setOrders([]);
        }
      } catch {
        if (active) setOrders([]);
      } finally {
        if (active) setLoadingOrders(false);
      }
    }
    loadMyOrders();
    return () => {
      active = false;
    };
  }, [user?.id, token]);

  useEffect(() => {
    if (!token) {
      setRoleApplications([]);
      return;
    }
    fetch('/api/v1/auth/role-applications', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.applications)) setRoleApplications(data.applications);
      })
      .catch(() => {});
  }, [user?.id, token]);

  // Optionally sync live policies from server in background
  useEffect(() => {
    fetch('/api/v1/config/storefront-meta')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.policies) && data.policies.length > 0) {
          setPolicies(data.policies);
        }
      })
      .catch(() => {});
  }, []);

  const earnedPoints = orders.reduce((sum, ord) => sum + Math.floor((Number(ord.total) || 0) / 20), 0);
  const displayedCoins = orders.length > 0 ? earnedPoints : user?.loyaltyPoints || 0;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileStatus({ type: '', message: '' });

    if (!profileForm.name.trim()) {
      setProfileStatus({ type: 'error', message: 'Full name is required.' });
      return;
    }
    const cleanPin = profileForm.pincode.replace(/\D/g, '').slice(0, 6);
    if (cleanPin && cleanPin.length !== 6) {
      setProfileStatus({ type: 'error', message: 'Please enter a valid 6-digit pincode.' });
      return;
    }

    setSavingProfile(true);
    try {
      const addressEntry = {
        id: defaultAddr?.id || 'addr_primary',
        label: 'Primary Address',
        street: profileForm.street.trim(),
        city: profileForm.city.trim(),
        state: profileForm.state.trim(),
        pincode: cleanPin,
        isDefault: true
      };
      const existingOthers = Array.isArray(user?.addresses) ? user.addresses.slice(1) : [];

      await updateProfile({
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
        city: profileForm.city.trim(),
        state: profileForm.state.trim(),
        pincode: cleanPin,
        addresses: [addressEntry, ...existingOthers]
      });

      if (cleanPin.length === 6) {
        await setPincodeManually(cleanPin, {
          city: profileForm.city.trim() || undefined,
          state: profileForm.state.trim() || undefined,
          source: 'account'
        });
      }

      setProfileStatus({ type: 'success', message: 'Account details saved successfully.' });
    } catch (err) {
      setProfileStatus({ type: 'error', message: err.message || 'Unable to save profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleReorder = (ord) => {
    if (!Array.isArray(ord.items)) return;
    ord.items.forEach((it) => {
      addToCart(
        {
          id: it.productId || it.id || `reorder_${it.title}`,
          title: it.title,
          price: Number(it.price || 0),
          mrp: Number(it.mrp || it.price || 0),
          volume: it.volume || '',
          image: resolveMediaUrl(it.image || '/product_media/frankincense-essential-oil.jpg')
        },
        Number(it.quantity || 1),
        true
      );
    });
    onNavigateHome?.();
  };

  const TABS = [
    { id: 'orders', label: 'Previous Orders', icon: Package, badge: orders.length },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistProducts.length },
    { id: 'profile', label: 'Account Details', icon: User },
    { id: 'care', label: 'Customer Care', icon: Headphones },
    { id: 'policies', label: 'Policies', icon: FileText }
  ];

  return (
    <div className="py-8 sm:py-10 bg-brand-ivory min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-brand-gold/25">
          <div className="flex items-center gap-3">
            <span className="p-3 rounded-2xl bg-brand-charcoal text-brand-gold">
              <User className="w-6 h-6" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-brand-gold-dark block">
                Customer Account Dashboard
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl text-brand-charcoal font-semibold">
                Welcome, {user ? user.name : 'Valued Customer'}
              </h1>
              <p className="text-xs text-brand-muted">
                {user ? user.email : 'customer@goodbee.com'}
                {profileForm.pincode ? ` • Pincode ${profileForm.pincode}` : ''} • Active Account
              </p>
            </div>
          </div>
        </div>

        {/* Loyalty Reward Card */}
        <div className="bg-brand-charcoal text-brand-ivory p-6 sm:p-8 rounded-3xl border border-brand-gold/40 shadow-luxury flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-brand-gold-light text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4 text-brand-gold" />
              <span>Good Bee Loyalty Rewards</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium">
              You Have <span className="text-brand-gold font-bold">{displayedCoins}</span> Bee-Coins
            </h2>
            <p className="text-xs text-brand-sand/80 max-w-md font-sans">
              Earn 1 point for every ₹20 spent.{' '}
              {displayedCoins > 0
                ? `Redeemable directly as ₹${displayedCoins} off any future pure formulation orders.`
                : 'Place your first order to start accumulating redeemable credits.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateHome}
            className="px-6 py-3 bg-brand-gold text-brand-charcoal text-xs font-bold uppercase tracking-wider rounded-full hover:bg-brand-gold-light transition-colors shadow-md cursor-pointer"
          >
            Redeem on Formulations
          </button>
        </div>

        {/* Partner / Dealer Upgrade Status Banner */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-brand-gold/25 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#5B0868] block">
              Good Bee Partner Ecosystem
            </span>
            <h3 className="font-serif text-lg font-semibold text-brand-charcoal">
              {roleApplications.some((a) => a.status === 'PENDING')
                ? 'Your Partner Upgrade Application is Pending Admin Approval'
                : 'Become a Good Bee Wholesaler, Botanical Vendor, or Promoter'}
            </h3>
            <p className="text-xs text-brand-muted">
              {roleApplications.length > 0
                ? `Latest request (${roleApplications[0].requestedRole}): ${roleApplications[0].status}${
                    roleApplications[0].adminNotes ? ` — "${roleApplications[0].adminNotes}"` : ''
                  }`
                : 'Apply from your Customer account to request Dealer, Producer, Promoter, Delivery Fleet, or Media privileges. Only approved requests upgrade your account.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (onOpenPartnerApplication) onOpenPartnerApplication();
              else window.location.hash = '#apply';
            }}
            className="px-5 py-2.5 rounded-xl bg-purple-50 hover:bg-[#5B0868] text-[#5B0868] hover:text-white border border-purple-200 text-xs font-bold uppercase tracking-wider transition-colors self-start md:self-auto whitespace-nowrap cursor-pointer"
          >
            {roleApplications.length > 0 ? 'View / Submit Application' : 'Apply for Partner Role'}
          </button>
        </div>

        {/* Account Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#5B0868] text-white border-[#5B0868] shadow-sm'
                    : 'bg-white text-brand-charcoal border-brand-gold/25 hover:bg-purple-50 hover:text-[#5B0868]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-purple-50 text-[#5B0868]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: PREVIOUS ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-brand-cream/40 p-5 sm:p-6 rounded-3xl border border-brand-gold/25 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-brand-charcoal">
                Previous Orders &amp; Tracking
              </h3>
              <span className="text-xs text-brand-muted">
                {orders.length} {orders.length === 1 ? 'order' : 'orders'} placed
              </span>
            </div>

            {loadingOrders ? (
              <div className="p-8 text-center text-xs text-brand-muted">Loading your orders...</div>
            ) : orders.length === 0 ? (
              <div className="p-8 text-center bg-brand-ivory rounded-2xl border border-brand-gold/20 space-y-2">
                <Package className="w-8 h-8 text-brand-gold mx-auto" />
                <h4 className="font-serif text-sm font-semibold text-brand-charcoal">No Orders Placed Yet</h4>
                <p className="text-xs text-brand-muted max-w-sm mx-auto">
                  When you purchase cold-stabilized propolis nectars, soaps, or essential oils, your live order invoices and tracking details will appear here.
                </p>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="mt-2 px-4 py-2 bg-brand-charcoal text-brand-ivory rounded-full text-xs font-semibold hover:bg-brand-gold-dark transition-colors cursor-pointer"
                >
                  Explore Formulations
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 bg-white rounded-2xl border border-brand-gold/20 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-brand-charcoal">{ord.id}</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {ord.status || ord.orderStatus}
                        </span>
                        {ord.paymentStatus && (
                          <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-purple-50 text-[#5B0868] border border-purple-200">
                            {ord.paymentStatus}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-brand-muted">
                        Placed on {ord.date || (ord.createdAt ? new Date(ord.createdAt).toLocaleDateString('en-IN') : 'Recent')} via{' '}
                        {ord.paymentMethod === 'RAZORPAY'
                          ? 'Razorpay Online'
                          : ord.paymentMethod === 'DYNAMIC_UPI_QR'
                          ? 'Dynamic UPI QR'
                          : 'Cash on Delivery'}
                        {ord.razorpayPaymentId ? ` (${ord.razorpayPaymentId})` : ''}
                      </p>
                      <p className="text-xs font-medium text-brand-charcoal">
                        {(ord.items || []).map((i) => `${i.quantity}x ${i.title}`).join(', ')}
                      </p>
                      {ord.shippingAddress?.pincode && (
                        <p className="text-[11px] text-gray-500">
                          Ship to: {ord.shippingAddress.city || ''}{' '}
                          {ord.shippingAddress.pincode ? `- ${ord.shippingAddress.pincode}` : ''}
                        </p>
                      )}
                      {ord.awbCode && (
                        <p className="text-[11px] font-mono text-emerald-800">
                          {ord.courierName || 'Courier Dispatch'} • AWB: {ord.awbCode}
                          {ord.estimatedDelivery ? ` • ETA: ${ord.estimatedDelivery}` : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-right mr-1">
                        <span className="text-[10px] text-brand-muted block">Invoice Total</span>
                        <span className="font-serif text-base font-bold text-brand-charcoal">
                          ₹{Number(ord.total || 0).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleReorder(ord)}
                        className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-[#5B0868] text-[#5B0868] hover:text-white border border-purple-200 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reorder</span>
                      </button>

                      <a
                        href={`https://wa.me/919963075000?text=${encodeURIComponent(
                          `Hello Good Bee Support, I would like a dispatch update on order #${ord.id}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-full bg-brand-cream border border-brand-gold/30 text-emerald-800 hover:bg-emerald-50 transition-colors"
                        title="Track via WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WISHLIST */}
        {activeTab === 'wishlist' && (
          <div className="bg-brand-cream/40 p-5 sm:p-6 rounded-3xl border border-brand-gold/25 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-brand-charcoal">
                Saved Wishlist Formulations
              </h3>
              <span className="text-xs text-brand-muted">{wishlistProducts.length} saved</span>
            </div>

            {wishlistProducts.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-brand-gold/20 space-y-2">
                <Heart className="w-8 h-8 text-[#5B0868] mx-auto" />
                <h4 className="font-serif text-sm font-semibold text-brand-charcoal">No Wishlist Items Yet</h4>
                <p className="text-xs text-brand-muted max-w-sm mx-auto">
                  Tap the heart icon on any product card to save it here for quick purchasing later.
                </p>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="mt-2 px-4 py-2 bg-[#5B0868] text-white rounded-full text-xs font-semibold hover:bg-[#480653] transition-colors cursor-pointer"
                >
                  Browse Storefront
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {wishlistProducts.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-brand-gold/25 p-4 flex gap-3.5 items-center shadow-2xs"
                  >
                    <img
                      src={product.image}
                      alt={product.title}
                      className="w-16 h-16 rounded-xl object-contain bg-[#FAF7F2] p-1 border border-brand-gold/20 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <p className="font-serif text-sm font-semibold text-brand-charcoal truncate">
                        {product.title}
                      </p>
                      <p className="text-xs font-bold text-[#1A1918]">
                        ₹{product.price.toLocaleString('en-IN')}
                      </p>
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(product, 1, true);
                            onNavigateHome?.();
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-gray-200 text-[10px] font-bold uppercase text-[#5B0868] hover:bg-purple-50 flex items-center gap-1 cursor-pointer"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (onBuyNow) {
                              onBuyNow(product, 1);
                            } else {
                              addToCart(product, 1, false);
                              onNavigateHome?.();
                              window.location.hash = '#checkout';
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#5B0868] text-white text-[10px] font-bold uppercase hover:bg-[#480653] flex items-center gap-1 cursor-pointer"
                        >
                          <Zap className="w-3 h-3 text-amber-300" />
                          <span>Buy</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromWishlist(product.id)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 cursor-pointer ml-auto"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: EDITABLE ACCOUNT DETAILS */}
        {activeTab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-gold/25 shadow-xs space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
              <div>
                <h3 className="font-serif text-xl font-semibold text-brand-charcoal">
                  Editable Account Details &amp; Default Address
                </h3>
                <p className="text-xs text-brand-muted">
                  Updates sync directly to your Good Bee profile and auto-fill future checkouts.
                </p>
              </div>
              <button
                type="button"
                onClick={requestGpsLocation}
                disabled={detecting}
                className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#5B0868] border border-purple-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{detecting ? 'Detecting GPS...' : 'Auto-Detect Pincode'}</span>
              </button>
            </div>

            {profileStatus.message && (
              <div
                className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                  profileStatus.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {profileStatus.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                )}
                <span>{profileStatus.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block mb-1 font-semibold text-brand-charcoal">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-[16px] sm:text-xs"
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="block mb-1 font-semibold text-brand-charcoal">Email Address</label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full p-2.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed text-[16px] sm:text-xs"
                />
              </div>

              <div>
                <label className="block mb-1 font-semibold text-brand-charcoal">Mobile / WhatsApp Number</label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-[16px] sm:text-xs"
                  placeholder="+91 9876543210"
                />
              </div>

              <div>
                <label className="block mb-1 font-semibold text-brand-charcoal">Delivery Pincode</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={profileForm.pincode}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      pincode: e.target.value.replace(/\D/g, '').slice(0, 6)
                    })
                  }
                  className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-[16px] sm:text-xs"
                  placeholder="6-digit pincode (e.g. 560001)"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-brand-charcoal">Street Address / Landmark</label>
                <input
                  type="text"
                  value={profileForm.street}
                  onChange={(e) => setProfileForm({ ...profileForm, street: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-[16px] sm:text-xs"
                  placeholder="Flat / Building / Street / Area"
                />
              </div>

              <div>
                <label className="block mb-1 font-semibold text-brand-charcoal">City</label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-[16px] sm:text-xs"
                  placeholder="City"
                />
              </div>

              <div>
                <label className="block mb-1 font-semibold text-brand-charcoal">State</label>
                <input
                  type="text"
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-[16px] sm:text-xs"
                  placeholder="State"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-3 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold uppercase tracking-wider shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? 'Saving Changes...' : 'Save Account Details'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: CUSTOMER CARE */}
        {activeTab === 'care' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 bg-white p-6 rounded-3xl border border-brand-gold/25 shadow-xs space-y-5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#5B0868]">
                  Direct Concierge Support
                </span>
                <h3 className="font-serif text-2xl font-semibold text-brand-charcoal mt-1">
                  Good Bee Customer Care
                </h3>
                <p className="text-xs text-brand-muted mt-1">
                  Reach our formulation specialists for order tracking, skincare routine advice, or damaged-parcel replacements.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <a
                  href={`https://wa.me/919963075000?text=${encodeURIComponent(
                    `Hello Good Bee Customer Care, I need assistance with my account (${user?.email || ''}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100/70 transition-colors flex items-start gap-3"
                >
                  <MessageCircle className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-emerald-950">WhatsApp Concierge</p>
                    <p className="text-emerald-800 mt-0.5">+91-9963075000</p>
                    <span className="text-[10px] font-bold uppercase text-emerald-700 inline-block mt-1">
                      Chat Now →
                    </span>
                  </div>
                </a>

                <a
                  href="mailto:care@goodbee.in?subject=Good%20Bee%20Customer%20Support"
                  className="p-4 rounded-2xl bg-[#FAF7F2] border border-brand-gold/30 hover:bg-purple-50 transition-colors flex items-start gap-3"
                >
                  <Mail className="w-5 h-5 text-[#5B0868] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-brand-charcoal">Email Support</p>
                    <p className="text-gray-700 mt-0.5">care@goodbee.in</p>
                    <span className="text-[10px] font-bold uppercase text-[#5B0868] inline-block mt-1">
                      Write to Us →
                    </span>
                  </div>
                </a>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-brand-gold/20 space-y-2 text-xs text-gray-700">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#5B0868]" />
                  <span>
                    <strong>Support Hours:</strong> Mon – Sat, 9:30 AM – 7:00 PM IST
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#5B0868]" />
                  <span>
                    <strong>Studio Address:</strong> Good Bee Skincare Studio, Bengaluru, Karnataka, India
                  </span>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 bg-white p-6 rounded-3xl border border-brand-gold/25 shadow-xs space-y-4">
              <h4 className="font-serif text-lg font-semibold text-brand-charcoal">Quick Help Topics</h4>
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    q: 'How do I track an order?',
                    a: 'Open Previous Orders or tap Track Order in the menu using your Order ID (e.g. GB-ORD-...) or phone number.'
                  },
                  {
                    q: 'What if a bottle leaks in transit?',
                    a: 'Share a photo on WhatsApp (+91-9963075000) within 48 hours of delivery for a complimentary replacement.'
                  },
                  {
                    q: 'How do Bee-Coins work?',
                    a: 'You earn 1 Bee-Coin per ₹20 spent on verified orders; each Bee-Coin is redeemable as ₹1 off future formulations.'
                  }
                ].map((faq) => (
                  <div key={faq.q} className="p-3 rounded-xl bg-[#FAF7F2] border border-brand-gold/20 space-y-1">
                    <p className="font-bold text-brand-charcoal">{faq.q}</p>
                    <p className="text-gray-600 leading-relaxed">{faq.a}</p>
                  </div>
                ))}

                {onOpenTrackOrder && (
                  <button
                    type="button"
                    onClick={onOpenTrackOrder}
                    className="w-full py-2.5 rounded-xl bg-[#5B0868] text-white font-bold text-xs uppercase tracking-wider hover:bg-[#480653] cursor-pointer"
                  >
                    Open Live Order Tracker
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: STORE POLICIES */}
        {activeTab === 'policies' && (
          <div className="space-y-3">
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-brand-gold/25 shadow-xs space-y-3">
              <h3 className="font-serif text-xl font-semibold text-brand-charcoal">
                Good Bee Store Policies &amp; Legal Transparency
              </h3>
              <p className="text-xs text-brand-muted">
                Clear commitments covering pan-India shipping, damage replacements, location privacy, and natural purity standards.
              </p>

              <div className="space-y-2.5 pt-2">
                {policies.map((pol) => {
                  const isOpen = expandedPolicy === pol.id;
                  return (
                    <div
                      key={pol.id}
                      className="rounded-2xl border border-brand-gold/25 bg-[#FAF7F2]/60 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedPolicy(isOpen ? null : pol.id)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-purple-50/40 transition-colors"
                      >
                        <div>
                          <h4 className="font-serif text-base font-semibold text-brand-charcoal">
                            {pol.title}
                          </h4>
                          <p className="text-xs text-gray-600 mt-0.5">{pol.summary}</p>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-[#5B0868] flex-shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0" />
                        )}
                      </button>

                      {isOpen && Array.isArray(pol.sections) && (
                        <div className="px-5 pb-4 pt-1 border-t border-brand-gold/15 bg-white space-y-2">
                          <ul className="list-disc pl-5 space-y-1.5 text-xs text-gray-700 leading-relaxed">
                            {pol.sections.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
