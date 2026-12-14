import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { GoodBeeApi } from '../services/api';
import { resolveMediaUrl } from '../utils/mediaUrl';
import {
  Package,
  ShoppingBag,
  FileSpreadsheet,
  Check,
  Search,
  Download,
  CheckCircle2,
  FileText,
  Plus,
  Minus,
  Percent,
  AlertCircle,
  Building2,
  Save
} from 'lucide-react';

export default function DealerPortal({ onNavigateHome }) {
  const { user, token } = useAuth();
  const [products, setProducts] = useState(() => GoodBeeApi.getInitialProductsSync());
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('CATALOG'); // 'CATALOG' | 'PO_DRAFT' | 'ORDERS' | 'PROFILE'

  // Live Dealer Margin & Credit State synced from /api/v1/dealer/catalog
  const [baseMarginPct, setBaseMarginPct] = useState(() =>
    user?.commissionMarginPct !== undefined && user?.commissionMarginPct !== null
      ? Number(user.commissionMarginPct)
      : 22
  );
  const [creditSummary, setCreditSummary] = useState({
    creditLimit: Number(user?.creditLimit || 250000),
    usedCredit: 0,
    availableCredit: Number(user?.creditLimit || 250000)
  });
  const [dealerMeta, setDealerMeta] = useState({
    name: user?.name || '',
    companyName: user?.companyName || 'Maharashtra & Western India Stockist Hub',
    dealerCode: user?.dealerCode || 'DLR-MUM-01',
    gstNumber: user?.gstNumber || '27AABCU9603R1ZM',
    dealerTier: user?.tier || 'Gold Tier Partner',
    phone: user?.phone || '',
    city: user?.city || '',
    state: user?.state || ''
  });

  // B2B PO Cart State: { [productId]: quantity }
  const [poQuantities, setPoQuantities] = useState(() => {
    const initialQ = {};
    GoodBeeApi.getInitialProductsSync().forEach((p) => {
      initialQ[p.id] = 10;
    });
    return initialQ;
  });
  const [poCart, setPoCart] = useState([]);
  const [orderNotice, setOrderNotice] = useState('');
  const [orderError, setOrderError] = useState('');
  const [submittingPo, setSubmittingPo] = useState(false);
  const [pastOrders, setPastOrders] = useState([]);

  // Editable Business Profile State
  const [profileForm, setProfileForm] = useState({
    companyName: user?.companyName || '',
    name: user?.name || '',
    phone: user?.phone || '',
    gstNumber: user?.gstNumber || '',
    city: user?.city || '',
    state: user?.state || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: '', message: '' });

  // Load scoped dealer orders
  useEffect(() => {
    if (!token) return;
    const currentCode = user?.dealerCode || 'DLR-MUM-01';
    fetch(`/api/v1/dealer/orders?dealerCode=${encodeURIComponent(currentCode)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.orders) {
          setPastOrders(data.orders);
        }
        if (data?.creditSummary) {
          setCreditSummary(data.creditSummary);
        }
      })
      .catch((err) => console.error('Failed to load scoped dealer orders:', err));
  }, [user?.dealerCode, token]);

  // Load personalized wholesale catalog (margin, credit line, live stock)
  useEffect(() => {
    if (!token) return;
    fetch('/api/v1/dealer/catalog', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.catalog) && data.catalog.length > 0) {
          setProducts(data.catalog);
          setPoQuantities((prev) => {
            const next = { ...prev };
            data.catalog.forEach((p) => {
              if (!next[p.id]) next[p.id] = 10;
            });
            return next;
          });
        }
        if (data.discountPct !== undefined && data.discountPct !== null) {
          setBaseMarginPct(Number(data.discountPct));
        }
        if (data.creditSummary) {
          setCreditSummary(data.creditSummary);
        }
        setDealerMeta((prev) => ({
          name: data.dealerName || prev.name,
          companyName: data.dealerCompany || prev.companyName,
          dealerCode: data.dealerCode || prev.dealerCode,
          gstNumber: data.gstNumber || prev.gstNumber,
          dealerTier: data.dealerTier || prev.dealerTier,
          phone: data.phone || prev.phone,
          city: data.city || prev.city,
          state: data.state || prev.state
        }));
        setProfileForm((prev) => ({
          companyName: data.dealerCompany || prev.companyName,
          name: data.dealerName || prev.name,
          phone: data.phone || prev.phone,
          gstNumber: data.gstNumber || prev.gstNumber,
          city: data.city || prev.city,
          state: data.state || prev.state
        }));
      })
      .catch(() => {});
  }, [token]);

  // Compute wholesale price matching server/src/routes/dealer.routes.js
  // Base partner margin (Admin-configurable) + Volume tier boost (+0% for 5-24, +3% for 25-49, +5% for 50+)
  const tier1Pct = Number(Math.min(45, Math.max(5, baseMarginPct)).toFixed(1));
  const tier2Pct = Number(Math.min(45, Math.max(5, baseMarginPct + 3)).toFixed(1));
  const tier3Pct = Number(Math.min(45, Math.max(5, baseMarginPct + 5)).toFixed(1));

  const getWholesaleRate = (product, qty) => {
    const baseMrp = Number(product.baseMrp || product.mrp || Math.round(Number(product.price || 0) * 1.25));
    const cleanQty = Math.max(5, Number(qty) || 5);
    const effectivePct = cleanQty >= 50 ? tier3Pct : cleanQty >= 25 ? tier2Pct : tier1Pct;
    const unitPrice = Math.round(baseMrp * (1 - effectivePct / 100));
    return {
      unitPrice,
      baseMrp,
      discountPct: effectivePct,
      savingsPerUnit: baseMrp - unitPrice
    };
  };

  const handleQtyChange = (productId, delta) => {
    setPoQuantities((prev) => {
      const current = prev[productId] || 10;
      const next = Math.max(5, current + delta);
      return { ...prev, [productId]: next };
    });
  };

  const handleSetExactQty = (productId, value) => {
    const val = parseInt(value, 10);
    setPoQuantities((prev) => ({
      ...prev,
      [productId]: isNaN(val) ? 5 : Math.max(5, val)
    }));
  };

  const handleAddProductToPo = (product) => {
    setOrderError('');
    const qty = poQuantities[product.id] || 10;
    if (typeof product.stock === 'number' && product.stock < qty) {
      setOrderError(
        `Cannot add ${qty} units of "${product.title}" — only ${product.stock} units available in batch stock.`
      );
      return;
    }

    const rateInfo = getWholesaleRate(product, qty);

    setPoCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.product.id === product.id);
      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx] = { product, qty, rateInfo };
        return copy;
      }
      return [...prev, { product, qty, rateInfo }];
    });

    setOrderNotice(`Added ${qty} units of ${product.title} to B2B PO draft.`);
    setTimeout(() => setOrderNotice(''), 3500);
  };

  const handleRemoveFromPo = (productId) => {
    setPoCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const totalUnitsInPo = poCart.reduce((sum, item) => sum + item.qty, 0);
  const subtotalInPo = poCart.reduce((sum, item) => sum + item.qty * item.rateInfo.unitPrice, 0);
  const retailValueInPo = poCart.reduce((sum, item) => sum + item.qty * item.rateInfo.baseMrp, 0);
  const totalMarginSaved = retailValueInPo - subtotalInPo;
  const gstAmount = Math.round(subtotalInPo * 0.18);
  const grandTotal = subtotalInPo + gstAmount;

  const handleGenerateOfficialPo = async () => {
    if (poCart.length === 0 || submittingPo) return;
    setOrderError('');
    setSubmittingPo(true);

    const payload = {
      dealerCode: dealerMeta.dealerCode || user?.dealerCode || 'DLR-MUM-01',
      items: poCart.map((it) => ({
        productId: it.product.id,
        title: it.product.title,
        qty: it.qty,
        wholesalePrice: it.rateInfo.unitPrice
      }))
    };

    try {
      const res = await fetch('/api/v1/dealer/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Unable to submit purchase order. Check available stock and credit.');
      }

      setPastOrders((prev) => [data.order, ...prev]);
      if (data.creditSummary) {
        setCreditSummary(data.creditSummary);
      }

      // Update local stock counts immediately
      setProducts((prev) =>
        prev.map((prod) => {
          const ordered = poCart.find((c) => c.product.id === prod.id);
          if (!ordered || typeof prod.stock !== 'number') return prod;
          return { ...prod, stock: Math.max(0, prod.stock - ordered.qty) };
        })
      );

      setPoCart([]);
      setActiveTab('ORDERS');
      setOrderNotice(`Purchase Order ${data.order.id} confirmed! Stock reserved and Net-30 invoice issued.`);
      setTimeout(() => setOrderNotice(''), 6000);
    } catch (err) {
      setOrderError(err.message || 'Purchase order failed.');
    } finally {
      setSubmittingPo(false);
    }
  };

  const handleDownloadInvoice = (order) => {
    const lines = (order.items || [])
      .map(
        (it, idx) =>
          `${idx + 1}. ${it.title} | Qty: ${it.qty} | Unit Rate: INR ${it.wholesalePrice} | Line Total: INR ${(
            Number(it.qty || 0) * Number(it.wholesalePrice || 0)
          ).toLocaleString('en-IN')}`
      )
      .join('\n');

    const text = `============================================================
GOOD BEE BOTANICAL SKINCARE — B2B GST PROFORMA INVOICE
============================================================
Purchase Order # : ${order.id}
Date             : ${order.date}
Order Status     : ${order.status}
Dealer Name      : ${dealerMeta.companyName || dealerMeta.name}
Dealer Code      : ${order.dealerCode || dealerMeta.dealerCode}
GSTIN            : ${dealerMeta.gstNumber}
Payment Terms    : ${order.paymentTerms}
Courier / AWB    : ${order.courier} (${order.trackingNo})
------------------------------------------------------------
LINE ITEMS:
${lines}
------------------------------------------------------------
Total Units      : ${order.totalUnits}
Wholesale Subt.  : INR ${Number(order.subtotal || 0).toLocaleString('en-IN')}
GST (18% ITC)    : INR ${Number(order.gst || 0).toLocaleString('en-IN')}
GRAND TOTAL      : INR ${Number(order.totalAmount || 0).toLocaleString('en-IN')}
============================================================`;

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${order.id}_B2B_Invoice.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileFeedback({ type: '', message: '' });
    setSavingProfile(true);
    try {
      const res = await fetch('/api/v1/dealer/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(profileForm)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update wholesaler profile.');
      }
      const p = data.profile || profileForm;
      setDealerMeta((prev) => ({
        ...prev,
        name: p.name || prev.name,
        companyName: p.companyName || prev.companyName,
        phone: p.phone || prev.phone,
        gstNumber: p.gstNumber || prev.gstNumber,
        city: p.city || prev.city,
        state: p.state || prev.state
      }));
      setProfileFeedback({ type: 'success', message: 'Wholesaler business details saved.' });
    } catch (err) {
      setProfileFeedback({ type: 'error', message: err.message || 'Unable to save profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const categoriesList = ['All', ...new Set(products.map((p) => p.category))];
  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.sku?.toLowerCase().includes(q) ||
      p.ingredients?.some((ing) => ing.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="py-8 sm:py-10 bg-[#FAF7F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Header / Account Credentials Card */}
        <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#5B0868] text-white flex items-center justify-center shadow-md flex-shrink-0">
              <Package className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#5B0868] px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200">
                  {dealerMeta.dealerTier}
                </span>
                <span className="text-[11px] text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  Net-30 Approved
                </span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl text-gray-900 font-bold mt-1">
                {dealerMeta.companyName}
              </h1>
              <p className="text-xs text-gray-500 font-sans mt-0.5">
                Dealer ID: <span className="font-mono text-gray-800 font-semibold">{dealerMeta.dealerCode}</span> • GSTIN:{' '}
                <span className="font-mono text-gray-800 font-semibold">{dealerMeta.gstNumber}</span>
                {dealerMeta.city ? ` • ${dealerMeta.city}` : ''}
              </p>
            </div>
          </div>

          {/* Live Credit Limit & Personalized Margin Metrics */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="p-3.5 bg-purple-50/70 border border-purple-200 rounded-2xl text-right flex-1 sm:flex-none min-w-[160px]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B0868] block">
                Approved Credit Line
              </span>
              <span className="text-lg font-black text-gray-900 font-sans">
                ₹{Number(creditSummary.creditLimit || 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-emerald-700 font-semibold block">
                ₹{Number(creditSummary.availableCredit || 0).toLocaleString('en-IN')} Available
              </span>
            </div>

            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl text-right flex-1 sm:flex-none min-w-[150px]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                Your Base Margin
              </span>
              <span className="text-lg font-black text-amber-900 font-sans">
                {tier1Pct}% – {tier3Pct}% Off
              </span>
              <span className="text-[10px] text-amber-800 font-medium block">
                Tiered Volume Rebate
              </span>
            </div>
          </div>
        </div>

        {/* Notices */}
        {orderNotice && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-xs sm:text-sm font-medium flex items-center justify-between shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <span>{orderNotice}</span>
            </div>
            {poCart.length > 0 && activeTab !== 'PO_DRAFT' && (
              <button
                type="button"
                onClick={() => setActiveTab('PO_DRAFT')}
                className="text-emerald-800 underline font-bold hover:text-emerald-950 text-xs ml-4 cursor-pointer"
              >
                View Draft PO ({poCart.length}) →
              </button>
            )}
          </div>
        )}

        {orderError && (
          <div className="p-4 bg-rose-50 border border-rose-300 text-rose-900 rounded-2xl text-xs sm:text-sm font-medium flex items-center gap-2 shadow-xs">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <span>{orderError}</span>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center justify-between border-b border-gray-200 pb-3 gap-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('CATALOG')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'CATALOG'
                  ? 'bg-[#5B0868] text-white shadow-xs'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Wholesale Catalog ({products.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('PO_DRAFT')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 relative whitespace-nowrap ${
                activeTab === 'PO_DRAFT'
                  ? 'bg-[#5B0868] text-white shadow-xs'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Active PO Draft</span>
              {poCart.length > 0 && (
                <span className="w-5 h-5 rounded-full bg-rose-600 text-white text-[11px] font-black flex items-center justify-center">
                  {poCart.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ORDERS')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'ORDERS'
                  ? 'bg-[#5B0868] text-white shadow-xs'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Purchase Orders ({pastOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('PROFILE')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'PROFILE'
                  ? 'bg-[#5B0868] text-white shadow-xs'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Business Profile</span>
            </button>
          </div>

          <span className="hidden lg:inline-block text-xs font-semibold text-gray-500">
            MOQ: <span className="text-[#5B0868] font-bold">5 Units / SKU</span>
          </span>
        </div>

        {/* TAB 1: WHOLESALE CATALOG */}
        {activeTab === 'CATALOG' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search formulations, SKUs, botanical actives..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-gray-200 text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#5B0868] shadow-xs"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto no-scrollbar pb-1">
                {categoriesList.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#5B0868] text-white font-bold'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume Rebate Tier Info Strip */}
            <div className="bg-[#FAF7F2] border border-brand-gold/30 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#5B0868] font-bold">
                <Percent className="w-4 h-4 flex-shrink-0" />
                <span>Your Live Wholesale Discount Tiers ({dealerMeta.dealerCode}):</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-gray-700">
                <span className="px-2.5 py-1 bg-white rounded-lg border border-purple-200 font-medium">
                  5 - 24 units: <strong className="text-purple-800">{tier1Pct}% Off MSRP</strong>
                </span>
                <span className="px-2.5 py-1 bg-white rounded-lg border border-pink-200 font-medium">
                  25 - 49 units: <strong className="text-rose-800">{tier2Pct}% Off MSRP</strong>
                </span>
                <span className="px-2.5 py-1 bg-white rounded-lg border border-amber-200 font-medium">
                  50+ units: <strong className="text-amber-800 font-black">{tier3Pct}% Off MSRP</strong>
                </span>
              </div>
            </div>

            {loading ? (
              <div className="py-20 text-center text-sm text-gray-500">Loading wholesale batches...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-20 text-center text-sm text-gray-500 bg-white rounded-3xl border border-gray-200">
                No formulations found matching "{searchQuery}".
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((p) => {
                  const currentQty = poQuantities[p.id] || 10;
                  const rate = getWholesaleRate(p, currentQty);
                  const availableStock = typeof p.stock === 'number' ? p.stock : 50;
                  const outOfStock = availableStock < 5;

                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-3xl border border-gray-200 p-5 flex flex-col justify-between space-y-4 shadow-xs hover:shadow-md transition-shadow"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(p.image)}
                            alt={p.title}
                            className="w-16 h-16 rounded-2xl object-cover bg-gray-50 border border-gray-100 flex-shrink-0"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = resolveMediaUrl('/product_media/frankincense-essential-oil.jpg');
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-purple-50 text-[#5B0868] border border-purple-100 truncate">
                                {p.category}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  outOfStock
                                    ? 'bg-rose-50 text-rose-700'
                                    : availableStock <= 15
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {availableStock} in stock
                              </span>
                            </div>
                            <h3 className="font-serif text-base font-semibold text-gray-900 truncate">
                              {p.title}
                            </h3>
                            <p className="text-[11px] text-gray-500 font-mono">
                              SKU: {p.sku || `GB-${p.id.substring(0, 6).toUpperCase()}`}
                            </p>
                          </div>
                        </div>

                        {/* Pricing Breakdown Card */}
                        <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-gray-400 block font-medium">Public MSRP:</span>
                            <span className="text-gray-500 line-through font-semibold text-xs">
                              ₹{rate.baseMrp}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#5B0868] font-bold block">
                              Dealer Rate ({rate.discountPct}% Off):
                            </span>
                            <span className="text-sm font-extrabold text-emerald-800">
                              ₹{rate.unitPrice} <span className="text-[10px] text-gray-500 font-normal">/ unit</span>
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-gray-600 font-sans line-clamp-2 leading-relaxed">
                          {p.shortDescription || p.subtitle}
                        </p>
                      </div>

                      {/* Bulk Quantity Selector & Add to PO Action */}
                      <div className="pt-3 border-t border-gray-100 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-gray-700">Order Quantity:</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleQtyChange(p.id, -5)}
                              className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center cursor-pointer transition-colors"
                              title="Decrease 5 units"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              min="5"
                              step="5"
                              value={currentQty}
                              onChange={(e) => handleSetExactQty(p.id, e.target.value)}
                              className="w-14 text-center py-1 rounded-lg border border-gray-300 text-xs font-bold text-gray-900 focus:outline-none focus:border-[#5B0868]"
                            />
                            <button
                              type="button"
                              onClick={() => handleQtyChange(p.id, 5)}
                              className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center cursor-pointer transition-colors"
                              title="Increase 5 units"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>Total Batch Cost:</span>
                          <span className="font-bold text-gray-900 text-sm">
                            ₹{(rate.unitPrice * currentQty).toLocaleString('en-IN')}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => handleAddProductToPo(p)}
                          className="w-full py-2.5 bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-semibold uppercase tracking-wider rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{outOfStock ? 'Insufficient Stock (<5)' : `Add ${currentQty} Units to PO`}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ACTIVE B2B PURCHASE ORDER DRAFT */}
        {activeTab === 'PO_DRAFT' && (
          <div className="space-y-6">
            {poCart.length === 0 ? (
              <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-purple-50 text-[#5B0868] flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-2xl font-bold text-gray-900">Your B2B PO Draft is Empty</h3>
                <p className="text-xs text-gray-500 max-w-md mx-auto">
                  Browse the Wholesale Formulation Catalog and add bulk units with automated volume discount tiers.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('CATALOG')}
                  className="px-6 py-2.5 bg-[#5B0868] text-white text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer"
                >
                  Return to Wholesale Catalog
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-200 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                    <h3 className="font-serif text-xl font-bold text-gray-900">
                      Draft Purchase Order Items ({poCart.length} SKUs)
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPoCart([])}
                      className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Clear Draft
                    </button>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {poCart.map((item) => (
                      <div key={item.product.id} className="py-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.product.image}
                            alt={item.product.title}
                            className="w-14 h-14 rounded-xl object-cover bg-gray-50 border border-gray-100 flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-gray-900 truncate">
                              {item.product.title}
                            </h4>
                            <p className="text-xs text-gray-500 font-mono">
                              SKU: {item.product.sku || 'GB-ACTIVE'} • {item.qty} Units
                            </p>
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                              {item.rateInfo.discountPct}% Wholesale Margin
                            </span>
                          </div>
                        </div>

                        <div className="text-right flex items-center gap-6">
                          <div>
                            <span className="text-xs text-gray-400 block line-through">
                              ₹{(item.rateInfo.baseMrp * item.qty).toLocaleString('en-IN')}
                            </span>
                            <span className="text-base font-bold text-gray-900 font-sans">
                              ₹{(item.rateInfo.unitPrice * item.qty).toLocaleString('en-IN')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFromPo(item.product.id)}
                            className="text-gray-400 hover:text-rose-600 p-1 rounded-lg cursor-pointer"
                            title="Remove"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white rounded-3xl border border-gray-200 p-6 shadow-xs space-y-5">
                  <h3 className="font-serif text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
                    Wholesale Proforma Settlement
                  </h3>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Total Units:</span>
                      <span className="font-bold text-gray-900">{totalUnitsInPo} Units</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Retail Public MSRP Value:</span>
                      <span className="line-through text-gray-400">
                        ₹{retailValueInPo.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-800 font-semibold">
                      <span>Your Wholesale Margin Savings:</span>
                      <span>- ₹{totalMarginSaved.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Wholesale Subtotal:</span>
                      <span className="font-bold text-gray-900">
                        ₹{subtotalInPo.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>GST @ 18% (Input Tax Credit):</span>
                      <span className="font-bold text-gray-900">
                        ₹{gstAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="pt-3 border-t border-gray-200 flex justify-between text-sm font-bold text-gray-900">
                      <span>Total Invoice Payable:</span>
                      <span className="text-lg text-[#5B0868]">
                        ₹{grandTotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 text-xs text-[#5B0868] space-y-1">
                    <span className="font-bold block">Payment Terms: Net-30 Settlement</span>
                    <p className="text-[11px] text-gray-600">
                      Available Credit: ₹{Number(creditSummary.availableCredit || 0).toLocaleString('en-IN')} of ₹
                      {Number(creditSummary.creditLimit || 0).toLocaleString('en-IN')}.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={submittingPo || grandTotal > Number(creditSummary.availableCredit || 0)}
                    onClick={handleGenerateOfficialPo}
                    className="w-full py-3 bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {submittingPo
                        ? 'Submitting PO...'
                        : grandTotal > Number(creditSummary.availableCredit || 0)
                        ? 'Exceeds Available Credit'
                        : 'Confirm & Generate Official PO'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PURCHASE ORDER HISTORY & INVOICES */}
        {activeTab === 'ORDERS' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-gray-900">
                Purchase Order Archive &amp; Proforma Receipts
              </h3>
              <span className="text-xs text-gray-500">B2B Tax Invoices with GST Input Breakdown</span>
            </div>

            {pastOrders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center text-xs text-gray-500">
                No purchase orders placed yet for {dealerMeta.dealerCode}.
              </div>
            ) : (
              <div className="space-y-4">
                {pastOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-3xl border border-gray-200 p-6 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#5B0868] flex items-center justify-center font-bold">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-mono text-base font-bold text-gray-900">{order.id}</h4>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                order.status === 'DELIVERED'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : order.status === 'DISPATCHED'
                                  ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {order.status}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500">
                            Ordered: {order.date} • {order.totalUnits} Units
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <span className="text-xs text-gray-400 block">Total Invoice:</span>
                          <span className="font-serif text-lg font-bold text-gray-900">
                            ₹{Number(order.totalAmount || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(order)}
                          className="px-3.5 py-2 bg-gray-50 hover:bg-purple-50 text-[#5B0868] border border-purple-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download Invoice</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-gray-50/70 p-4 rounded-2xl border border-gray-100">
                      <div>
                        <span className="text-gray-400 font-semibold block uppercase tracking-wider text-[10px] mb-1.5">
                          Shipped Formulations:
                        </span>
                        <ul className="space-y-1">
                          {(order.items || []).map((it, idx) => (
                            <li key={idx} className="flex justify-between text-gray-700">
                              <span className="truncate max-w-[240px]">• {it.title}</span>
                              <span className="font-semibold">
                                {it.qty} units × ₹{it.wholesalePrice}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-gray-600">
                          <span>Courier Partner:</span>
                          <span className="font-semibold text-gray-800">{order.courier}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>Waybill / Tracking:</span>
                          <span className="font-mono font-bold text-blue-700">{order.trackingNo}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>Settlement Status:</span>
                          <span className="font-semibold text-emerald-800">{order.paymentTerms}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: EDITABLE WHOLESALER BUSINESS PROFILE */}
        {activeTab === 'PROFILE' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div>
              <h3 className="font-serif text-xl font-bold text-gray-900">
                Wholesaler Business &amp; GST Profile
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Keep your distributor contact, GSTIN, and regional hub city updated for B2B tax invoices.
              </p>
            </div>

            {profileFeedback.message && (
              <div
                className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                  profileFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{profileFeedback.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block mb-1 font-semibold text-gray-700">Company / Stockist Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.companyName}
                  onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-gray-200 rounded-xl focus:outline-none focus:border-[#5B0868] text-[16px] sm:text-xs"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-gray-700">Authorized Contact Person</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-gray-200 rounded-xl focus:outline-none focus:border-[#5B0868] text-[16px] sm:text-xs"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-gray-700">GSTIN Number</label>
                <input
                  type="text"
                  value={profileForm.gstNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, gstNumber: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-gray-200 rounded-xl font-mono focus:outline-none focus:border-[#5B0868] text-[16px] sm:text-xs"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-gray-700">Contact Phone</label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-gray-200 rounded-xl focus:outline-none focus:border-[#5B0868] text-[16px] sm:text-xs"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-gray-700">City</label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-gray-200 rounded-xl focus:outline-none focus:border-[#5B0868] text-[16px] sm:text-xs"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-gray-700">State</label>
                <input
                  type="text"
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF7F2] border border-gray-200 rounded-xl focus:outline-none focus:border-[#5B0868] text-[16px] sm:text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 bg-[#5B0868] hover:bg-[#480653] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? 'Saving...' : 'Save Business Profile'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
