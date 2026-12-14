import React, { useState } from 'react';
import { X, Shield, FlaskConical, Package, User, LogOut, ArrowLeft, Lock, AlertTriangle, Image as ImageIcon, Megaphone, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { resolveMediaUrl } from '../../utils/mediaUrl';

// Portals
import ProducerPortal from '../../pages/ProducerPortal';
import DealerPortal from '../../pages/DealerPortal';
import PromoterPortal from '../../pages/PromoterPortal';
import CustomerPortal from '../../pages/CustomerPortal';
import AdminDashboard from '../../pages/AdminDashboard';
import MediaManagerPortal from '../../pages/MediaManagerPortal';
import DeliveryPartnerPortal from '../../pages/DeliveryPartnerPortal';
import Login from '../../pages/Login';

export default function PortalModal({ initialRole = null, isOpen, onClose, onInstantBuy, onOpenTrackOrder, onOpenPartnerApplication }) {
  const { user, logout } = useAuth();
  const [requestedPortal, setRequestedPortal] = useState(initialRole || (user ? user.role : 'CUSTOMER'));

  React.useEffect(() => {
    if (initialRole) {
      setRequestedPortal(initialRole);
    }
  }, [initialRole]);

  if (!isOpen) return null;

  const currentRole = user ? user.role : requestedPortal;

  // Real Roles Configuration (All 7 Platform Roles)
  const ROLES = [
    { id: 'ADMIN', label: 'Admin Suite', badge: 'Control Tower', icon: Shield },
    { id: 'MEDIA_MANAGER', label: 'Media & Stock', badge: 'Creative Studio', icon: ImageIcon },
    { id: 'DELIVERY_PARTNER', label: 'Delivery Partner', badge: 'Logistics Fleet', icon: Truck },
    { id: 'PRODUCER', label: 'Vendor & Labs', badge: 'Supplier', icon: FlaskConical },
    { id: 'DEALER', label: 'Wholesale Desk', badge: 'B2B Bulk', icon: Package },
    { id: 'PROMOTER', label: 'Promoter Suite', badge: 'Affiliate Desk', icon: Megaphone },
    { id: 'CUSTOMER', label: 'My Account', badge: 'Customer Account', icon: User }
  ];

  // REAL ACCESS CONTROL ENFORCEMENT:
  // - If user is NOT logged in, show Login.
  // - If user IS logged in, verify if their role matches the requested portal:
  //   * ADMIN can view Admin Suite or inspect portals.
  //   * PRODUCER can ONLY access Vendor & Labs (PRODUCER).
  //   * DEALER can ONLY access Wholesale Desk (DEALER).
  //   * PROMOTER can ONLY access Promoter Suite (PROMOTER).
  //   * MEDIA_MANAGER can ONLY access Media Studio (MEDIA_MANAGER).
  //   * DELIVERY_PARTNER can ONLY access Fleet Logistics (DELIVERY_PARTNER).
  //   * CUSTOMER can ONLY access My Account (CUSTOMER).
  const isAuthorized = user && (user.role === 'ADMIN' || user.role === requestedPortal);

  // Role Isolation: Only show roles that belong to the user's account!
  const visibleRoles = user
    ? user.role === 'ADMIN'
      ? ROLES
      : ROLES.filter((r) => r.id === user.role)
    : ROLES.filter((r) => r.id === requestedPortal);

  const portalBadge = user?.role === 'CUSTOMER' 
    ? 'Customer Account' 
    : user?.role === 'PRODUCER' 
    ? 'Vendor Portal' 
    : user?.role === 'DEALER' 
    ? 'Wholesale Portal' 
    : user?.role === 'MEDIA_MANAGER'
    ? 'Media & Stock Studio'
    : user?.role === 'DELIVERY_PARTNER'
    ? 'Fleet Logistics Console'
    : user?.role === 'PROMOTER'
    ? 'Promoter Affiliate Hub'
    : 'Admin Console';

  const handleLogout = () => {
    logout();
    onClose();
    if (window.location.hash.startsWith('#portal=')) {
      window.history.pushState(null, '', window.location.pathname);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#FAF7F2] flex flex-col overflow-hidden animate-in fade-in duration-200">
      
      {/* 1. Portal Header Navigation */}
      <header className="bg-white border-b border-gray-200/80 shadow-xs flex-shrink-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3 sm:gap-6">
            
            {/* Left Brand & Portal Emblem */}
            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                onClick={onClose}
                className="flex items-center gap-2.5 group cursor-pointer text-left focus:outline-none"
                title="Return to Good Bee Storefront"
              >
                <div className="h-8 sm:h-9 w-auto flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                  <img
                    src={resolveMediaUrl('/assets/goodbee-bee-mark-gold.png')}
                    alt="Good Bee Emblem"
                    className="h-full w-auto object-contain"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = resolveMediaUrl('/assets/goodbee-bee-mark.png');
                    }}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg sm:text-xl font-bold tracking-[0.14em] text-[#1e1e1e] leading-none">
                      GOOD BEE
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-purple-50 text-[#5B0868] border border-purple-200">
                      {portalBadge}
                    </span>
                  </div>
                </div>
              </button>
            </div>

            {/* Center Role Navigation: ONLY shown if user is ADMIN or has multiple switchable portals */}
            {visibleRoles.length > 1 && (
              <nav className="hidden md:flex items-center gap-1.5 bg-gray-50/80 p-1 rounded-xl border border-gray-200">
                {visibleRoles.map((r) => {
                  const Icon = r.icon;
                  const isSelected = requestedPortal === r.id;

                  return (
                    <button
                      key={r.id}
                      onClick={() => setRequestedPortal(r.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#5B0868] text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{r.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Right Action Utilities (User, Return to Storefront) */}
            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
              {user && (
                <div className="hidden lg:flex flex-col text-right">
                  <span className="text-xs font-semibold text-gray-800 leading-tight">
                    {user.companyName || user.name || user.email}
                  </span>
                  <span className="text-[10px] text-purple-700 font-bold font-mono">
                    {user.role === 'CUSTOMER' ? 'Customer Account' : user.role === 'DEALER' ? 'Wholesaler' : user.role === 'PRODUCER' ? 'Botanical Vendor' : user.role === 'MEDIA_MANAGER' ? 'Media & Stock Lead' : user.role === 'DELIVERY_PARTNER' ? 'Delivery Partner' : user.role === 'PROMOTER' ? 'Affiliate Partner' : 'Admin'}
                  </span>
                </div>
              )}

              {user && (
                <button
                  onClick={handleLogout}
                  className="p-2 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={onClose}
                className="px-3.5 sm:px-4 py-2 bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-semibold uppercase tracking-wider rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Storefront</span>
              </button>
            </div>

          </div>

          {/* Mobile Role Switcher Strip: ONLY shown if user is ADMIN */}
          {visibleRoles.length > 1 && (
            <div className="md:hidden flex items-center gap-1 overflow-x-auto py-2 border-t border-gray-100 no-scrollbar">
              {visibleRoles.map((r) => {
                const Icon = r.icon;
                const isSelected = requestedPortal === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setRequestedPortal(r.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#5B0868] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>
          )}

        </div>
      </header>

      {/* 2. Main Scrollable Portal Canvas with Real Gating */}
      <main className="flex-1 overflow-y-auto bg-[#FAF7F2]">
        {!user ? (
          <div className="max-w-md mx-auto py-12 px-4">
            <Login
              defaultRole={requestedPortal}
              onLoggedIn={(u) => {
                if (u && u.role) {
                  setRequestedPortal(u.role);
                }
              }}
              onBack={onClose}
            />
          </div>
        ) : !isAuthorized ? (
          /* Real Access Denied Screen */
          <div className="max-w-md mx-auto py-16 px-4 text-center">
            <div className="p-8 bg-white rounded-3xl border border-gray-200/80 shadow-md space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h3 className="font-serif text-xl font-bold text-gray-900">
                Access Restricted
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                You are currently signed in as <strong>{user.name}</strong> ({user.email}) with the role of{' '}
                <span className="font-bold text-purple-800">
                  {user.role === 'CUSTOMER' ? 'Customer Account' : user.role}
                </span>.
              </p>
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-100 text-[11px] text-[#5B0868] text-left">
                <strong>Default Security Policy:</strong> New accounts default to Customer Accounts. If you are an authorized Botanical Vendor or Wholesale Distributor, your Good Bee Administrator must elevate your account in the Admin Tower before you can access this desk.
              </div>
              <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center flex-wrap">
                {user.role === 'CUSTOMER' && onOpenPartnerApplication && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPartnerApplication();
                    }}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#5B0868] rounded-xl hover:bg-[#480653] transition-colors cursor-pointer"
                  >
                    Apply for Partner / Dealer Upgrade
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRequestedPortal(user.role)}
                  className="px-4 py-2 text-xs font-bold text-[#5B0868] bg-purple-50 border border-purple-200 rounded-xl hover:bg-purple-100 transition-colors cursor-pointer"
                >
                  Go to My {user.role === 'CUSTOMER' ? 'Customer' : user.role} Portal
                </button>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors cursor-pointer"
                >
                  Sign in with Different ID
                </button>
              </div>
            </div>
          </div>
        ) : requestedPortal === 'ADMIN' ? (
          <AdminDashboard onNavigateHome={onClose} />
        ) : requestedPortal === 'MEDIA_MANAGER' ? (
          <MediaManagerPortal onNavigateHome={onClose} />
        ) : requestedPortal === 'DELIVERY_PARTNER' ? (
          <DeliveryPartnerPortal onNavigateHome={onClose} />
        ) : requestedPortal === 'PRODUCER' ? (
          <ProducerPortal onNavigateHome={onClose} />
        ) : requestedPortal === 'DEALER' ? (
          <DealerPortal onNavigateHome={onClose} />
        ) : requestedPortal === 'PROMOTER' ? (
          <PromoterPortal onNavigateHome={onClose} />
        ) : (
          <CustomerPortal
            onNavigateHome={onClose}
            onBuyNow={(prod, qty) => {
              onClose();
              onInstantBuy?.(prod, qty);
            }}
            onOpenTrackOrder={() => {
              onClose();
              onOpenTrackOrder?.();
            }}
            onOpenPartnerApplication={() => {
              onClose();
              onOpenPartnerApplication?.();
            }}
          />
        )}
      </main>

    </div>
  );
}
