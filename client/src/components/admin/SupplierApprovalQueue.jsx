import React, { useState, useEffect } from 'react';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { getPresignedDownloadUrl } from '../../services/s3Upload';
import {
  FlaskConical,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  AlertTriangle,
  Eye,
  MessageSquare,
  ArrowRight,
  Layers,
  X,
  ExternalLink,
  Camera,
  Video,
  FileBadge,
  MapPin,
  Building2,
  Truck,
  Plus
} from 'lucide-react';

export default function SupplierApprovalQueue({
  submissions = [],
  onDecideSubmission,
  token
}) {
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL', 'PENDING_REVIEW', 'APPROVED', 'REVISIONS_REQUESTED', 'REJECTED'
  const [selectedSub, setSelectedSub] = useState(null);
  const [revisionModalSub, setRevisionModalSub] = useState(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [restockOrders, setRestockOrders] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [restockForm, setRestockForm] = useState({ productId: '', requestedQty: 25, notes: '' });

  useEffect(() => {
    if (!token) return;
    fetch('/api/v1/admin/restock-orders', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.restockOrders)) setRestockOrders(data.restockOrders);
      })
      .catch(() => {});

    fetch('/api/v1/products')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.products) && data.products.length > 0) {
          setCatalogProducts(data.products);
          setRestockForm((prev) => (prev.productId ? prev : { ...prev, productId: data.products[0].id }));
        }
      })
      .catch(() => {});
  }, [token]);

  const handleCreateRestock = async (e) => {
    e.preventDefault();
    if (!restockForm.productId) return;
    try {
      const res = await fetch('/api/v1/admin/restock-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(restockForm)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.restockOrder) {
        setRestockOrders((prev) => [data.restockOrder, ...prev]);
        setRestockForm((prev) => ({ ...prev, requestedQty: 25, notes: '' }));
        setActionNotice(`Restock request ${data.restockOrder.id} sent to supplier!`);
        setTimeout(() => setActionNotice(''), 4000);
      }
    } catch {}
  };

  const handleReceiveRestock = async (id) => {
    try {
      const res = await fetch(`/api/v1/admin/restock-orders/${id}/receive`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({})
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.restockOrder) {
        setRestockOrders((prev) => prev.map((r) => (r.id === id ? data.restockOrder : r)));
        setActionNotice(data.message || 'Batch received into stock & supplier payout settled!');
        setTimeout(() => setActionNotice(''), 4000);
      }
    } catch {}
  };

  const handleOpenPrivateDoc = async (keyOrUrl, filename = 'lab-report') => {
    if (!keyOrUrl) return;
    if (/^https?:\/\//i.test(keyOrUrl) && !keyOrUrl.includes('/private/')) {
      window.open(keyOrUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const signedUrl = await getPresignedDownloadUrl(keyOrUrl, token, filename);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      alert(err.message || 'Unable to unlock private S3 document.');
    }
  };

  const pendingCount = submissions.filter(
    (s) => s.status === 'PENDING_REVIEW' || s.status === 'PENDING'
  ).length;

  const filtered = submissions.filter((s) => {
    if (filterStatus === 'ALL') return true;
    if (filterStatus === 'PENDING_REVIEW') return s.status === 'PENDING_REVIEW' || s.status === 'PENDING';
    return s.status === filterStatus;
  });

  const handleApprove = (sub) => {
    onDecideSubmission(sub.id, 'APPROVE', 'Verified 100% natural purity and active-stabilization batch specs. Approved for public storefront.');
    setActionNotice(`Formulation "${sub.title}" approved and immediately published to the storefront catalog!`);
    setTimeout(() => setActionNotice(''), 4000);
  };

  const handleReject = (sub) => {
    const reason = window.prompt(`Provide rejection reason for "${sub.title}":`, 'Does not meet 100% natural botanical purity standard.');
    if (reason) {
      onDecideSubmission(sub.id, 'REJECT', reason);
      setActionNotice(`Submission "${sub.title}" rejected with audit note.`);
      setTimeout(() => setActionNotice(''), 4000);
    }
  };

  const handleOpenRevision = (sub) => {
    setRevisionModalSub(sub);
    setRevisionNote(sub.adminNotes || 'Please provide higher-resolution multi-angle photos (hero, ingredients, and texture swatch) along with GC-MS batch purity certificate.');
  };

  const handleSendRevision = (e) => {
    e.preventDefault();
    if (!revisionModalSub || !revisionNote.trim()) return;

    onDecideSubmission(revisionModalSub.id, 'REVISION', revisionNote.trim());
    setRevisionModalSub(null);
    setActionNotice(`Revision requested from producer for "${revisionModalSub.title}".`);
    setTimeout(() => setActionNotice(''), 4000);
  };

  return (
    <div className="space-y-6">
      
      {/* Header telemetry */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-[#5B0868]">
              <FlaskConical className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-gray-900">
                Quarantined Supplier Product Proposals
              </h3>
              <p className="text-xs text-gray-500">
                Incoming producer formulations are strictly locked from the public storefront until verified by Good Bee Quality Admin
              </p>
            </div>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'ALL', label: `All (${submissions.length})` },
            { id: 'PENDING_REVIEW', label: `Pending Review (${pendingCount})`, badge: pendingCount > 0 },
            { id: 'APPROVED', label: `Approved (${submissions.filter((s) => s.status === 'APPROVED').length})` },
            { id: 'REVISIONS_REQUESTED', label: 'Revisions' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                filterStatus === tab.id
                  ? 'bg-[#5B0868] text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:text-gray-900 hover:bg-gray-200/70 border border-gray-200/60'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge && <span className="w-2 h-2 rounded-full bg-amber-500" />}
            </button>
          ))}
        </div>
      </div>

      {actionNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-xs font-medium flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Submissions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((sub) => {
          const isPending = sub.status === 'PENDING_REVIEW' || sub.status === 'PENDING';
          const isApproved = sub.status === 'APPROVED';
          const isRevision = sub.status === 'REVISIONS_REQUESTED';
          const isRejected = sub.status === 'REJECTED';

          const imagesList = sub.gallery && sub.gallery.length > 0 ? sub.gallery : [sub.image];

          return (
            <div
              key={sub.id}
              className={`rounded-2xl border p-5 sm:p-6 space-y-4 transition-all flex flex-col justify-between bg-white shadow-xs hover:shadow-sm ${
                isPending
                  ? 'border-amber-300/80 bg-amber-50/20'
                  : isApproved
                  ? 'border-emerald-200 bg-emerald-50/10'
                  : 'border-gray-200'
              }`}
            >
              
              <div className="space-y-4">
                
                {/* Card Top: Producer & Status */}
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#5B0868] font-bold block">
                      {sub.producerName || 'Aura Botanica Bio-Labs'}
                    </span>
                    <span className="text-[11px] text-gray-500">
                      Cert ID: <span className="font-mono text-gray-800 font-semibold">{sub.labCertId || 'LAB-ISO-9001-GB'}</span>
                    </span>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border flex items-center gap-1.5 ${
                    isPending
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : isApproved
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : isRevision
                      ? 'bg-purple-50 text-purple-800 border-purple-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}>
                    {isPending && <Clock className="w-3 h-3" />}
                    {isApproved && <CheckCircle className="w-3 h-3" />}
                    {isRevision && <AlertTriangle className="w-3 h-3" />}
                    <span>{sub.status.replace(/_/g, ' ')}</span>
                  </span>
                </div>

                {/* Main Product Info & Multi-Image Gallery Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                  
                  {/* Image thumbnails (Col 4) */}
                  <div className="sm:col-span-4 space-y-2">
                    <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 aspect-square">
                      <img
                        src={resolveMediaUrl(sub.image || 'https://images.unsplash.com/photo-1608248597359-074478e17812?auto=format&fit=crop&w=400&q=80')}
                        alt={sub.title}
                        className="w-full h-full object-cover object-center"
                      />
                      <span className="absolute bottom-2 left-2 text-[9px] font-mono bg-white/90 backdrop-blur-xs px-1.5 py-0.5 rounded text-gray-700 border border-gray-200">
                        {imagesList.length} Photos
                      </span>
                    </div>

                    {imagesList.length > 1 && (
                      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                        {imagesList.slice(0, 4).map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt="Preview"
                            className="w-8 h-8 rounded-lg object-cover border border-gray-200 opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
                            onClick={() => setSelectedSub(sub)}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Details (Col 8) */}
                  <div className="sm:col-span-8 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700 text-[10px] uppercase font-bold tracking-wider">
                        {sub.category}
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono">{sub.volume || '50 ml'}</span>
                    </div>

                    <h4 className="font-serif text-lg font-bold text-gray-900 leading-snug">
                      {sub.title}
                    </h4>

                    {/* Pricing pill */}
                    <div className="flex items-center gap-3 text-xs pt-1">
                      <div>
                        <span className="text-[10px] text-gray-500 uppercase block">Lab Cost</span>
                        <span className="font-bold text-[#5B0868] font-mono">₹{sub.price}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 uppercase block">Storefront MSRP</span>
                        <span className="font-bold text-gray-800 font-mono">₹{sub.mrp || Math.round(sub.price * 1.25)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 uppercase block">Batch Stock</span>
                        <span className="font-bold text-gray-800 font-mono">{sub.stock || 50} units</span>
                      </div>
                    </div>

                    {/* Disclosed botanical ingredients */}
                    <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-gray-200/70 text-[11px] text-gray-700 line-clamp-2">
                      <span className="text-[#5B0868] font-bold block text-[10px] uppercase">Active Botanicals:</span>
                      {typeof sub.ingredients === 'string' ? sub.ingredients : (sub.ingredients || []).join(', ')}
                    </div>
                  </div>

                </div>

                {/* Batch doc & Admin notes */}
                <div className="space-y-1.5 text-xs">
                  {sub.batchDoc && (
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{sub.batchDoc}</span>
                    </div>
                  )}

                  {sub.adminNotes && (
                    <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-200 text-purple-900 text-[11px]">
                      <span className="font-bold text-[#5B0868] block text-[10px] uppercase">Admin Feedback Log:</span>
                      <p className="italic">"{sub.adminNotes}"</p>
                    </div>
                  )}
                </div>

              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSelectedSub(sub)}
                  className="px-3 py-1.5 text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200/70 rounded-xl text-xs flex items-center gap-1 transition-colors font-medium"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspect Proposal</span>
                </button>

                {isPending && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReject(sub)}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-colors"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenRevision(sub)}
                      className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-[#5B0868] border border-purple-200 rounded-xl text-xs font-semibold transition-colors"
                    >
                      Request Revisions
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(sub)}
                      className="px-4 py-1.5 bg-[#5B0868] hover:bg-[#480653] text-white rounded-xl text-xs font-bold transition-colors shadow-xs flex items-center gap-1"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Approve & Publish</span>
                    </button>
                  </div>
                )}

                {isApproved && (
                  <span className="text-[11px] text-emerald-700 flex items-center gap-1 font-semibold">
                    <CheckCircle className="w-3.5 h-3.5" /> Live in Catalog
                  </span>
                )}
              </div>

            </div>
          );
        })}
      </div>

      {/* Supplier Restock POs & Payout Settlement Manager */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div>
            <h4 className="font-serif text-lg font-bold text-gray-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#5B0868]" />
              <span>Supplier Restock Purchase Orders &amp; Payout Settlement</span>
            </h4>
            <p className="text-xs text-gray-500">
              Send replenishment requests to Aura Botanica Bio-Labs and settle payouts upon warehouse receipt.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateRestock} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs bg-[#FAF7F2] p-3.5 rounded-xl border border-gray-200">
          <select
            value={restockForm.productId}
            onChange={(e) => setRestockForm({ ...restockForm, productId: e.target.value })}
            className="sm:col-span-5 p-2 bg-white border border-gray-200 rounded-lg"
          >
            {catalogProducts.map((prod) => (
              <option key={prod.id} value={prod.id}>
                {prod.title} (Stock: {prod.stock ?? 0})
              </option>
            ))}
          </select>
          <input
            type="number"
            min="5"
            value={restockForm.requestedQty}
            onChange={(e) => setRestockForm({ ...restockForm, requestedQty: Number(e.target.value) })}
            placeholder="Qty"
            className="sm:col-span-2 p-2 bg-white border border-gray-200 rounded-lg font-bold"
          />
          <input
            type="text"
            value={restockForm.notes}
            onChange={(e) => setRestockForm({ ...restockForm, notes: e.target.value })}
            placeholder="Batch / urgency note (optional)"
            className="sm:col-span-3 p-2 bg-white border border-gray-200 rounded-lg"
          />
          <button
            type="submit"
            className="sm:col-span-2 px-3 py-2 bg-[#5B0868] hover:bg-[#480653] text-white font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Request Batch
          </button>
        </form>

        <div className="divide-y divide-gray-100 text-xs">
          {restockOrders.map((ro) => (
            <div key={ro.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-gray-900">{ro.id}</span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-purple-50 text-[#5B0868]">
                    {ro.status}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                    Payout: {ro.payoutStatus}
                  </span>
                </div>
                <p className="text-gray-600 mt-0.5">
                  {ro.productTitle} • {ro.requestedQty} units • Net Payable ₹{Number(ro.netPayable || 0).toLocaleString('en-IN')}
                </p>
              </div>
              {ro.status !== 'RECEIVED' && ro.status !== 'CANCELLED' && (
                <button
                  type="button"
                  onClick={() => handleReceiveRestock(ro.id)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer self-start sm:self-auto"
                >
                  Receive Stock &amp; Settle Payout
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Inspect Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto text-xs">
            
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#5B0868] font-bold">
                  Formulation Inspection & Verification
                </span>
                <h3 className="font-serif text-xl font-bold text-gray-900">{selectedSub.title}</h3>
              </div>
              <button
                onClick={() => setSelectedSub(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Gallery Full */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600 block">
                Submitted Resolution Asset Pack:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(selectedSub.gallery && selectedSub.gallery.length > 0 ? selectedSub.gallery : [selectedSub.image]).map((img, i) => (
                  <div key={i} className="aspect-square rounded-2xl overflow-hidden border border-gray-200 bg-gray-50">
                    <img src={resolveMediaUrl(img)} alt="Pack" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>

            {/* Description & Ritual */}
            <div className="space-y-2 text-gray-700 leading-relaxed">
              <p>{selectedSub.description}</p>
              {selectedSub.manufacturingProcess && (
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-gray-200">
                  <span className="text-[#5B0868] font-bold uppercase text-[10px] block">Manufacturing & Extraction Method:</span>
                  <p className="mt-0.5">{selectedSub.manufacturingProcess}</p>
                </div>
              )}
            </div>

            {/* Farm, Field & Extraction Facility Inspection */}
            {((selectedSub.fieldPhotos && selectedSub.fieldPhotos.length > 0) || (selectedSub.processingUnitPhotos && selectedSub.processingUnitPhotos.length > 0) || (selectedSub.fieldVideos && selectedSub.fieldVideos.length > 0)) && (
              <div className="space-y-3 pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5 text-[11px]">
                    <Camera className="w-3.5 h-3.5 text-[#5B0868]" /> Producer Farm & Extraction Facility Audit
                  </span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                    Audited Origins
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(selectedSub.fieldPhotos || []).map((img, i) => (
                    <div key={`field-${i}`} className="relative aspect-video rounded-xl overflow-hidden border border-gray-200 group">
                      <img src={resolveMediaUrl(img)} alt="Farm Field" className="w-full h-full object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1 text-[9px] text-white font-medium flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5 text-emerald-400" /> Farm Field #{i + 1}
                      </div>
                    </div>
                  ))}
                  {(selectedSub.processingUnitPhotos || []).map((img, i) => (
                    <div key={`unit-${i}`} className="relative aspect-video rounded-xl overflow-hidden border border-gray-200 group">
                      <img src={resolveMediaUrl(img)} alt="Processing Unit" className="w-full h-full object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1 text-[9px] text-white font-medium flex items-center gap-1">
                        <Building2 className="w-2.5 h-2.5 text-purple-400" /> Extraction Unit #{i + 1}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedSub.fieldVideos && selectedSub.fieldVideos.length > 0 && (
                  <div className="p-2.5 bg-[#FAF7F2] rounded-xl border border-gray-200 space-y-1">
                    <span className="font-bold text-[10px] text-gray-700 flex items-center gap-1">
                      <Video className="w-3 h-3 text-red-600" /> Video Walkthrough Submitted:
                    </span>
                    {selectedSub.fieldVideos.map((vid, idx) => {
                      const vidHref = resolveMediaUrl(typeof vid === 'string' ? vid : vid.url);
                      return (
                      <a
                        key={idx}
                        href={vidHref}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-[#5B0868] underline font-mono flex items-center gap-1 hover:text-[#45054f]"
                      >
                        <ExternalLink className="w-3 h-3" /> {typeof vid === 'string' ? vid : vid.title || vid.url}
                      </a>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Private Lab COA / GC-MS S3 Documents */}
            {(selectedSub.certOfAnalysisUrl || selectedSub.gcMsReportUrl) && (
              <div className="space-y-2 pt-3 border-t border-gray-200">
                <span className="font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5 text-[11px]">
                  <FileText className="w-3.5 h-3.5 text-[#5B0868]" /> Private Laboratory Documents (S3 Vault)
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedSub.certOfAnalysisUrl && (
                    <button
                      type="button"
                      onClick={() => handleOpenPrivateDoc(selectedSub.certOfAnalysisUrl, `${selectedSub.lotNumber || 'COA'}-certificate.pdf`)}
                      className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#5B0868] border border-purple-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View Certificate of Analysis (COA)</span>
                    </button>
                  )}
                  {selectedSub.gcMsReportUrl && (
                    <button
                      type="button"
                      onClick={() => handleOpenPrivateDoc(selectedSub.gcMsReportUrl, `${selectedSub.lotNumber || 'GCMS'}-report.pdf`)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View GC-MS Purity Scan</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Accreditations & Licenses Inspection */}
            {selectedSub.accreditations && selectedSub.accreditations.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-gray-200">
                <span className="font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5 text-[11px]">
                  <FileBadge className="w-3.5 h-3.5 text-emerald-700" /> Accreditations & Certifications Audit
                </span>
                <div className="space-y-1.5">
                  {selectedSub.accreditations.map((acc, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <div>
                          <span className="font-bold text-gray-900">{acc.name}</span>
                          <span className="font-mono text-[10px] text-gray-600 ml-2">[{acc.certNumber}]</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200">
                        {acc.authority || 'Verified Authority'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
              <button
                onClick={() => setSelectedSub(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-medium"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Revision Request Modal */}
      {revisionModalSub && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative text-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-purple-700 font-bold">
                  Quality Audit Feedback
                </span>
                <h3 className="font-serif text-lg font-bold text-gray-900">
                  Request Revisions from {revisionModalSub.producerName}
                </h3>
              </div>
              <button
                onClick={() => setRevisionModalSub(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendRevision} className="space-y-3">
              <div>
                <label className="block mb-1 text-gray-700 font-medium">
                  Revision Instructions for Producer Lab:
                </label>
                <textarea
                  rows={4}
                  required
                  value={revisionNote}
                  onChange={(e) => setRevisionNote(e.target.value)}
                  placeholder="Specify required documentation, 4K image re-shoots, or ingredient adjustments..."
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 leading-relaxed focus:border-[#5B0868] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setRevisionModalSub(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5B0868] hover:bg-[#480653] text-white font-bold rounded-xl shadow-xs"
                >
                  Send Revision Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
