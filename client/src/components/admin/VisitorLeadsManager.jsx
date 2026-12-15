import React, { useMemo, useState } from 'react';
import {
  Phone,
  Search,
  MessageCircle,
  Trash2,
  Download,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { formatWhatsAppNumberDigits } from '../../utils/phone';

const STATUS_STYLES = {
  NEW: 'bg-purple-50 text-[#5B0868] border-purple-200',
  CONTACTED: 'bg-amber-50 text-amber-800 border-amber-200',
  CONVERTED: 'bg-emerald-50 text-emerald-800 border-emerald-200'
};

function formatSourceLabel(source) {
  switch (String(source || '').toUpperCase()) {
    case 'SURPRISE_GIFT':
      return 'Welcome Gift Popup';
    case 'CHECKOUT':
      return 'Checkout';
    case 'STARTUP_PROMPT':
    default:
      return 'Startup Number Prompt';
  }
}

export default function VisitorLeadsManager({ leads = [], token, onRefresh, onNotice }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const counts = useMemo(() => {
    return {
      total: leads.length,
      newCount: leads.filter((l) => (l.status || 'NEW') === 'NEW').length,
      contactedCount: leads.filter((l) => l.status === 'CONTACTED').length,
      convertedCount: leads.filter((l) => l.status === 'CONVERTED').length
    };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return leads.filter((lead) => {
      const matchesStatus = statusFilter === 'ALL' || (lead.status || 'NEW') === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        lead.phone?.toLowerCase().includes(q) ||
        (digits && lead.normalizedPhone?.includes(digits)) ||
        lead.userName?.toLowerCase().includes(q) ||
        formatSourceLabel(lead.source).toLowerCase().includes(q) ||
        lead.voucherCode?.toLowerCase().includes(q)
      );
    });
  }, [leads, searchQuery, statusFilter]);

  const handleStatusChange = async (leadId, nextStatus) => {
    setErrorMsg('');
    setUpdatingId(leadId);
    try {
      const res = await fetch(`/api/v1/admin/visitor-leads/${leadId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update lead status.');
      }
      onNotice?.(`Lead marked as ${nextStatus}.`);
      await onRefresh?.();
    } catch (err) {
      setErrorMsg(err.message || 'Could not update lead status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteLead = async (leadId, phone) => {
    setErrorMsg('');
    setDeletingId(leadId);
    try {
      const res = await fetch(`/api/v1/admin/visitor-leads/${leadId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove lead.');
      }
      onNotice?.(`Removed visitor number ${phone}.`);
      await onRefresh?.();
    } catch (err) {
      setErrorMsg(err.message || 'Could not remove visitor lead.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Phone',
      'Normalized 10-Digit',
      'Source',
      'Status',
      'Account Name',
      'Voucher Code',
      'Submissions',
      'Last Seen',
      'First Captured'
    ];
    const rows = filteredLeads.map((l) => [
      `"${l.phone || ''}"`,
      `"${l.normalizedPhone || ''}"`,
      `"${formatSourceLabel(l.source)}"`,
      `"${l.status || 'NEW'}"`,
      `"${(l.userName || 'Guest Visitor').replace(/"/g, '""')}"`,
      `"${l.voucherCode || ''}"`,
      l.submissionCount || 1,
      `"${l.lastSeenAt || l.createdAt || ''}"`,
      `"${l.createdAt || ''}"`
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GoodBEE_Visitor_Numbers_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotice?.('Exported visitor numbers CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#5B0868] bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
            Storefront Lead Capture
          </span>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-gray-900 mt-1">
            Visitor Mobile &amp; WhatsApp Numbers
          </h3>
          <p className="text-xs text-gray-500 mt-0.5 max-w-2xl">
            Phone numbers collected from visitors as the website loads and from welcome gift popups. Follow up directly on WhatsApp or export for outreach.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onRefresh?.()}
            className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLeads.length === 0}
            className="px-3.5 py-2 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-gray-200">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Total Numbers</span>
            <Phone className="w-4 h-4 text-[#5B0868]" />
          </div>
          <div className="font-serif text-2xl font-bold text-gray-900">{counts.total}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-200">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>New Leads</span>
            <Sparkles className="w-4 h-4 text-purple-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-[#5B0868]">{counts.newCount}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-200">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Contacted</span>
            <MessageCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-amber-700">{counts.contactedCount}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-200">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Converted</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-emerald-700">{counts.convertedCount}</div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by phone number, visitor name, or source..."
            className="w-full pl-9 pr-3 py-2 bg-[#FAF7F2] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#5B0868]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'NEW', 'CONTACTED', 'CONVERTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#5B0868] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Leads List */}
      {filteredLeads.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-gray-200 space-y-2">
          <CheckCircle2 className="w-10 h-10 text-gray-300 mx-auto" />
          <h4 className="font-serif text-base font-bold text-gray-800">No Visitor Numbers Found</h4>
          <p className="text-xs text-gray-500">
            {leads.length === 0
              ? 'Numbers entered by visitors on storefront load will appear here automatically.'
              : 'Try adjusting your search query or status filter.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Mobile / WhatsApp</th>
                  <th className="py-3.5 px-4">Source</th>
                  <th className="py-3.5 px-4">Visitor / Account</th>
                  <th className="py-3.5 px-4">Last Seen</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredLeads.map((lead) => {
                  const waDigits = formatWhatsAppNumberDigits(lead.phone);
                  const waMsg = encodeURIComponent(
                    `Hello from Good Bee Skincare! Thank you for visiting our store. Let us know if we can help you pick a natural skincare formulation or assist with your order.`
                  );
                  const waHref = `https://wa.me/${waDigits}?text=${waMsg}`;
                  const badgeStyle = STATUS_STYLES[lead.status] || STATUS_STYLES.NEW;

                  return (
                    <tr key={lead.id} className="hover:bg-purple-50/25 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-sm text-gray-900">{lead.phone}</div>
                        {lead.submissionCount > 1 && (
                          <div className="text-[10px] text-gray-500 mt-0.5">
                            Submitted {lead.submissionCount} times
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-brand-gold/30 text-[11px] font-semibold text-gray-800">
                          {formatSourceLabel(lead.source)}
                        </span>
                        {lead.voucherCode && (
                          <div className="text-[10px] font-mono text-[#5B0868] font-bold mt-1">
                            Code: {lead.voucherCode}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-gray-700">
                        {lead.userName ? (
                          <span className="font-semibold text-gray-900">{lead.userName}</span>
                        ) : (
                          <span className="text-gray-500">Guest Visitor</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap">
                        {lead.lastSeenAt || lead.createdAt
                          ? new Date(lead.lastSeenAt || lead.createdAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : 'Just now'}
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Status for ${lead.phone}`}
                          value={lead.status || 'NEW'}
                          disabled={updatingId === lead.id}
                          onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold uppercase cursor-pointer focus:outline-none ${badgeStyle}`}
                        >
                          <option value="NEW">NEW</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="CONVERTED">CONVERTED</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                          <button
                            type="button"
                            disabled={deletingId === lead.id}
                            onClick={() => handleDeleteLead(lead.id, lead.phone)}
                            className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg border border-gray-200 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                            title="Delete lead"
                            aria-label={`Delete ${lead.phone}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
