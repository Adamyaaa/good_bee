import React, { useState, useRef, useEffect } from 'react';
import {
  ShoppingBag,
  User,
  Search,
  Menu,
  X,
  Shield,
  Heart,
  Package,
  LogIn,
  UserPlus
} from 'lucide-react';
import { InstagramIcon, FacebookIcon, YoutubeIcon } from './SocialIcons';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export default function Navbar({
  onScrollTo,
  onSelectConcernNav,
  onOpenPortal,
  onOpenAuth,
  onOpenTrackOrder,
  onOpenSurprise,
  onSearch
}) {
  const { itemCount, setIsDrawerOpen } = useCart();
  const { user, logout } = useAuth();
  const { wishlistCount, setIsWishlistOpen } = useWishlist();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const accountMenuRef = useRef(null);
  const searchInputRef = useRef(null);

  const [siteContent, setSiteContent] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('goodbee_site_content') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const handleUpdate = () => {
      try {
        setSiteContent(JSON.parse(localStorage.getItem('goodbee_site_content') || '{}'));
      } catch {}
    };
    window.addEventListener('goodbee_site_content_updated', handleUpdate);
    return () => window.removeEventListener('goodbee_site_content_updated', handleUpdate);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountDropdownOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setAccountDropdownOpen(false);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [searchOpen]);

  const rawNumber = siteContent.whatsappNumber;
  const phoneNumber = !rawNumber || rawNumber.includes('987654') ? '+91-9963075000' : rawNumber;
  const cleanWhatsappPhone = phoneNumber.replace(/[^0-9]/g, '');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchVal);
    }
    setSearchOpen(false);
    onScrollTo('formulations');
  };

  const navItems = [
    { label: 'Bestsellers', action: () => onScrollTo('bestsellers'), highlight: true },
    { label: 'By Concern', action: () => onScrollTo('shop-by-concern') },
    { label: 'Soaps & Body', action: () => onSelectConcernNav?.('body-soaps') },
    { label: 'Pure Oils', action: () => onSelectConcernNav?.('pure-oils') },
    { label: 'Hair & Scalp', action: () => onSelectConcernNav?.('hair-care') },
    { label: 'Face & Lips', action: () => onSelectConcernNav?.('face-care') },
    { label: 'Botanicals', action: () => onScrollTo('ingredients') },
    { label: 'Rituals', action: () => onScrollTo('how-to-apply') },
    { label: 'All Products', action: () => onScrollTo('formulations') }
  ];

  const getRoleDashboardLabel = (role) => {
    switch (role) {
      case 'ADMIN':
        return 'Store Control Tower';
      case 'DEALER':
        return 'Wholesale Desk';
      case 'PRODUCER':
        return 'Vendor & Lab Desk';
      case 'MEDIA_MANAGER':
        return 'Media & Stock Studio';
      case 'DELIVERY_PARTNER':
        return 'Fleet Logistics Console';
      case 'PROMOTER':
        return 'Promoter & Affiliate Desk';
      default:
        return 'My Orders & Account';
    }
  };

  const getRoleTitle = (role) => {
    switch (role) {
      case 'ADMIN':
        return 'Store Administrator';
      case 'DEALER':
        return 'Wholesaler Partner';
      case 'PRODUCER':
        return 'Botanical Vendor';
      case 'MEDIA_MANAGER':
        return 'Media & Stock Lead';
      case 'DELIVERY_PARTNER':
        return 'Delivery Fleet Partner';
      case 'PROMOTER':
        return 'Affiliate Partner';
      default:
        return 'Customer Account';
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 w-full apple-glass-chrome border-b border-brand-gold/20 transition-colors duration-200">
      {/* 1. Royal Good Bee Top Announcement Strip */}
      <div className="bg-[#5B0868] text-white py-1.5 px-3 text-[11px] font-medium">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 sm:gap-3 text-center">
          <span className="truncate">
            {siteContent.announcement || 'Complimentary Pan-India Shipping Above ₹999'}
          </span>
          <span className="hidden md:inline text-white/40" aria-hidden="true">•</span>
          <span className="hidden md:inline whitespace-nowrap text-white/90">
            20% OFF 4-Step Routines
          </span>
          <span className="text-white/40" aria-hidden="true">•</span>
          <button
            type="button"
            onClick={onOpenSurprise}
            className="px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white hover:text-[#5B0868] text-white text-[10px] font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
          >
            Claim 15% OFF
          </button>
          <a
            href={`https://wa.me/${cleanWhatsappPhone}?text=Hello%20Good%20Bee%20Concierge%2C%20I%20need%20assistance%20with%20natural%20skincare%20formulations.`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-block text-purple-100 hover:text-amber-100 underline underline-offset-2 text-[10px] font-semibold whitespace-nowrap flex-shrink-0"
          >
            Concierge →
          </a>
        </div>
      </div>

      {/* 2. Clean Single-Row Main Navbar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-14 sm:h-[62px]">
          {/* Left: Mobile Menu Toggle + Brand Wordmark */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-gray-700 hover:text-[#5B0868] hover:bg-purple-50 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => onScrollTo('hero')}
              className="flex items-center gap-2 group text-left cursor-pointer flex-shrink-0"
              aria-label="Good Bee Home"
            >
              <div className="h-7 sm:h-8 w-auto flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-300">
                <img
                  src={resolveMediaUrl('/assets/goodbee-bee-mark-gold.png')}
                  alt=""
                  className="h-full w-auto object-contain"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = resolveMediaUrl('/assets/goodbee-bee-mark.png');
                  }}
                />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-serif text-[17px] sm:text-[21px] tracking-[0.06em] font-bold text-[#1A1918]">
                  good bee
                </span>
                <span className="text-[8px] sm:text-[9px] tracking-[0.22em] uppercase text-[#9F8055] font-semibold mt-0.5">
                  100% Natural
                </span>
              </div>
            </button>
          </div>

          {/* Center: Clean Airy Category Links */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center justify-center gap-4 xl:gap-6 text-[13px] font-medium text-[#2D2B29] min-w-0"
          >
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className={`py-1.5 transition-colors cursor-pointer whitespace-nowrap relative after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-[#5B0868] after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-center ${
                  item.highlight
                    ? 'text-[#5B0868] font-semibold'
                    : 'hover:text-[#5B0868]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: Clean Outline Utility Icons (Search, Wishlist, Bag, Account) */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                searchOpen
                  ? 'bg-purple-50 text-[#5B0868]'
                  : 'text-[#1A1918] hover:text-[#5B0868] hover:bg-purple-50'
              }`}
              aria-label="Search products"
              aria-expanded={searchOpen}
            >
              <Search className="w-[18px] h-[18px] stroke-[1.75]" />
            </button>

            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              className="relative min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-[#1A1918] hover:text-[#5B0868] hover:bg-purple-50 transition-colors cursor-pointer"
              aria-label="View Wishlist"
            >
              <Heart
                className={`w-[18px] h-[18px] stroke-[1.75] ${
                  wishlistCount > 0 ? 'text-[#5B0868] fill-[#5B0868]/15' : ''
                }`}
              />
              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-[#5B0868] text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center border border-white">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="relative min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-[#1A1918] hover:text-[#5B0868] hover:bg-purple-50 transition-colors cursor-pointer"
              aria-label="View Shopping Bag"
            >
              <ShoppingBag className="w-[18px] h-[18px] stroke-[1.75]" />
              {itemCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-[#5B0868] text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center border border-white">
                  {itemCount}
                </span>
              )}
            </button>

            {/* Account Circle Trigger */}
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountDropdownOpen((prev) => !prev)}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-[#1A1918] hover:text-[#5B0868] hover:bg-purple-50 transition-colors cursor-pointer"
                aria-label={user ? 'Open account menu' : 'Log in or sign up'}
                aria-expanded={accountDropdownOpen}
              >
                {user ? (
                  <span className="w-7 h-7 rounded-full bg-purple-100 text-[#5B0868] font-bold text-xs flex items-center justify-center border border-purple-200">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </span>
                ) : (
                  <User className="w-[18px] h-[18px] stroke-[1.75]" />
                )}
              </button>

              {accountDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-brand-gold/30 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
                  {user ? (
                    <>
                      <div className="px-4 py-2.5 border-b border-brand-gold/20">
                        <p className="text-[11px] text-gray-500">Signed in as</p>
                        <p className="text-sm font-semibold text-[#1A1918] truncate">{user.name}</p>
                        <span className="inline-block mt-1 text-[10px] tracking-wider uppercase px-2 py-0.5 bg-purple-50 text-[#5B0868] border border-purple-200 font-bold rounded">
                          {getRoleTitle(user.role)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          onOpenPortal(user.role);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-gray-800 hover:bg-[#FAF7F2] flex items-center gap-2 font-medium cursor-pointer"
                      >
                        <Shield className="w-4 h-4 text-[#5B0868]" />
                        <span>{getRoleDashboardLabel(user.role)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          onOpenTrackOrder?.();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-gray-800 hover:bg-[#FAF7F2] flex items-center gap-2 font-medium cursor-pointer"
                      >
                        <Package className="w-4 h-4 text-[#5B0868]" />
                        <span>Track Order</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-rose-600 hover:bg-rose-50 font-medium cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="px-4 py-2.5 border-b border-brand-gold/20">
                        <p className="text-xs font-semibold text-[#1A1918]">Welcome to Good Bee</p>
                        <p className="text-[11px] text-gray-500">Orders, routines &amp; partner access</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          onOpenAuth ? onOpenAuth('login') : onOpenPortal('CUSTOMER');
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-gray-800 hover:bg-[#FAF7F2] flex items-center gap-2.5 font-semibold cursor-pointer"
                      >
                        <LogIn className="w-4 h-4 text-[#5B0868]" />
                        <span>Log In</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          onOpenAuth ? onOpenAuth('register') : onOpenPortal('CUSTOMER');
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-[#5B0868] hover:bg-purple-50 flex items-center gap-2.5 font-semibold cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4 text-[#5B0868]" />
                        <span>Create Account</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          onOpenTrackOrder?.();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-gray-700 hover:bg-[#FAF7F2] flex items-center gap-2.5 font-medium border-t border-brand-gold/20 cursor-pointer"
                      >
                        <Package className="w-4 h-4 text-gray-500" />
                        <span>Track Order</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Clean Search Bar Drawer */}
      {searchOpen && (
        <div className="border-t border-brand-gold/20 bg-[#FAF7F2] px-4 py-3 shadow-sm animate-in fade-in slide-in-from-top-2">
          <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                aria-label="Search soaps, essential oils, hydrosols, or powders"
                placeholder="Search cold-cured soaps, frankincense oil, lip balms, rose mist..."
                value={searchVal}
                onChange={(e) => {
                  setSearchVal(e.target.value);
                  onSearch?.(e.target.value);
                }}
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-brand-gold/30 text-[16px] sm:text-sm text-[#1A1918] placeholder-gray-400 focus:outline-none focus:border-[#5B0868] transition-colors"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-2 rounded-full text-gray-500 hover:bg-brand-cream cursor-pointer"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#FAF7F2] border-b border-brand-gold/25 px-5 py-5 space-y-1.5 text-[#1A1918] shadow-2xl max-h-[80dvh] overflow-y-auto animate-in slide-in-from-top-4">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                item.action();
              }}
              className={`w-full text-left text-sm py-2.5 px-2 rounded-lg border-b border-brand-gold/20 transition-colors cursor-pointer ${
                item.highlight ? 'font-semibold text-[#5B0868]' : 'font-medium text-gray-700 hover:text-[#5B0868]'
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenPortal(user?.role || 'CUSTOMER');
            }}
            className="w-full text-left text-sm font-semibold text-[#5B0868] py-2.5 px-2 border-b border-brand-gold/20 cursor-pointer"
          >
            {user ? getRoleDashboardLabel(user.role) : 'My Customer Account'}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenTrackOrder?.();
            }}
            className="w-full text-left text-sm font-medium text-gray-700 py-2.5 px-2 border-b border-brand-gold/20 flex items-center justify-between cursor-pointer"
          >
            <span>Track Order &amp; Delivery</span>
            <span className="text-xs text-[#5B0868] font-semibold">Live Hub →</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenSurprise?.();
            }}
            className="w-full text-left text-sm font-semibold text-amber-700 py-2.5 px-2 border-b border-brand-gold/20 cursor-pointer"
          >
            Claim Surprise Gift (15% OFF)
          </button>

          {!user && (
            <div className="pt-3 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth ? onOpenAuth('login') : onOpenPortal('CUSTOMER');
                }}
                className="flex-1 py-2.5 rounded-full border border-brand-gold/40 bg-white text-xs font-semibold text-[#1A1918] cursor-pointer"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth ? onOpenAuth('register') : onOpenPortal('CUSTOMER');
                }}
                className="flex-1 py-2.5 rounded-full bg-[#5B0868] text-white text-xs font-semibold cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          )}

          <div className="pt-4 flex items-center justify-between text-xs text-gray-600">
            <span className="font-semibold text-[#5B0868] uppercase tracking-wider text-[11px]">
              Follow Good Bee
            </span>
            <div className="flex items-center gap-2.5">
              <a
                href="https://instagram.com/goodbee.skincare"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-purple-50 text-[#5B0868] hover:bg-purple-100 transition-colors"
                aria-label="Good Bee Instagram"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
              <a
                href="https://facebook.com/goodbee.skincare"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-purple-50 text-[#5B0868] hover:bg-purple-100 transition-colors"
                aria-label="Good Bee Facebook"
              >
                <FacebookIcon className="w-4 h-4" />
              </a>
              <a
                href="https://youtube.com/@goodbee-skincare"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-purple-50 text-[#5B0868] hover:bg-purple-100 transition-colors"
                aria-label="Good Bee YouTube"
              >
                <YoutubeIcon className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
