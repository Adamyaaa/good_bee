import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Search,
  Shield,
  UserCheck,
  FlaskConical,
  Package,
  User,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Image as ImageIcon,
  Filter,
  Megaphone,
  Truck,
  ExternalLink,
  ClipboardCheck
} from 'lucide-react';

function getRoleBadge(role) {
  switch (role) {
    case 'ADMIN':
      return {
        label: 'Store Administrator',
        color: 'bg-purple-100 text-purple-900 border-purple-200',
        icon: Shield
      };
    case 'PRODUCER':
      return {
        label: 'Botanical Vendor / Lab',
        color: 'bg-emerald-100 text-emerald-900 border-emerald-200',
        icon: FlaskConical
      };
    case 'DEALER':
      return {
        label: 'Wholesaler / Stockist',
        color: 'bg-blue-100 text-blue-900 border-blue-200',
        icon: Package
      };
    case 'PROMOTER':
      return {
        label: 'Promoter & Affiliate',
        color: 'bg-pink-100 text-pink-900 border-pink-200',
        icon: Megaphone
      };
    case 'MEDIA_MANAGER':
      return {
        label: 'Media & Stock Lead',
        color: 'bg-violet-100 text-violet-900 border-violet-200',
        icon: ImageIcon
      };
    case 'DELIVERY_PARTNER':
      return {
        label: 'Delivery Partner',
        color: 'bg-sky-100 text-sky-900 border-sky-200',
        icon: Truck
      };
    default:
      return {
        label: 'Customer Account',
        color: 'bg-amber-100 text-amber-900 border-amber-200',
        icon: User
      };
  }
}

export default function RoleAccessManager({ token, onRoleUpdated }) {
  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [appFilter, setAppFilter] = useState('PENDING'); // 'PENDING', 'APPROVED', 'REJECTED', 'ALL'
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [decidingId, setDecidingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Direct Role promotion modal state
  const [selectedUser, setSelectedUser] = useState(null);
  const [newRole, setNewRole] = useState('DEALER');
  const [companyName, setCompanyName] = useState('');
  const [tier, setTier] = useState('Gold Tier Partner');
  const [commissionMarginPct, setCommissionMarginPct] = useState('22');

  // Application review dialog state
  const [reviewingApp, setReviewingApp] = useState(null);
  const [reviewDecision, setReviewDecision] = useState('APPROVE');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewTier, setReviewTier] = useState('Gold Tier Partner');
  const [reviewMargin, setReviewMargin] = useState('22');
  const [reviewDealerCode, setReviewDealerCode] = useState('');

  const roleDialogRef = useRef(null);
  const decisionDialogRef = useRef(null);
  const rolePressedOutsideRef = useRef(false);
  const decisionPressedOutsideRef = useRef(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [usersRes, appsRes] = await Promise.all([
        fetch('/api/v1/admin/users', { headers }),
        fetch('/api/v1/admin/role-applications', { headers })
      ]);

      if (usersRes.ok) {
        const data = await usersRes.json();
        setUsers(data.users || []);
        localStorage.setItem('goodbee_cloud_users', JSON.stringify(data.users || []));
      } else {
        const local = JSON.parse(localStorage.getItem('goodbee_cloud_users') || '[]');
        if (local.length > 0) setUsers(local);
      }

      if (appsRes.ok) {
        const appsData = await appsRes.json();
        setApplications(Array.isArray(appsData.applications) ? appsData.applications : []);
      }
    } catch {
      const local = JSON.parse(localStorage.getItem('goodbee_cloud_users') || '[]');
      if (local.length > 0) setUsers(local);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [token]);

  // Sync native <dialog> modal open/close state
  useEffect(() => {
    const dlg = roleDialogRef.current;
    if (!dlg) return;
    if (selectedUser && !dlg.open) {
      dlg.showModal();
    } else if (!selectedUser && dlg.open) {
      dlg.close();
    }
  }, [selectedUser]);

  useEffect(() => {
    const dlg = decisionDialogRef.current;
    if (!dlg) return;
    if (reviewingApp && !dlg.open) {
      dlg.showModal();
    } else if (!reviewingApp && dlg.open) {
      dlg.close();
    }
  }, [reviewingApp]);

  const isPointerOutsideDialog = (e, dlg) => {
    if (!dlg) return false;
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const openReviewModal = (app, decisionMode = 'APPROVE') => {
    setReviewingApp(app);
    setReviewDecision(decisionMode);
    const defaultTier = app.requestedTier || 'Gold Tier Partner';
    setReviewTier(defaultTier);
    const lowerTier = defaultTier.toLowerCase();
    setReviewMargin(lowerTier.includes('platinum') ? '25' : lowerTier.includes('silver') ? '18' : '22');
    setReviewDealerCode('');
    setReviewNotes(
      decisionMode === 'APPROVE'
        ? `Approved for ${app.requestedRole} partner access.`
        : ''
    );
    setErrorBanner('');
  };

  const handleDecideApplication = async (e) => {
    e.preventDefault();
    if (!reviewingApp) return;

    setDecidingId(reviewingApp.id);
    setErrorBanner('');
    try {
      const res = await fetch(`/api/v1/admin/role-applications/${reviewingApp.id}/decide`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          decision: reviewDecision,
          adminNotes: reviewNotes.trim(),
          ...(reviewDecision === 'APPROVE' && reviewingApp.requestedRole === 'DEALER'
            ? {
                tier: reviewTier,
                commissionMarginPct: Number(reviewMargin) || 22,
                ...(reviewDealerCode.trim() ? { dealerCode: reviewDealerCode.trim().toUpperCase() } : {})
              }
            : {})
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not process application decision.');
      }

      if (data.application) {
        setApplications((prev) => prev.map((a) => (a.id === reviewingApp.id ? data.application : a)));
      }
      if (data.user) {
        setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
      }

      setNotice(data.message || 'Application processed.');
      setReviewingApp(null);
      onRoleUpdated?.();
    } catch (err) {
      setErrorBanner(err.message || 'Failed to process application.');
    } finally {
      setDecidingId(null);
      setTimeout(() => setNotice(''), 5000);
    }
  };

  const handleUpdateRole = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;

    setUpdatingId(selectedUser.id);
    setErrorBanner('');
    try {
      const res = await fetch(`/api/v1/admin/users/${selectedUser.id}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          role: newRole,
          companyName: companyName || selectedUser.companyName,
          tier: newRole === 'DEALER' ? tier : undefined,
          commissionMarginPct: newRole === 'DEALER' ? Number(commissionMarginPct) || 22 : undefined
        })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setNotice(data.message || `Successfully updated ${selectedUser.name} to ${newRole}!`);
        if (data.user) {
          setUsers((prev) => prev.map((u) => (u.id === selectedUser.id ? data.user : u)));
        } else {
          setUsers((prev) =>
            prev.map((u) => (u.id === selectedUser.id ? { ...u, role: newRole, companyName, tier } : u))
          );
        }
        setSelectedUser(null);
        onRoleUpdated?.();
      } else {
        setErrorBanner(data.error || 'Failed to update user role.');
      }
    } catch {
      setErrorBanner('Network error while updating user role.');
    } finally {
      setUpdatingId(null);
      setTimeout(() => setNotice(''), 4000);
    }
  };

  const pendingAppsCount = applications.filter((a) => a.status === 'PENDING').length;
  const filteredApps = applications.filter((a) => (appFilter === 'ALL' ? true : a.status === appFilter));

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.companyName?.toLowerCase().includes(q) ||
      u.dealerCode?.toLowerCase().includes(q);
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6">
      {/* Header & Stats Banner */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-purple-50 text-[#5B0868]">
                <Users className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-serif font-bold text-gray-900">
                User Access, Partner Applications &amp; Role Elevation
              </h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              All new signups and footer applications start as{' '}
              <strong className="text-amber-800">Customer Accounts</strong>. Only Admin approval upgrades an account to Wholesaler, Vendor, Promoter, Delivery Fleet, or Media privileges.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchAll}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#5B0868] bg-purple-50 hover:bg-purple-100 rounded-xl border border-purple-200 transition-colors self-start cursor-pointer"
          >
            {loading ? 'Refreshing...' : `Refresh Users & Queue (${users.length})`}
          </button>
        </div>

        <div aria-live="polite">
          {notice && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{notice}</span>
            </div>
          )}
          {errorBanner && (
            <div role="alert" className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorBanner}</span>
            </div>
          )}
        </div>
      </div>

      {/* Partner & Role Upgrade Applications Queue */}
      <section aria-labelledby="partner-apps-queue-heading" className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
              <ClipboardCheck className="w-4 h-4" />
            </span>
            <div>
              <h3 id="partner-apps-queue-heading" className="font-serif text-lg font-bold text-gray-900">
                Partner &amp; Role Upgrade Applications ({pendingAppsCount} Pending)
              </h3>
              <p className="text-xs text-gray-500">
                Incoming requests submitted from the footer partner application form or Customer Portal.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: 'PENDING', label: `Pending (${pendingAppsCount})` },
              { id: 'APPROVED', label: 'Approved' },
              { id: 'REJECTED', label: 'Declined' },
              { id: 'ALL', label: `All (${applications.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAppFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  appFilter === tab.id
                    ? 'bg-[#5B0868] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {filteredApps.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-500">
              {appFilter === 'PENDING'
                ? 'No pending partner upgrade applications right now.'
                : 'No applications match this status filter.'}
            </div>
          ) : (
            filteredApps.map((app) => {
              const reqBadge = getRoleBadge(app.requestedRole);
              const ReqIcon = reqBadge.icon;
              const isPending = app.status === 'PENDING';

              return (
                <div
                  key={app.id}
                  className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs ${
                    isPending ? 'bg-amber-50/25' : 'bg-white'
                  }`}
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-gray-900">{app.applicantName}</span>
                      <span className="font-mono text-[11px] text-gray-500">{app.applicantEmail}</span>
                      {app.applicantPhone && (
                        <span className="text-[11px] text-gray-500">• {app.applicantPhone}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-700 border border-gray-200">
                        From: {app.currentRole}
                      </span>
                      <span className="text-gray-400">→</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold border uppercase tracking-wider ${reqBadge.color}`}
                      >
                        <ReqIcon className="w-3 h-3" />
                        <span>Requested: {reqBadge.label}</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          app.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : app.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                      >
                        {app.status === 'PENDING' && <Clock className="w-3 h-3" />}
                        {app.status === 'APPROVED' && <CheckCircle2 className="w-3 h-3" />}
                        {app.status === 'REJECTED' && <XCircle className="w-3 h-3" />}
                        <span>{app.status}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-700 pt-0.5">
                      {app.companyName && (
                        <span>
                          <strong>Entity:</strong> {app.companyName}
                        </span>
                      )}
                      {app.gstNumber && (
                        <span className="font-mono">
                          <strong>GSTIN:</strong> {app.gstNumber}
                        </span>
                      )}
                      {app.requestedTier && app.requestedRole === 'DEALER' && (
                        <span>
                          <strong>Tier:</strong> {app.requestedTier}
                        </span>
                      )}
                      {app.labCertId && (
                        <span className="font-mono">
                          <strong>Lab Cert:</strong> {app.labCertId}
                        </span>
                      )}
                      {app.vehicleType && (
                        <span>
                          <strong>Vehicle:</strong> {app.vehicleType} {app.vehicleNumber ? `(${app.vehicleNumber})` : ''}
                        </span>
                      )}
                      {app.deliveryZone && (
                        <span>
                          <strong>Zone:</strong> {app.deliveryZone}
                        </span>
                      )}
                      {(app.city || app.state) && (
                        <span>
                          <strong>Location:</strong> {[app.city, app.state].filter(Boolean).join(', ')}
                        </span>
                      )}
                      {app.portfolioUrl && /^https?:\/\//i.test(app.portfolioUrl) && (
                        <a
                          href={app.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#5B0868] hover:underline inline-flex items-center gap-1 font-semibold"
                        >
                          <span>Profile Link</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {app.experienceNotes && (
                      <p className="text-[11px] text-gray-600 bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-gray-200/70">
                        {app.experienceNotes}
                      </p>
                    )}

                    {app.adminNotes && (
                      <p className="text-[11px] text-purple-900 italic">
                        Decision Note: "{app.adminNotes}" {app.reviewedByName ? `(${app.reviewedByName})` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isPending ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openReviewModal(app, 'REJECT')}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold transition-colors cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => openReviewModal(app, 'APPROVE')}
                          className="px-4 py-2 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Review &amp; Approve</span>
                        </button>
                      </>
                    ) : (
                      <span className="text-[11px] text-gray-400 font-mono">
                        {app.reviewedAt ? new Date(app.reviewedAt).toLocaleDateString('en-IN') : 'Reviewed'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Filter and Search Bar for Existing Accounts */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users by name, email, or company..."
            aria-label="Search users"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-[#5B0868]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <Filter className="w-4 h-4 text-gray-400 shrink-0" />
          {['ALL', 'CUSTOMER', 'DEALER', 'PRODUCER', 'PROMOTER', 'MEDIA_MANAGER', 'DELIVERY_PARTNER', 'ADMIN'].map((rf) => (
            <button
              key={rf}
              type="button"
              onClick={() => setRoleFilter(rf)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                roleFilter === rf
                  ? 'bg-[#5B0868] text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {rf === 'ALL'
                ? 'All Roles'
                : rf === 'CUSTOMER'
                ? 'Customers'
                : rf === 'DEALER'
                ? 'Wholesalers'
                : rf === 'PRODUCER'
                ? 'Vendors'
                : rf === 'PROMOTER'
                ? 'Promoters'
                : rf === 'MEDIA_MANAGER'
                ? 'Media Leads'
                : rf === 'DELIVERY_PARTNER'
                ? 'Delivery'
                : 'Admins'}
            </button>
          ))}
        </div>
      </div>

      {/* Users List Table */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Customer / User</th>
                <th className="py-3 px-4">Current Role</th>
                <th className="py-3 px-4">Organization / Code</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400">
                    No users matching criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const roleBadge = getRoleBadge(u.role);
                  const Icon = roleBadge.icon;
                  return (
                    <tr key={u.id} className="hover:bg-purple-50/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-gray-900">{u.name}</div>
                        <div className="text-[11px] text-gray-500 font-mono">{u.email}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border uppercase tracking-wider ${roleBadge.color}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{roleBadge.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {u.companyName || u.dealerCode || u.referralCode || u.partnerCode ? (
                          <div>
                            {u.companyName && <div className="font-medium text-gray-800">{u.companyName}</div>}
                            {u.tier && <div className="text-[10px] text-purple-700 font-bold">{u.tier}</div>}
                            {(u.dealerCode || u.referralCode || u.partnerCode || u.labCertId) && (
                              <div className="text-[10px] font-mono text-gray-500">
                                {u.dealerCode || u.referralCode || u.partnerCode || u.labCertId}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 font-mono">Retail Individual</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-gray-600">
                        {u.phone || <span className="text-gray-400">Not provided</span>}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {u.role === 'ADMIN' ? (
                          <span className="text-[10px] text-gray-400 font-bold uppercase">Superuser Protected</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUser(u);
                              const defaultNext = u.role === 'CUSTOMER' ? 'DEALER' : 'CUSTOMER';
                              setNewRole(defaultNext);
                              setCompanyName(u.companyName || '');
                              setTier(u.tier || 'Gold Tier Partner');
                              setCommissionMarginPct(
                                u.commissionMarginPct ? String(u.commissionMarginPct) : '22'
                              );
                            }}
                            className="px-3 py-1.5 text-xs font-bold text-[#5B0868] bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Change Role</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Native <dialog> for Application Approval / Rejection */}
      <dialog
        ref={decisionDialogRef}
        aria-labelledby="decision-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setReviewingApp(null);
        }}
        onPointerDown={(e) => {
          decisionPressedOutsideRef.current = isPointerOutsideDialog(e, decisionDialogRef.current);
        }}
        onPointerUp={(e) => {
          if (decisionPressedOutsideRef.current && isPointerOutsideDialog(e, decisionDialogRef.current)) {
            setReviewingApp(null);
          }
          decisionPressedOutsideRef.current = false;
        }}
        className="rounded-3xl max-w-lg w-full p-0 border border-gray-100 shadow-2xl overflow-hidden bg-white m-auto"
      >
        {reviewingApp && (
          <div>
            <div className={`p-5 text-white ${reviewDecision === 'APPROVE' ? 'bg-[#5B0868]' : 'bg-rose-700'}`}>
              <h1 id="decision-dialog-title" className="font-serif font-bold text-lg">
                {reviewDecision === 'APPROVE'
                  ? `Approve & Upgrade ${reviewingApp.applicantName}`
                  : `Decline Application from ${reviewingApp.applicantName}`}
              </h1>
              <p className="text-xs text-white/80 mt-1">
                {reviewingApp.applicantEmail} • Requested Role: <strong>{reviewingApp.requestedRole}</strong>
              </p>
            </div>

            <form onSubmit={handleDecideApplication} className="p-6 space-y-4 text-xs">
              {reviewDecision === 'APPROVE' && reviewingApp.requestedRole === 'DEALER' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#FAF7F2] border border-gray-200">
                  <div>
                    <label htmlFor="review-tier" className="block font-bold text-gray-700 mb-1">
                      Wholesale Tier
                    </label>
                    <select
                      id="review-tier"
                      value={reviewTier}
                      onChange={(e) => {
                        const nextTier = e.target.value;
                        setReviewTier(nextTier);
                        const lower = nextTier.toLowerCase();
                        setReviewMargin(lower.includes('platinum') ? '25' : lower.includes('silver') ? '18' : '22');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                    >
                      <option value="Silver Regional Hub">Silver Regional Hub</option>
                      <option value="Gold Tier Partner">Gold Tier Partner</option>
                      <option value="Platinum Apex Partner">Platinum Apex Partner</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="review-margin" className="block font-bold text-gray-700 mb-1">
                      Margin % (5–45%)
                    </label>
                    <input
                      id="review-margin"
                      type="number"
                      min="5"
                      max="45"
                      step="0.5"
                      value={reviewMargin}
                      onChange={(e) => setReviewMargin(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-bold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="review-dealer-code" className="block font-bold text-gray-700 mb-1">
                      Dealer Code (Leave blank to auto-generate unique code)
                    </label>
                    <input
                      id="review-dealer-code"
                      type="text"
                      value={reviewDealerCode}
                      onChange={(e) => setReviewDealerCode(e.target.value)}
                      placeholder="Auto-generated (e.g. DLR-MUM-4821)"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-mono"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="review-admin-notes" className="block font-bold text-gray-700 mb-1">
                  {reviewDecision === 'APPROVE' ? 'Approval Note (Visible to Applicant)' : 'Reason for Declining'}
                </label>
                <textarea
                  id="review-admin-notes"
                  rows={3}
                  required={reviewDecision === 'REJECT'}
                  autoFocus
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder={
                    reviewDecision === 'APPROVE'
                      ? 'Welcome to Good Bee partner network!'
                      : 'Explain what documentation or eligibility criteria are missing...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#5B0868]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setReviewingApp(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={decidingId !== null}
                  className={`px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white rounded-xl shadow-xs cursor-pointer disabled:opacity-50 ${
                    reviewDecision === 'APPROVE'
                      ? 'bg-[#5B0868] hover:bg-[#480653]'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {decidingId
                    ? 'Saving...'
                    : reviewDecision === 'APPROVE'
                    ? 'Approve & Upgrade Account'
                    : 'Confirm Decline'}
                </button>
              </div>
            </form>
          </div>
        )}
      </dialog>

      {/* Native <dialog> for Direct Role Assignment */}
      <dialog
        ref={roleDialogRef}
        aria-labelledby="role-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setSelectedUser(null);
        }}
        onPointerDown={(e) => {
          rolePressedOutsideRef.current = isPointerOutsideDialog(e, roleDialogRef.current);
        }}
        onPointerUp={(e) => {
          if (rolePressedOutsideRef.current && isPointerOutsideDialog(e, roleDialogRef.current)) {
            setSelectedUser(null);
          }
          rolePressedOutsideRef.current = false;
        }}
        className="rounded-3xl max-w-md w-full p-0 border border-gray-100 shadow-2xl overflow-hidden bg-white m-auto"
      >
        {selectedUser && (
          <div>
            <div className="bg-[#5B0868] text-white p-5">
              <h1 id="role-dialog-title" className="font-serif font-bold text-lg">
                Elevate / Modify Access Role
              </h1>
              <p className="text-xs text-purple-100/80 mt-1">
                Updating role permissions for: <strong>{selectedUser.name}</strong> ({selectedUser.email})
              </p>
            </div>

            <form onSubmit={handleUpdateRole} className="p-6 space-y-4">
              <div>
                <label htmlFor="target-role-select" className="block text-xs font-bold text-gray-700 mb-1">
                  Target Role
                </label>
                <select
                  id="target-role-select"
                  autoFocus
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-[#5B0868]"
                >
                  <option value="CUSTOMER">Customer Account (Default)</option>
                  <option value="DEALER">Wholesaler / Stockist (B2B Bulk Desk)</option>
                  <option value="PRODUCER">Vendor / Supplier (Botanical Apiaries &amp; Labs)</option>
                  <option value="PROMOTER">Promoter &amp; Affiliate (Referrals &amp; Commission)</option>
                  <option value="MEDIA_MANAGER">Media Manager (Stock, Photos &amp; Storefront CMS)</option>
                  <option value="DELIVERY_PARTNER">Delivery Partner (Order Logistics &amp; Fleet)</option>
                </select>
              </div>

              {newRole === 'DEALER' && (
                <>
                  <div>
                    <label htmlFor="direct-company-name" className="block text-xs font-bold text-gray-700 mb-1">
                      Company / Firm Name
                    </label>
                    <input
                      id="direct-company-name"
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Pure Botanicals Wellness Distributors LLP"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-[#5B0868]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="direct-dealer-tier" className="block text-xs font-bold text-gray-700 mb-1">
                        Wholesale Partner Tier
                      </label>
                      <select
                        id="direct-dealer-tier"
                        value={tier}
                        onChange={(e) => {
                          const next = e.target.value;
                          setTier(next);
                          const low = next.toLowerCase();
                          setCommissionMarginPct(low.includes('platinum') ? '25' : low.includes('silver') ? '18' : '22');
                        }}
                        className="w-full px-3 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-[#5B0868]"
                      >
                        <option value="Silver Tier Stockist">Silver Tier Stockist (18%)</option>
                        <option value="Gold Tier Partner">Gold Tier Partner (22%)</option>
                        <option value="Platinum Apex Partner">Platinum Apex Partner (25%)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="direct-dealer-margin" className="block text-xs font-bold text-gray-700 mb-1">
                        Margin %
                      </label>
                      <input
                        id="direct-dealer-margin"
                        type="number"
                        min="5"
                        max="45"
                        step="0.5"
                        value={commissionMarginPct}
                        onChange={(e) => setCommissionMarginPct(e.target.value)}
                        className="w-full px-3 py-2.5 text-xs rounded-xl border border-gray-200 font-bold"
                      />
                    </div>
                  </div>
                </>
              )}

              {newRole === 'PRODUCER' && (
                <div>
                  <label htmlFor="direct-producer-name" className="block text-xs font-bold text-gray-700 mb-1">
                    Lab / Bio-Farm Name
                  </label>
                  <input
                    id="direct-producer-name"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Wayanad Botanical Distilleries Pvt Ltd"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-[#5B0868]"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingId !== null}
                  className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-[#5B0868] hover:bg-[#480653] rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {updatingId ? 'Synchronizing...' : 'Save Role Elevation'}
                </button>
              </div>
            </form>
          </div>
        )}
      </dialog>
    </div>
  );
}
