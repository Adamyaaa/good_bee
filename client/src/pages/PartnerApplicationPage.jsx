import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  FlaskConical,
  Megaphone,
  Truck,
  Image as ImageIcon,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
  UserCheck,
  LogIn
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../utils/mediaUrl';
import PasswordStrengthMeter from '../components/common/PasswordStrengthMeter';
import { validatePasswordForRegistration } from '../utils/passwordStrength';

const ROLE_OPTIONS = [
  {
    id: 'DEALER',
    title: 'Wholesaler / Stockist',
    badge: 'B2B Desk',
    summary: 'Place bulk purchase orders with tiered partner margins and Net-30 credit lines.',
    icon: Building2
  },
  {
    id: 'PRODUCER',
    title: 'Botanical Vendor / Lab',
    badge: 'Supplier',
    summary: 'Submit small-batch botanical formulations, batch COAs, and fulfill restock POs.',
    icon: FlaskConical
  },
  {
    id: 'PROMOTER',
    title: 'Promoter & Brand Affiliate',
    badge: 'Affiliate',
    summary: 'Receive a unique referral code, attribution links, and commission payouts.',
    icon: Megaphone
  },
  {
    id: 'DELIVERY_PARTNER',
    title: 'Delivery Fleet Partner',
    badge: 'Logistics',
    summary: 'Handle regional pickups, route dispatches, and live order delivery updates.',
    icon: Truck
  },
  {
    id: 'MEDIA_MANAGER',
    title: 'Media & Storefront Lead',
    badge: 'CMS & Stock',
    summary: 'Curate product photography, editorial copy, and stock threshold alerts.',
    icon: ImageIcon
  }
];

const ROLE_LABELS = {
  CUSTOMER: 'Customer Account',
  DEALER: 'Wholesaler / Stockist',
  PRODUCER: 'Botanical Vendor / Lab',
  PROMOTER: 'Promoter & Brand Affiliate',
  DELIVERY_PARTNER: 'Delivery Fleet Partner',
  MEDIA_MANAGER: 'Media & Storefront Lead',
  ADMIN: 'Store Administrator'
};

export default function PartnerApplicationPage({ onBack, onOpenPortal }) {
  const { user, token, login, applyAuthSession, refreshSession } = useAuth();

  // Guest mode: 'create_and_apply' (creates CUSTOMER account + PENDING application) vs 'signin_first'
  const [guestMode, setGuestMode] = useState('create_and_apply');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Application form state
  const [requestedRole, setRequestedRole] = useState('DEALER');
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [city, setCity] = useState(user?.city || '');
  const [stateName, setStateName] = useState(user?.state || '');

  // Role-specific fields
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [gstNumber, setGstNumber] = useState(user?.gstNumber || '');
  const [requestedTier, setRequestedTier] = useState('Gold Tier Partner');
  const [labCertId, setLabCertId] = useState(user?.labCertId || '');
  const [vehicleType, setVehicleType] = useState(user?.vehicleType || '');
  const [vehicleNumber, setVehicleNumber] = useState(user?.vehicleNumber || '');
  const [deliveryZone, setDeliveryZone] = useState(user?.deliveryZone || '');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [experienceNotes, setExperienceNotes] = useState('');

  // Validation & submission state (errors shown only after blur or submit)
  const [touched, setTouched] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [myApplications, setMyApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(false);

  const formRef = useRef(null);

  // Sync profile fields when user logs in
  useEffect(() => {
    if (user) {
      setName((prev) => user.name || prev);
      setEmail(user.email || '');
      setPhone((prev) => user.phone || prev);
      setCity((prev) => user.city || prev);
      setStateName((prev) => user.state || prev);
      setCompanyName((prev) => user.companyName || prev);
      setGstNumber((prev) => user.gstNumber || prev);
      if (user.role === requestedRole) {
        const nextRole = ROLE_OPTIONS.find((r) => r.id !== user.role)?.id || 'DEALER';
        setRequestedRole(nextRole);
      }
    }
  }, [user?.id, user?.role]);

  const loadMyApplications = async (activeToken = token) => {
    if (!activeToken) {
      setMyApplications([]);
      return;
    }
    setLoadingApps(true);
    try {
      const res = await fetch('/api/v1/auth/role-applications', {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMyApplications(Array.isArray(data.applications) ? data.applications : []);
      }
    } catch {
      // Ignore transient load error
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadMyApplications(token);
    } else {
      setMyApplications([]);
    }
  }, [token, user?.id]);

  const validateSingleField = (fieldName, values) => {
    const v = values || {
      name,
      email,
      password,
      companyName,
      vehicleType,
      deliveryZone,
      portfolioUrl,
      requestedRole
    };

    switch (fieldName) {
      case 'name':
        if (!user && !String(v.name || '').trim()) return 'Enter your full legal name.';
        return '';
      case 'email':
        if (!user) {
          const clean = String(v.email || '').trim();
          if (!clean) return 'Enter your email address.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return 'Enter an email address in the format you@example.com.';
        }
        return '';
      case 'password':
        if (!user) {
          const pwCheck = validatePasswordForRegistration(v.password || '');
          if (!pwCheck.isValid) return pwCheck.message;
        }
        return '';
      case 'companyName':
        if ((v.requestedRole === 'DEALER' || v.requestedRole === 'PRODUCER') && !String(v.companyName || '').trim()) {
          return v.requestedRole === 'DEALER'
            ? 'Enter your business or wholesale firm name.'
            : 'Enter your apiary, farm, or laboratory name.';
        }
        return '';
      case 'vehicleType':
        if (v.requestedRole === 'DELIVERY_PARTNER' && !String(v.vehicleType || '').trim()) {
          return 'Enter your delivery vehicle type (e.g. Electric Scooter, Van).';
        }
        return '';
      case 'deliveryZone':
        if (v.requestedRole === 'DELIVERY_PARTNER' && !String(v.deliveryZone || '').trim()) {
          return 'Enter the city or delivery zone you can cover.';
        }
        return '';
      case 'portfolioUrl':
        if (String(v.portfolioUrl || '').trim() && !/^https?:\/\/.+/i.test(String(v.portfolioUrl).trim())) {
          return 'Enter a full URL starting with http:// or https://.';
        }
        return '';
      default:
        return '';
    }
  };

  const handleFieldBlur = (fieldName) => {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const err = validateSingleField(fieldName);
    setFieldErrors((prev) => ({ ...prev, [fieldName]: err }));
  };

  const handleFieldChange = (fieldName, nextValue, setter) => {
    setter(nextValue);
    if (touched[fieldName] || fieldErrors[fieldName]) {
      const nextErr = validateSingleField(fieldName, {
        name,
        email,
        password,
        companyName,
        vehicleType,
        deliveryZone,
        portfolioUrl,
        requestedRole,
        [fieldName]: nextValue
      });
      setFieldErrors((prev) => ({ ...prev, [fieldName]: nextErr }));
    }
  };

  const handleInlineSignIn = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const signedIn = await login(loginEmail, loginPassword);
      setSubmitSuccess(`Signed in as ${signedIn.name}. Review your pre-filled details below to submit.`);
    } catch (err) {
      setLoginError(err.message || 'Incorrect credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRefreshStatus = async () => {
    await refreshSession();
    await loadMyApplications();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    const fieldsToCheck = ['name', 'email', 'password', 'companyName', 'vehicleType', 'deliveryZone', 'portfolioUrl'];
    const nextErrors = {};
    const nextTouched = { ...touched };

    for (const f of fieldsToCheck) {
      nextTouched[f] = true;
      const err = validateSingleField(f);
      if (err) nextErrors[f] = err;
    }

    setTouched(nextTouched);
    setFieldErrors(nextErrors);

    const firstInvalidField = fieldsToCheck.find((f) => nextErrors[f]);
    if (firstInvalidField) {
      const el = formRef.current?.querySelector(`[name="${firstInvalidField}"]`);
      el?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      const res = await fetch('/api/v1/auth/role-applications', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          requestedRole,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          ...(user ? {} : { password }),
          city: city.trim(),
          state: stateName.trim(),
          companyName: companyName.trim(),
          gstNumber: gstNumber.trim().toUpperCase(),
          labCertId: labCertId.trim().toUpperCase(),
          vehicleType: vehicleType.trim(),
          vehicleNumber: vehicleNumber.trim().toUpperCase(),
          deliveryZone: deliveryZone.trim(),
          requestedTier: requestedRole === 'DEALER' ? requestedTier : '',
          portfolioUrl: portfolioUrl.trim(),
          experienceNotes: experienceNotes.trim()
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit partner application.');
      }

      // If a new CUSTOMER account was created alongside the application, persist their normal CUSTOMER session
      if (data.token && data.user) {
        applyAuthSession(data.user, data.token);
        await loadMyApplications(data.token);
      } else {
        await loadMyApplications();
      }

      setSubmitSuccess(
        data.message ||
          'Application submitted! Your account remains a Customer account until approved by an Administrator.'
      );
      setExperienceNotes('');
      setPortfolioUrl('');
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const pendingForSelected = myApplications.some(
    (app) => app.requestedRole === requestedRole && app.status === 'PENDING'
  );
  const alreadyHasSelectedRole = user?.role === requestedRole;

  return (
    <div className="min-h-screen pt-[88px] sm:pt-[96px] bg-[#FAF7F2] flex flex-col justify-between selection:bg-purple-100 selection:text-purple-900">
      {/* Top Return Bar */}
      <nav className="px-4 sm:px-6 py-3 max-w-7xl mx-auto w-full flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-700 hover:text-[#5B0868] transition-colors p-2 rounded-xl hover:bg-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Storefront</span>
        </button>

        <div className="flex items-center gap-2">
          <img
            src={resolveMediaUrl('/assets/goodbee-bee-mark-gold.png')}
            alt="Good Bee Emblem"
            className="h-8 w-auto object-contain"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = resolveMediaUrl('/assets/goodbee-bee-mark.png');
            }}
          />
          <span className="font-serif text-lg font-bold tracking-[0.14em] text-gray-900 hidden sm:inline">
            GOOD BEE
          </span>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Editorial Workflow Overview */}
          <aside className="lg:col-span-4 bg-[#5B0868] text-white rounded-3xl p-7 sm:p-8 space-y-6 shadow-xl">
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300 block">
                Partner Onboarding &amp; Role Upgrades
              </span>
              <h1 id="partner-app-heading" className="font-serif text-2xl sm:text-3xl font-medium leading-tight">
                Apply for a Good Bee Partner Account
              </h1>
              <p className="text-xs text-purple-100/90 leading-relaxed">
                Start with a standard Good Bee Customer account and apply for Wholesale Dealer, Botanical Vendor, Promoter, Delivery Fleet, or Media privileges.
              </p>
            </div>

            <ol className="space-y-3.5 pt-4 border-t border-white/15 text-xs">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-white/15 text-amber-300 font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <div>
                  <p className="font-bold text-white">Submit Your Application</p>
                  <p className="text-purple-100/80 mt-0.5">
                    Choose your partner role and share your business, farm, vehicle, or channel details.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-white/15 text-amber-300 font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <p className="font-bold text-white">Admin Verification Gate</p>
                  <p className="text-purple-100/80 mt-0.5">
                    Your account remains a standard Customer Account with zero partner access until reviewed.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-white/15 text-amber-300 font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <div>
                  <p className="font-bold text-white">Partner Desk Unlocked</p>
                  <p className="text-purple-100/80 mt-0.5">
                    Once Admin approves, your same Good Bee login automatically upgrades with your dedicated portal and codes.
                  </p>
                </div>
              </li>
            </ol>

            <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 text-[11px] text-purple-100 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                All partner upgrades require explicit Store Administrator approval before B2B pricing, catalog publishing, or fleet actions become active.
              </span>
            </div>
          </aside>

          {/* Right Form & Application Status Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Signed-in Status & Application Tracker */}
            {user ? (
              <section
                aria-label="Account and application status"
                className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-purple-100 text-[#5B0868] font-bold text-sm flex items-center justify-center border border-purple-200">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-500">
                        {user.email} • Current Account:{' '}
                        <span className="font-bold text-[#5B0868]">{ROLE_LABELS[user.role] || user.role}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRefreshStatus}
                      className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingApps ? 'animate-spin' : ''}`} />
                      <span>Refresh Status</span>
                    </button>
                    {user.role !== 'CUSTOMER' && onOpenPortal && (
                      <button
                        type="button"
                        onClick={() => onOpenPortal(user.role)}
                        className="px-3.5 py-1.5 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Open My {ROLE_LABELS[user.role] || user.role}</span>
                      </button>
                    )}
                  </div>
                </div>

                {myApplications.length > 0 && (
                  <div className="space-y-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      Your Submitted Applications ({myApplications.length})
                    </h2>
                    <div className="space-y-2">
                      {myApplications.map((app) => (
                        <div
                          key={app.id}
                          className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-brand-gold/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-gray-900">
                                {ROLE_LABELS[app.requestedRole] || app.requestedRole}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                  app.status === 'APPROVED'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : app.status === 'REJECTED'
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {app.status === 'APPROVED' && <CheckCircle2 className="w-3 h-3" />}
                                {app.status === 'REJECTED' && <XCircle className="w-3 h-3" />}
                                {app.status === 'PENDING' && <Clock className="w-3 h-3" />}
                                <span>{app.status === 'PENDING' ? 'Pending Admin Approval' : app.status}</span>
                              </span>
                            </div>
                            {app.companyName && (
                              <p className="text-[11px] text-gray-600">Entity: {app.companyName}</p>
                            )}
                            {app.adminNotes && (
                              <p className="text-[11px] text-purple-900 italic">Admin Note: "{app.adminNotes}"</p>
                            )}
                          </div>
                          <span className="text-[11px] text-gray-500 font-mono">
                            {app.createdAt ? new Date(app.createdAt).toLocaleDateString('en-IN') : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            ) : (
              /* Guest Toggle: New Customer + Apply OR Existing Customer Sign In */
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-gray-900">
                      How would you like to apply?
                    </h2>
                    <p className="text-xs text-gray-500">
                      Applications link to a Good Bee account so Admin approval upgrades your login automatically.
                    </p>
                  </div>
                  <div className="flex bg-gray-100 p-1 rounded-xl self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setGuestMode('create_and_apply');
                        setLoginError('');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        guestMode === 'create_and_apply' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      New Account &amp; Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGuestMode('signin_first');
                        setSubmitError('');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        guestMode === 'signin_first' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Sign In First
                    </button>
                  </div>
                </div>

                {guestMode === 'signin_first' && (
                  <form onSubmit={handleInlineSignIn} className="pt-3 border-t border-gray-100 space-y-3" method="POST">
                    {loginError && (
                      <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{loginError}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="partner-signin-email" className="block text-xs font-bold text-gray-700 mb-1">
                          Existing Good Bee Email
                        </label>
                        <input
                          id="partner-signin-email"
                          name="loginEmail"
                          type="email"
                          required
                          autoComplete="username"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                        />
                      </div>
                      <div>
                        <label htmlFor="partner-signin-password" className="block text-xs font-bold text-gray-700 mb-1">
                          Password
                        </label>
                        <div className="relative">
                          <input
                            id="partner-signin-password"
                            name="loginPassword"
                            type={showLoginPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="Enter password"
                            className="w-full px-3.5 py-2.5 pr-10 text-[16px] sm:text-xs rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((prev) => !prev)}
                            aria-pressed={showLoginPassword}
                            aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 cursor-pointer"
                          >
                            {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="px-5 py-2.5 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{loginLoading ? 'Signing In...' : 'Sign In & Continue Application'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Admin Shortcut Card if logged in as ADMIN */}
            {user?.role === 'ADMIN' ? (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
                <h2 className="font-serif text-xl font-bold text-gray-900">
                  You are signed in as Store Administrator
                </h2>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Administrators review and approve partner applications from the User Roles &amp; Access tower. Open the Admin Suite to approve or decline incoming requests.
                </p>
                {onOpenPortal && (
                  <button
                    type="button"
                    onClick={() => onOpenPortal('ADMIN')}
                    className="px-5 py-3 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Go to Admin Approval Queue</span>
                  </button>
                )}
              </div>
            ) : (user || guestMode === 'create_and_apply') && (
              /* Main Partner Application Form */
              <form
                ref={formRef}
                onSubmit={handleSubmit}
                method="POST"
                noValidate
                aria-labelledby="partner-app-heading"
                className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-6"
              >
                {/* Live Region for Status / Error Feedback */}
                <div aria-live="polite" className="space-y-3">
                  {submitError && (
                    <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <span>{submitError}</span>
                    </div>
                  )}
                  {submitSuccess && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                      <span>{submitSuccess}</span>
                    </div>
                  )}
                </div>

                {/* 1. Role Selection Radio Group (2-5 options -> visible radios inside fieldset/legend) */}
                <fieldset className="space-y-3">
                  <legend className="text-sm font-serif font-bold text-gray-900 mb-1">
                    1. Select the Partner Account Type You Are Applying For <span aria-hidden="true" className="text-rose-600">*</span>
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ROLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const isSelected = requestedRole === opt.id;
                      const isCurrent = user?.role === opt.id;
                      return (
                        <label
                          key={opt.id}
                          htmlFor={`role-opt-${opt.id}`}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                            isSelected
                              ? 'border-[#5B0868] bg-purple-50/70 ring-1 ring-[#5B0868]/30'
                              : 'border-gray-200 hover:border-purple-300 bg-[#FAF7F2]/50'
                          } ${isCurrent ? 'opacity-60' : ''}`}
                        >
                          <input
                            id={`role-opt-${opt.id}`}
                            type="radio"
                            name="requestedRole"
                            value={opt.id}
                            checked={isSelected}
                            onChange={() => {
                              setRequestedRole(opt.id);
                              setSubmitError('');
                            }}
                            className="mt-1 accent-[#5B0868] cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                                <Icon className="w-3.5 h-3.5 text-[#5B0868] shrink-0" />
                                <span>{opt.title}</span>
                              </span>
                              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white border border-purple-200 text-[#5B0868]">
                                {isCurrent ? 'Current' : opt.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-600 mt-1 leading-relaxed">
                              {opt.summary}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 2. Applicant Account & Contact Details */}
                <fieldset className="space-y-4 pt-4 border-t border-gray-100">
                  <legend className="text-sm font-serif font-bold text-gray-900">
                    2. Applicant Contact &amp; Account Details
                  </legend>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="app-full-name" className="block text-xs font-bold text-gray-700 mb-1">
                        Full Legal Name <span aria-hidden="true" className="text-rose-600">*</span>
                      </label>
                      <input
                        id="app-full-name"
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onBlur={() => handleFieldBlur('name')}
                        onChange={(e) => handleFieldChange('name', e.target.value, setName)}
                        aria-invalid={fieldErrors.name ? 'true' : 'false'}
                        aria-describedby={fieldErrors.name ? 'app-name-error' : undefined}
                        placeholder="e.g. Radhika Deshmukh"
                        className={`gb-validated-field w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868] ${
                          fieldErrors.name ? 'user-invalid-fallback border-rose-500 bg-rose-50' : 'border-gray-300'
                        }`}
                      />
                      {fieldErrors.name && (
                        <div id="app-name-error" className="gb-field-error mt-1 text-[11px] text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Error: {fieldErrors.name}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="app-email" className="block text-xs font-bold text-gray-700 mb-1">
                        Email Address <span aria-hidden="true" className="text-rose-600">*</span>
                      </label>
                      <span id="app-email-hint" className="block text-[11px] text-gray-500 mb-1">
                        Format: you@example.com
                      </span>
                      <input
                        id="app-email"
                        name="email"
                        type="email"
                        required
                        disabled={Boolean(user)}
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={email}
                        onBlur={() => handleFieldBlur('email')}
                        onChange={(e) => handleFieldChange('email', e.target.value, setEmail)}
                        aria-invalid={fieldErrors.email ? 'true' : 'false'}
                        aria-describedby={fieldErrors.email ? 'app-email-hint app-email-error' : 'app-email-hint'}
                        placeholder="partner@example.com"
                        className={`gb-validated-field w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868] ${
                          user
                            ? 'bg-gray-100 border-gray-200 text-gray-600 cursor-not-allowed'
                            : fieldErrors.email
                            ? 'user-invalid-fallback border-rose-500 bg-rose-50'
                            : 'border-gray-300'
                        }`}
                      />
                      {fieldErrors.email && (
                        <div id="app-email-error" className="gb-field-error mt-1 text-[11px] text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Error: {fieldErrors.email}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="app-phone" className="block text-xs font-bold text-gray-700 mb-1">
                        Mobile / WhatsApp Number
                      </label>
                      <input
                        id="app-phone"
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                      />
                    </div>

                    {!user && (
                      <div>
                        <label htmlFor="app-password" className="block text-xs font-bold text-gray-700 mb-1">
                          Create Account Password <span aria-hidden="true" className="text-rose-600">*</span>
                        </label>
                        <span id="app-password-hint" className="block text-[11px] text-gray-500 mb-1">
                          Starts as a Customer account until Admin approves.
                        </span>
                        <div className="relative">
                          <input
                            id="app-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={8}
                            autoComplete="new-password"
                            value={password}
                            onBlur={() => handleFieldBlur('password')}
                            onChange={(e) => handleFieldChange('password', e.target.value, setPassword)}
                            aria-invalid={fieldErrors.password ? 'true' : 'false'}
                            aria-describedby={fieldErrors.password ? 'app-password-hint app-password-error' : 'app-password-hint'}
                            placeholder="Minimum 8 characters"
                            className={`gb-validated-field w-full px-3.5 py-2.5 pr-10 text-[16px] sm:text-xs rounded-xl border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868] ${
                              fieldErrors.password ? 'user-invalid-fallback border-rose-500 bg-rose-50' : 'border-gray-300'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-pressed={showPassword}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <PasswordStrengthMeter password={password} />
                        {fieldErrors.password && (
                          <div id="app-password-error" className="gb-field-error mt-1 text-[11px] text-rose-700 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Error: {fieldErrors.password}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <label htmlFor="app-city" className="block text-xs font-bold text-gray-700 mb-1">
                        City
                      </label>
                      <input
                        id="app-city"
                        name="city"
                        type="text"
                        autoComplete="address-level2"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Mumbai"
                        className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                      />
                    </div>

                    <div>
                      <label htmlFor="app-state" className="block text-xs font-bold text-gray-700 mb-1">
                        State / Region
                      </label>
                      <input
                        id="app-state"
                        name="state"
                        type="text"
                        autoComplete="address-level1"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="e.g. Maharashtra"
                        className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                      />
                    </div>
                  </div>
                </fieldset>

                {/* 3. Role-Specific Business / Operations Details */}
                <fieldset className="space-y-4 pt-4 border-t border-gray-100">
                  <legend className="text-sm font-serif font-bold text-gray-900">
                    3. {ROLE_LABELS[requestedRole]} Details
                  </legend>

                  {(requestedRole === 'DEALER' || requestedRole === 'PRODUCER' || requestedRole === 'PROMOTER') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="app-company-name" className="block text-xs font-bold text-gray-700 mb-1">
                          {requestedRole === 'DEALER'
                            ? 'Wholesale Business / Firm Name'
                            : requestedRole === 'PRODUCER'
                            ? 'Apiary / Botanical Lab Name'
                            : 'Brand / Creator Channel Name (Optional)'}
                          {(requestedRole === 'DEALER' || requestedRole === 'PRODUCER') && (
                            <span aria-hidden="true" className="text-rose-600"> *</span>
                          )}
                        </label>
                        <input
                          id="app-company-name"
                          name="companyName"
                          type="text"
                          required={requestedRole === 'DEALER' || requestedRole === 'PRODUCER'}
                          autoComplete="organization"
                          value={companyName}
                          onBlur={() => handleFieldBlur('companyName')}
                          onChange={(e) => handleFieldChange('companyName', e.target.value, setCompanyName)}
                          aria-invalid={fieldErrors.companyName ? 'true' : 'false'}
                          aria-describedby={fieldErrors.companyName ? 'app-company-error' : undefined}
                          placeholder={
                            requestedRole === 'DEALER'
                              ? 'e.g. Apex Botanical Distributors LLP'
                              : requestedRole === 'PRODUCER'
                              ? 'e.g. Wayanad Botanical Distilleries'
                              : 'e.g. Natural Glow Collective'
                          }
                          className={`gb-validated-field w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868] ${
                            fieldErrors.companyName ? 'user-invalid-fallback border-rose-500 bg-rose-50' : 'border-gray-300'
                          }`}
                        />
                        {fieldErrors.companyName && (
                          <div id="app-company-error" className="gb-field-error mt-1 text-[11px] text-rose-700 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Error: {fieldErrors.companyName}</span>
                          </div>
                        )}
                      </div>

                      {requestedRole === 'DEALER' && (
                        <>
                          <div>
                            <label htmlFor="app-gst" className="block text-xs font-bold text-gray-700 mb-1">
                              GSTIN Number (Optional)
                            </label>
                            <input
                              id="app-gst"
                              name="gstNumber"
                              type="text"
                              autoCorrect="off"
                              autoCapitalize="characters"
                              spellCheck={false}
                              value={gstNumber}
                              onChange={(e) => setGstNumber(e.target.value)}
                              placeholder="27AABCU9603R1ZM"
                              className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs font-mono rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label htmlFor="app-tier" className="block text-xs font-bold text-gray-700 mb-1">
                              Preferred Wholesale Tier
                            </label>
                            <select
                              id="app-tier"
                              name="requestedTier"
                              value={requestedTier}
                              onChange={(e) => setRequestedTier(e.target.value)}
                              className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border border-gray-300 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                            >
                              <option value="Silver Regional Hub">Silver Regional Hub (18% Base Margin)</option>
                              <option value="Gold Tier Partner">Gold Tier Partner (22% Base Margin)</option>
                              <option value="Platinum Apex Partner">Platinum Apex Partner (25% Base Margin)</option>
                            </select>
                          </div>
                        </>
                      )}

                      {requestedRole === 'PRODUCER' && (
                        <div>
                          <label htmlFor="app-lab-cert" className="block text-xs font-bold text-gray-700 mb-1">
                            Lab / Organic Certification ID (Optional)
                          </label>
                          <input
                            id="app-lab-cert"
                            name="labCertId"
                            type="text"
                            autoCorrect="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            value={labCertId}
                            onChange={(e) => setLabCertId(e.target.value)}
                            placeholder="e.g. LAB-ISO-9001-GB"
                            className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs font-mono rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {requestedRole === 'DELIVERY_PARTNER' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="app-vehicle-type" className="block text-xs font-bold text-gray-700 mb-1">
                          Vehicle Type <span aria-hidden="true" className="text-rose-600">*</span>
                        </label>
                        <input
                          id="app-vehicle-type"
                          name="vehicleType"
                          type="text"
                          required
                          value={vehicleType}
                          onBlur={() => handleFieldBlur('vehicleType')}
                          onChange={(e) => handleFieldChange('vehicleType', e.target.value, setVehicleType)}
                          aria-invalid={fieldErrors.vehicleType ? 'true' : 'false'}
                          aria-describedby={fieldErrors.vehicleType ? 'app-vehicle-error' : undefined}
                          placeholder="e.g. Electric Scooter"
                          className={`gb-validated-field w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868] ${
                            fieldErrors.vehicleType ? 'user-invalid-fallback border-rose-500 bg-rose-50' : 'border-gray-300'
                          }`}
                        />
                        {fieldErrors.vehicleType && (
                          <div id="app-vehicle-error" className="gb-field-error mt-1 text-[11px] text-rose-700 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Error: {fieldErrors.vehicleType}</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <label htmlFor="app-vehicle-number" className="block text-xs font-bold text-gray-700 mb-1">
                          Registration No. (Optional)
                        </label>
                        <input
                          id="app-vehicle-number"
                          name="vehicleNumber"
                          type="text"
                          autoCorrect="off"
                          autoCapitalize="characters"
                          spellCheck={false}
                          value={vehicleNumber}
                          onChange={(e) => setVehicleNumber(e.target.value)}
                          placeholder="MH-02-EE-4921"
                          className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs font-mono rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                        />
                      </div>

                      <div>
                        <label htmlFor="app-delivery-zone" className="block text-xs font-bold text-gray-700 mb-1">
                          Preferred Zone <span aria-hidden="true" className="text-rose-600">*</span>
                        </label>
                        <input
                          id="app-delivery-zone"
                          name="deliveryZone"
                          type="text"
                          required
                          value={deliveryZone}
                          onBlur={() => handleFieldBlur('deliveryZone')}
                          onChange={(e) => handleFieldChange('deliveryZone', e.target.value, setDeliveryZone)}
                          aria-invalid={fieldErrors.deliveryZone ? 'true' : 'false'}
                          aria-describedby={fieldErrors.deliveryZone ? 'app-zone-error' : undefined}
                          placeholder="e.g. South Mumbai Hub"
                          className={`gb-validated-field w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868] ${
                            fieldErrors.deliveryZone ? 'user-invalid-fallback border-rose-500 bg-rose-50' : 'border-gray-300'
                          }`}
                        />
                        {fieldErrors.deliveryZone && (
                          <div id="app-zone-error" className="gb-field-error mt-1 text-[11px] text-rose-700 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Error: {fieldErrors.deliveryZone}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {(requestedRole === 'PROMOTER' || requestedRole === 'MEDIA_MANAGER' || requestedRole === 'DEALER') && (
                    <div>
                      <label htmlFor="app-portfolio" className="block text-xs font-bold text-gray-700 mb-1">
                        Website, Storefront, or Social Profile URL (Optional)
                      </label>
                      <span id="app-portfolio-hint" className="block text-[11px] text-gray-500 mb-1">
                        Include https:// (e.g. https://instagram.com/yourhandle)
                      </span>
                      <input
                        id="app-portfolio"
                        name="portfolioUrl"
                        type="url"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={portfolioUrl}
                        onBlur={() => handleFieldBlur('portfolioUrl')}
                        onChange={(e) => handleFieldChange('portfolioUrl', e.target.value, setPortfolioUrl)}
                        aria-invalid={fieldErrors.portfolioUrl ? 'true' : 'false'}
                        aria-describedby={fieldErrors.portfolioUrl ? 'app-portfolio-hint app-portfolio-error' : 'app-portfolio-hint'}
                        placeholder="https://example.com"
                        className={`gb-validated-field w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868] ${
                          fieldErrors.portfolioUrl ? 'user-invalid-fallback border-rose-500 bg-rose-50' : 'border-gray-300'
                        }`}
                      />
                      {fieldErrors.portfolioUrl && (
                        <div id="app-portfolio-error" className="gb-field-error mt-1 text-[11px] text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Error: {fieldErrors.portfolioUrl}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label htmlFor="app-notes" className="block text-xs font-bold text-gray-700 mb-1">
                      Tell Us About Your Background &amp; Why You Are Applying (Optional)
                    </label>
                    <textarea
                      id="app-notes"
                      name="experienceNotes"
                      rows={3}
                      value={experienceNotes}
                      onChange={(e) => setExperienceNotes(e.target.value)}
                      placeholder="Share your store footprint, monthly order capacity, botanical sourcing experience, or audience reach..."
                      className="w-full px-3.5 py-2.5 text-[16px] sm:text-xs rounded-xl border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                    />
                  </div>
                </fieldset>

                {pendingForSelected && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      You already have a pending application for <strong>{ROLE_LABELS[requestedRole]}</strong> awaiting Admin review.
                    </span>
                  </div>
                )}

                {alreadyHasSelectedRole && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Your account already has <strong>{ROLE_LABELS[requestedRole]}</strong> access.
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-[11px] text-gray-500">
                    Submitting does not grant partner permissions immediately. Store Admin approval is required.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || pendingForSelected || alreadyHasSelectedRole}
                    className="px-6 py-3 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {submitting
                        ? 'Submitting Application...'
                        : user
                        ? 'Submit Partner Application'
                        : 'Create Customer Account & Apply'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="p-4 text-center text-[11px] text-gray-500">
        &copy; {new Date().getFullYear()} Good Bee Skincare Platform. All partner upgrades are Admin-verified.
      </footer>
    </div>
  );
}
