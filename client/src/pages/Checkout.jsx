import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useLocationInfo } from '../context/LocationContext';
import { useVisitorContact } from '../context/VisitorContactContext';
import { upsertAbandonedCartSession, clearAbandonedCartSession } from '../utils/abandonedCart';
import DynamicPaymentQrModal from '../components/storefront/DynamicPaymentQrModal';
import { GoodBeeApi } from '../services/api';
import { resolveMediaUrl } from '../utils/mediaUrl';
import { ShieldCheck, QrCode, CheckCircle2, MessageCircle, ArrowLeft, ArrowRight, MapPin, Zap, Loader2, CreditCard, AlertCircle, RefreshCw, Tag } from 'lucide-react';
import { loadRazorpayCheckoutScript } from '../utils/razorpayLoader';
import confetti from 'canvas-confetti';

const STATE_CITIES = {
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Navi Mumbai', 'Aurangabad', 'Kolhapur', 'Other City...'],
  'Karnataka': ['Bengaluru', 'Mysuru', 'Hubli-Dharwad', 'Mangaluru', 'Belagavi', 'Davanagere', 'Other City...'],
  'Delhi': ['New Delhi', 'South Delhi', 'Central Delhi', 'West Delhi', 'North Delhi', 'East Delhi', 'Other City...'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tiruppur', 'Other City...'],
  'Telangana': ['Hyderabad', 'Secunderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Other City...'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Gandhinagar', 'Other City...'],
  'West Bengal': ['Kolkata', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 'Other City...'],
  'Uttar Pradesh': ['Lucknow', 'Noida', 'Greater Noida', 'Kanpur', 'Varanasi', 'Agra', 'Ghaziabad', 'Other City...'],
  'Rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Bikaner', 'Ajmer', 'Other City...'],
  'Kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kannur', 'Other City...'],
  'Punjab': ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Other City...'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain', 'Other City...'],
  'Haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Panchkula', 'Other City...'],
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Tirupati', 'Other City...'],
  'Goa': ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'Other City...'],
  'Other State / UT': ['Metropolitan Area', 'Regional Town', 'Other City...']
};

const SAVED_ADDRESS_PRESETS = [
  { id: 'addr_1', label: 'Home (Mumbai)', street: '402, Lotus Greens, Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050' },
  { id: 'addr_2', label: 'Office Studio (Bengaluru)', street: 'Level 4, Brigade Tech Gardens, Whitefield', city: 'Bengaluru', state: 'Karnataka', pincode: '560066' },
  { id: 'addr_3', label: 'Delhi NCR Hub', street: 'B-12, Greater Kailash Part 1', city: 'New Delhi', state: 'Delhi', pincode: '110048' }
];

export default function Checkout({ onBack, onNavigateHome }) {
  const {
    items,
    subtotal,
    discount,
    shipping,
    total,
    promoterCode,
    applyPromoCode,
    removePromoCode,
    isDiscountApplied,
    couponFeedback,
    availableCoupons,
    clearCart
  } = useCart();
  const { user, token } = useAuth();
  const { locationInfo } = useLocationInfo();
  const { visitorPhone, effectivePhone } = useVisitorContact();

  const savedAddr = Array.isArray(user?.addresses) && user.addresses.length > 0 ? user.addresses[0] : null;

  const initialState = locationInfo?.state || user?.state || savedAddr?.state || 'Maharashtra';
  const initialCity = locationInfo?.city || user?.city || savedAddr?.city || 'Mumbai';

  const [form, setForm] = useState({
    name: user ? user.name : '',
    email: user ? user.email : '',
    phone: effectivePhone || (user ? user.phone : '') || '',
    street: savedAddr?.street || '402, High Street',
    city: initialCity,
    state: STATE_CITIES[initialState] ? initialState : 'Other State / UT',
    pincode: locationInfo?.pincode || user?.pincode || savedAddr?.pincode || '400001',
    paymentMethod: 'RAZORPAY'
  });

  useEffect(() => {
    const prefilled = user?.phone || visitorPhone || '';
    if (prefilled && !form.phone) {
      setForm((prev) => ({ ...prev, phone: prefilled }));
    }
  }, [user?.phone, visitorPhone, form.phone]);

  const [isCustomCity, setIsCustomCity] = useState(() => {
    const list = STATE_CITIES[STATE_CITIES[initialState] ? initialState : 'Other State / UT'] || [];
    return Boolean(initialCity && !list.includes(initialCity));
  });
  const [customCity, setCustomCity] = useState(initialCity);
  const [selectedAddressPreset, setSelectedAddressPreset] = useState(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeMessage, setPincodeMessage] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [reconcilingPayment, setReconcilingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentNotice, setPaymentNotice] = useState('');
  const [activeOrder, setActiveOrder] = useState(null);
  const [checkoutToken, setCheckoutToken] = useState('');
  const [activeOrderFingerprint, setActiveOrderFingerprint] = useState('');
  const [razorpayConfig, setRazorpayConfig] = useState({
    configured: false,
    mode: 'unconfigured',
    keyId: null,
    webhookConfigured: false,
    loaded: false
  });
  const [allowDynamicQr, setAllowDynamicQr] = useState(true);
  const [dynamicQrData, setDynamicQrData] = useState(null);
  const [whatsappSupportUrl, setWhatsappSupportUrl] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [couponInput, setCouponInput] = useState(promoterCode || '');
  const [localCouponFeedback, setLocalCouponFeedback] = useState({ message: '', isError: false });

  useEffect(() => {
    setCouponInput(promoterCode || '');
  }, [promoterCode]);

  const resetPendingGatewaySessionIfUnpaid = () => {
    if (activeOrder && !['PAID', 'PAYMENT_VERIFIED', 'REFUNDED'].includes(activeOrder.paymentStatus)) {
      setActiveOrder(null);
      setCheckoutToken('');
      setActiveOrderFingerprint('');
      setPaymentNotice('');
    }
  };

  const handleApplyCheckoutCoupon = (e) => {
    e?.preventDefault?.();
    const res = applyPromoCode(couponInput);
    setLocalCouponFeedback({ message: res.message, isError: !res.success });
    if (res.success) {
      resetPendingGatewaySessionIfUnpaid();
    }
  };

  const handleQuickApplyCoupon = (code) => {
    setCouponInput(code);
    const res = applyPromoCode(code);
    setLocalCouponFeedback({ message: res.message, isError: !res.success });
    if (res.success) {
      resetPendingGatewaySessionIfUnpaid();
    }
  };

  const handleRemoveCheckoutCoupon = () => {
    removePromoCode();
    setCouponInput('');
    setLocalCouponFeedback({ message: '', isError: false });
    resetPendingGatewaySessionIfUnpaid();
  };

  useEffect(() => {
    let active = true;
    fetch('/api/v1/config/public')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.payment) return;
        const rzp = data.payment.razorpay || {};
        setRazorpayConfig({
          configured: Boolean(rzp.configured),
          mode: rzp.mode || 'unconfigured',
          keyId: rzp.keyId || null,
          webhookConfigured: Boolean(rzp.webhookConfigured),
          loaded: true
        });
        if (typeof data.payment.allowDynamicQr === 'boolean') {
          setAllowDynamicQr(data.payment.allowDynamicQr);
        }
        if (rzp.configured) {
          loadRazorpayCheckoutScript().catch(() => {});
        }
      })
      .catch(() => {
        if (active) setRazorpayConfig((prev) => ({ ...prev, loaded: true }));
      });
    return () => {
      active = false;
    };
  }, []);

  // Record active checkout session for Abandoned Cart recovery
  useEffect(() => {
    if (items.length > 0 && !confirmedOrder) {
      upsertAbandonedCartSession({
        items,
        subtotal,
        total,
        customerName: form.name || (user ? user.name : 'Guest Shopper'),
        customerEmail: form.email || (user ? user.email : ''),
        customerPhone: form.phone || effectivePhone || '',
        pincode: form.pincode,
        city: form.city,
        state: form.state
      });
    }
  }, [items, form.name, form.email, form.phone, effectivePhone, form.pincode, form.city, form.state, subtotal, total, confirmedOrder, user]);

  // Pincode Auto-Fill Handler
  const handlePincodeChange = async (val) => {
    const cleanPin = val.replace(/\D/g, '').slice(0, 6);
    setForm((prev) => ({ ...prev, pincode: cleanPin }));

    if (cleanPin.length === 6) {
      setPincodeLoading(true);
      setPincodeMessage('Detecting State & District...');
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data[0]?.Status === 'Success' && data[0]?.PostOffice?.length > 0) {
            const po = data[0].PostOffice[0];
            const fetchedDistrict = po.District;
            const fetchedState = po.State;

            setForm((prev) => ({
              ...prev,
              city: fetchedDistrict,
              state: fetchedState
            }));
            setIsCustomCity(true);
            setCustomCity(fetchedDistrict);
            setPincodeMessage(`Auto-filled: ${fetchedDistrict}, ${fetchedState}`);
            setPincodeLoading(false);
            return;
          }
        }
      } catch (err) {
        // Fallback to local heuristic lookup
      }

      // Offline/Local lookup map fallback for high-traffic zones
      const prefix = cleanPin.slice(0, 2);
      const prefixMap = {
        '11': { state: 'Delhi', city: 'New Delhi' },
        '40': { state: 'Maharashtra', city: 'Mumbai' },
        '41': { state: 'Maharashtra', city: 'Pune' },
        '56': { state: 'Karnataka', city: 'Bengaluru' },
        '60': { state: 'Tamil Nadu', city: 'Chennai' },
        '50': { state: 'Telangana', city: 'Hyderabad' },
        '38': { state: 'Gujarat', city: 'Ahmedabad' },
        '70': { state: 'West Bengal', city: 'Kolkata' },
        '22': { state: 'Uttar Pradesh', city: 'Lucknow' },
        '20': { state: 'Uttar Pradesh', city: 'Noida' },
        '30': { state: 'Rajasthan', city: 'Jaipur' },
        '68': { state: 'Kerala', city: 'Kochi' },
        '16': { state: 'Punjab', city: 'Chandigarh' },
        '45': { state: 'Madhya Pradesh', city: 'Indore' }
      };

      if (prefixMap[prefix]) {
        const entry = prefixMap[prefix];
        setForm((prev) => ({ ...prev, city: entry.city, state: entry.state }));
        setIsCustomCity(true);
        setCustomCity(entry.city);
        setPincodeMessage(`Auto-filled: ${entry.city}, ${entry.state}`);
      } else {
        setPincodeMessage('Pincode verified for Priority Courier.');
      }
      setPincodeLoading(false);
    } else {
      setPincodeMessage('');
    }
  };

  const buildCheckoutFingerprint = () =>
    JSON.stringify({
      items: items.map((i) => ({ id: i.id, qty: i.quantity })),
      promoterCode: promoterCode || '',
      pincode: form.pincode,
      street: form.street,
      city: form.city,
      state: form.state,
      email: form.email,
      phone: form.phone,
      paymentMethod: form.paymentMethod
    });

  const openRazorpayCheckout = async ({ order, razorpay, tokenForOrder }) => {
    const RazorpayCtor = await loadRazorpayCheckoutScript();
    const options = {
      key: razorpay.key,
      amount: razorpay.amount,
      currency: razorpay.currency || 'INR',
      order_id: razorpay.orderId,
      name: 'GOOD BEE',
      description: `Order #${order.id} • 100% Natural Skincare`,
      image: resolveMediaUrl('/assets/good-bee-logo.png'),
      prefill: {
        name: form.name.trim(),
        email: form.email.trim(),
        contact: form.phone.trim()
      },
      notes: {
        internalOrderId: order.id
      },
      theme: {
        color: '#5B0868'
      },
      handler: async (paymentResponse) => {
        setVerifyingPayment(true);
        setPaymentError('');
        setPaymentNotice('Verifying payment signature with Good Bee server...');
        try {
          const verifyRes = await fetch(`/api/v1/orders/${order.id}/razorpay/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify({
              ...paymentResponse,
              checkoutToken: tokenForOrder
            })
          });
          const verifyData = await verifyRes.json().catch(() => ({}));
          if (verifyRes.ok && verifyData.success && verifyData.order) {
            setPaymentNotice('');
            handlePaymentSuccess(verifyData.order);
            return;
          }
          if (verifyRes.status === 202 || verifyData.pendingCapture) {
            if (verifyData.order) setActiveOrder(verifyData.order);
            setPaymentNotice(
              verifyData.message ||
                'Payment authorized by your bank and awaiting capture. Use "Check Payment Status" shortly.'
            );
            return;
          }
          throw new Error(verifyData.error || verifyData.message || 'Payment verification failed.');
        } catch (err) {
          setPaymentNotice('');
          setPaymentError(
            err.message ||
              'Payment could not be verified automatically. Click "Check Payment Status" below before retrying.'
          );
        } finally {
          setVerifyingPayment(false);
          setPlacingOrder(false);
        }
      },
      modal: {
        ondismiss: () => {
          setPlacingOrder(false);
          setVerifyingPayment(false);
          setPaymentNotice(
            `Razorpay Checkout closed before completion. Order #${order.id} is saved — click Pay Now to retry or pick another method.`
          );
        }
      }
    };

    const checkout = new RazorpayCtor(options);
    checkout.on('payment.failed', async (failureEvent) => {
      const errDesc =
        failureEvent?.error?.description ||
        failureEvent?.error?.reason ||
        'Payment failed at the gateway. Please retry or try another payment method.';
      setPaymentNotice('');
      setPaymentError(errDesc);
      setPlacingOrder(false);
      setVerifyingPayment(false);
      fetch(`/api/v1/orders/${order.id}/razorpay/failed`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          paymentId: failureEvent?.error?.metadata?.payment_id || null,
          reason: errDesc,
          code: failureEvent?.error?.code || null,
          checkoutToken: tokenForOrder
        })
      }).catch(() => {});
    });

    checkout.open();
  };

  const handleReconcileRazorpay = async () => {
    if (!activeOrder?.id || reconcilingPayment) return;
    setReconcilingPayment(true);
    setPaymentError('');
    setPaymentNotice('Checking latest payment confirmation with Razorpay...');
    try {
      const res = await fetch(`/api/v1/orders/${activeOrder.id}/razorpay/reconcile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ checkoutToken })
      });
      const data = await res.json().catch(() => ({}));
      if (data.paid && data.order) {
        setPaymentNotice('');
        handlePaymentSuccess(data.order);
        return;
      }
      if (data.pendingCapture) {
        if (data.order) setActiveOrder(data.order);
        setPaymentNotice(data.message || 'Payment is still awaiting capture.');
        return;
      }
      setPaymentNotice('');
      setPaymentError(data.error || `No captured payment found yet (status: ${data.status || 'pending'}).`);
    } catch (err) {
      setPaymentNotice('');
      setPaymentError(err.message || 'Unable to check payment status right now.');
    } finally {
      setReconcilingPayment(false);
    }
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (!items.length || placingOrder || verifyingPayment) return;

    setPlacingOrder(true);
    setPaymentError('');
    setPaymentNotice('');

    try {
      const currentFingerprint = buildCheckoutFingerprint();
      const canReusePendingRazorpayOrder =
        form.paymentMethod === 'RAZORPAY' &&
        activeOrder?.id &&
        activeOrder.paymentMethod === 'RAZORPAY' &&
        !['PAID', 'PAYMENT_VERIFIED', 'REFUNDED'].includes(activeOrder.paymentStatus) &&
        activeOrderFingerprint === currentFingerprint &&
        checkoutToken;

      if (canReusePendingRazorpayOrder) {
        const retryRes = await fetch(`/api/v1/orders/${activeOrder.id}/razorpay/order`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ checkoutToken })
        });
        const retryData = await retryRes.json().catch(() => ({}));
        if (!retryRes.ok || !retryData.razorpay) {
          throw new Error(retryData.error || 'Unable to resume Razorpay payment session.');
        }
        if (retryData.order) setActiveOrder(retryData.order);
        await openRazorpayCheckout({
          order: retryData.order || activeOrder,
          razorpay: retryData.razorpay,
          tokenForOrder: checkoutToken
        });
        return;
      }

      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          items,
          discount,
          customerName: form.name,
          customerEmail: form.email,
          customerPhone: form.phone,
          shippingAddress: {
            street: form.street,
            city: form.city,
            state: form.state,
            pincode: form.pincode
          },
          promoterCode,
          paymentMethod: form.paymentMethod
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Unable to place order. Please check your connection and try again.');
      }

      setActiveOrder(data.order);
      setCheckoutToken(data.checkoutToken || '');
      setActiveOrderFingerprint(currentFingerprint);
      setDynamicQrData(data.dynamicQr);
      setWhatsappSupportUrl(data.whatsappSupportUrl);

      if (form.paymentMethod === 'RAZORPAY' && data.razorpay) {
        await openRazorpayCheckout({
          order: data.order,
          razorpay: data.razorpay,
          tokenForOrder: data.checkoutToken || ''
        });
      } else if (form.paymentMethod === 'DYNAMIC_UPI_QR' && data.dynamicQr) {
        setShowQrModal(true);
        setPlacingOrder(false);
      } else {
        handlePaymentSuccess(data.order);
        setPlacingOrder(false);
      }
    } catch (err) {
      setPaymentError(err.message || 'Error creating order');
      setPlacingOrder(false);
    }
  };

  const handlePaymentSuccess = (order) => {
    setShowQrModal(false);
    const completeOrder = {
      ...order,
      customerName: order.customerName || form.name,
      customerPhone: order.customerPhone || form.phone || '+91 99630 75000',
      customerEmail: order.customerEmail || form.email,
      placedAt: order.paidAt || new Date().toISOString(),
      status: order.orderStatus || order.status || 'PROCESSING',
      courier: 'Blue Dart Express Priority',
      awbNumber: order.razorpayPaymentId || order.upiRef || `BD-${Math.floor(100000000 + Math.random() * 900000000)}IN`,
      items: (Array.isArray(order.items) && order.items.length > 0 ? order.items : items).map((it) => ({
        productId: it.productId || it.id,
        title: it.title || it.product?.title || 'Good Bee Formulation',
        price: it.price || it.product?.price || 0,
        quantity: it.quantity,
        volume: it.volume || it.product?.volume || 'Standard Pack',
        image: resolveMediaUrl(it.image || it.product?.image || '/product_media/frankincense-essential-oil.jpg')
      }))
    };

    setConfirmedOrder(completeOrder);
    clearCart();

    // Clear abandoned session since purchase was successful
    clearAbandonedCartSession({ email: form.email, phone: form.phone || effectivePhone });

    // Persist to localStorage for TrackOrderModal & CustomerPortal
    try {
      const existing = JSON.parse(localStorage.getItem('goodbee_orders') || '[]');
      existing.unshift(completeOrder);
      localStorage.setItem('goodbee_orders', JSON.stringify(existing));
    } catch (e) {}

    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch (e) {}
  };

  if (confirmedOrder) {
    const itemsSummary = (confirmedOrder.items || items)
      .map((it, idx) => `${idx + 1}. ${it.title || it.product?.title} (Qty: ${it.quantity}) - ₹${((it.price || it.product?.price || 0) * it.quantity).toLocaleString('en-IN')}`)
      .join('\n');

    const isQrPendingVerification =
      confirmedOrder.paymentMethod === 'DYNAMIC_UPI_QR' &&
      !['PAID', 'PAYMENT_VERIFIED'].includes(confirmedOrder.paymentStatus);

    const paymentModeLabel =
      confirmedOrder.paymentMethod === 'RAZORPAY'
        ? `Razorpay Online Gateway [VERIFIED]${confirmedOrder.razorpayPaymentId ? ` (Ref: ${confirmedOrder.razorpayPaymentId})` : ''}`
        : confirmedOrder.paymentMethod === 'COD'
        ? 'Cash on Delivery (Pending Settlement)'
        : isQrPendingVerification
        ? `Dynamic UPI QR [UTR SUBMITTED — PENDING VERIFICATION]${confirmedOrder.upiRef ? ` (UTR: ${confirmedOrder.upiRef})` : ''}`
        : `Dynamic UPI QR [VERIFIED]${confirmedOrder.upiRef ? ` (UTR: ${confirmedOrder.upiRef})` : ''}`;

    const paymentBadgeLabel =
      confirmedOrder.paymentMethod === 'RAZORPAY'
        ? 'Payment Verified (Razorpay)'
        : confirmedOrder.paymentMethod === 'COD'
        ? 'Order Confirmed (Cash on Delivery)'
        : isQrPendingVerification
        ? 'UTR Submitted (Pending Admin Verification)'
        : 'Payment Verified (Dynamic UPI QR)';

    const customerReceiptMsg = `*GOOD BEE — OFFICIAL PAYMENT RECEIPT*
━━━━━━━━━━━━━━━━━━━━
*Order ID:* #${confirmedOrder.id}
*Date:* ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
*Customer:* ${confirmedOrder.customerName || form.name}
*Mobile:* ${confirmedOrder.customerPhone || form.phone}

*ITEMS ORDERED:*
${itemsSummary}

*TOTAL ${confirmedOrder.paymentMethod === 'COD' ? 'PAYABLE' : 'PAID'}:* ₹${confirmedOrder.total.toLocaleString('en-IN')}
*Payment Mode:* ${paymentModeLabel}
*Delivery Address:* ${confirmedOrder.shippingAddress.street}, ${confirmedOrder.shippingAddress.city} - ${confirmedOrder.shippingAddress.pincode}
*Courier Partner:* Blue Dart Express Priority
━━━━━━━━━━━━━━━━━━━━
*Status:* Batch Allocation & Laboratory Inspection in progress.
Thank you for choosing 100% natural, research-driven skincare!`;

    const operationsDispatchMsg = `*NEW ORDER PACKING & DISPATCH SLIP — GoodBEE*
━━━━━━━━━━━━━━━━━━━━
*Order Ref:* #${confirmedOrder.id}
*Customer:* ${confirmedOrder.customerName || form.name} (${confirmedOrder.customerPhone || form.phone})
*Ship Destination:* ${confirmedOrder.shippingAddress.street}, ${confirmedOrder.shippingAddress.city}, ${confirmedOrder.shippingAddress.state} - ${confirmedOrder.shippingAddress.pincode}

*ITEMS TO PACK:*
${itemsSummary}

*Order Total:* ₹${confirmedOrder.total.toLocaleString('en-IN')} [${paymentModeLabel}]
*Priority:* Blue Dart Air Priority
━━━━━━━━━━━━━━━━━━━━
Action: Please print lot batch certificate and initiate packaging.`;

    const cleanCustomerPhone = (confirmedOrder.customerPhone || form.phone || '').replace(/[^0-9]/g, '');

    return (
      <div className="pt-28 sm:pt-36 pb-20 bg-brand-ivory min-h-screen">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 border-2 border-emerald-500 flex items-center justify-center text-emerald-700 shadow-luxury">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark">
              {isQrPendingVerification ? 'UTR Submitted · Pending Verification' : 'Payment & Order Verified'}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-brand-charcoal font-medium">
              {isQrPendingVerification ? 'Order Received — Verifying UPI Transfer' : 'Thank You for Your Order'}
            </h1>
            <p className="text-sm text-brand-charcoal/70">
              {isQrPendingVerification
                ? <>Your UPI reference (<span className="font-mono font-bold text-brand-charcoal">{confirmedOrder.upiRef}</span>) for order <span className="font-mono font-bold text-brand-charcoal">#{confirmedOrder.id}</span> has been received. Dispatch begins once our finance desk confirms receipt.</>
                : <>Your order <span className="font-mono font-bold text-brand-charcoal">#{confirmedOrder.id}</span> has been confirmed and queued for laboratory batch packing.</>}
            </p>
          </div>

          {/* Itemized Digital Receipt Card */}
          <div className="p-6 sm:p-8 rounded-3xl bg-brand-cream/80 border border-brand-gold/40 text-left space-y-4 shadow-luxury">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-brand-gold/25 gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gold-dark">Official Invoice</span>
                <p className="font-mono text-base font-bold text-brand-charcoal">#{confirmedOrder.id}</p>
              </div>
              <div className="text-right">
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  isQrPendingVerification
                    ? 'text-amber-800 bg-amber-100 border-amber-300'
                    : 'text-emerald-800 bg-emerald-100 border-emerald-300'
                }`}>
                  {paymentBadgeLabel}
                </span>
                <p className="text-xs text-brand-muted mt-1">
                  {confirmedOrder.paymentMethod === 'COD'
                    ? 'Pay on Delivery'
                    : isQrPendingVerification
                    ? 'UTR Submitted'
                    : 'Paid'}: ₹{confirmedOrder.total.toLocaleString('en-IN')}
                </p>
                {confirmedOrder.razorpayPaymentId && (
                  <p className="text-[10px] font-mono text-gray-500 mt-0.5">
                    Txn: {confirmedOrder.razorpayPaymentId}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 py-2 border-b border-brand-gold/20">
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-muted block">Purchased Formulations:</span>
              {(confirmedOrder.items || items).map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span className="text-brand-charcoal font-medium">
                    {item.quantity}x {item.title || item.product?.title}
                  </span>
                  <span className="font-semibold text-brand-charcoal">
                    ₹{((item.price || item.product?.price || 0) * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
              <div>
                <span className="text-brand-muted text-[11px] block">Shipping Destination:</span>
                <span className="font-medium text-brand-charcoal leading-relaxed block mt-0.5">
                  {confirmedOrder.shippingAddress.street}, {confirmedOrder.shippingAddress.city} - {confirmedOrder.shippingAddress.pincode}
                </span>
              </div>
              <div>
                <span className="text-brand-muted text-[11px] block">Customer Contact:</span>
                <span className="font-medium text-brand-charcoal block mt-0.5">
                  {confirmedOrder.customerName || form.name} ({confirmedOrder.customerPhone || form.phone})
                </span>
              </div>
            </div>
          </div>

          {/* WhatsApp Dual Receipt Action Block */}
          <div className="p-6 rounded-3xl bg-white text-[#1A1918] border border-brand-gold/30 text-left space-y-4 shadow-luxury">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#5B0868]">
                Instant WhatsApp Order &amp; Tax Invoice
              </span>
              <h3 className="font-serif text-lg font-medium text-[#1A1918] mt-0.5">
                Dispatch & Order Confirmations on WhatsApp
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Receipt to Customer WhatsApp */}
              <a
                href={`https://wa.me/${cleanCustomerPhone || '919963075000'}?text=${encodeURIComponent(customerReceiptMsg)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white transition-all flex items-center justify-between gap-3 shadow-sm group"
              >
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="w-5 h-5 text-emerald-200 flex-shrink-0 group-hover:scale-110 transition-transform" />
                  <div>
                    <span className="text-xs font-bold block">Send Receipt to My WhatsApp</span>
                    <span className="text-[10px] text-emerald-200">Customer Digital Tax Invoice</span>
                  </div>
                </div>
                <span className="text-xs font-mono">→</span>
              </a>

              {/* Receipt to GoodBEE Operations Team (+91-9963075000) */}
              <a
                href={`https://wa.me/919963075000?text=${encodeURIComponent(operationsDispatchMsg)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-[#5B0868] hover:bg-[#480653] text-white transition-all flex items-center justify-between gap-3 shadow-sm group"
              >
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="w-5 h-5 text-purple-200 flex-shrink-0 group-hover:scale-110 transition-transform" />
                  <div>
                    <span className="text-xs font-bold block">Notify GB Operations Team</span>
                    <span className="text-[10px] text-purple-200">+91-9963075000 Packing Slip</span>
                  </div>
                </div>
                <span className="text-xs font-mono">→</span>
              </a>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              onClick={onNavigateHome}
              className="px-8 py-3 bg-[#5B0868] hover:bg-[#480653] text-white rounded-xl text-xs font-semibold transition-colors shadow-sm cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="pt-[100px] sm:pt-[116px] pb-20 bg-[#FAF7F2] min-h-screen">
        <div className="max-w-lg mx-auto px-4 text-center space-y-5 bg-white rounded-3xl border border-brand-gold/30 p-8 shadow-sm">
          <h1 className="font-serif text-2xl sm:text-3xl text-[#1A1918] font-medium">
            Your Shopping Bag is Empty
          </h1>
          <p className="text-xs sm:text-sm text-gray-600">
            Add cold-cured beeswax soaps, steam-distilled essential oils, or botanical mists to proceed to checkout.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-7 py-3 bg-[#5B0868] hover:bg-[#480653] text-white rounded-full text-xs font-semibold transition-colors shadow-sm cursor-pointer"
          >
            Explore Formulations
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-[96px] sm:pt-[110px] pb-20 bg-[#FAF7F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs text-gray-600 hover:text-[#5B0868] transition-colors font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Catalog</span>
          </button>

          {!user && (
            <span className="text-[11px] font-medium text-[#5B0868] bg-purple-50 border border-purple-200 px-3 py-1 rounded-full">
              Express Guest Checkout Enabled
            </span>
          )}
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl text-[#1A1918] font-bold">
          Secure Checkout
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* Form (Col 7) */}
          <form onSubmit={handleSubmitOrder} className="lg:col-span-7 space-y-6">
            
            {/* Customer Details */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-brand-gold/25 shadow-xs space-y-4">
              <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1A1918] flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#5B0868] text-white text-xs font-sans font-bold flex items-center justify-center">1</span>
                <span>Customer Information</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label htmlFor="checkout-name" className="block mb-1 font-medium text-brand-charcoal">Full Name</label>
                  <input
                    id="checkout-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-brand-charcoal text-[16px] sm:text-xs"
                    placeholder="Enter full name"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-phone" className="block mb-1 font-medium text-brand-charcoal">Phone Number</label>
                  <input
                    id="checkout-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-brand-charcoal text-[16px] sm:text-xs"
                    placeholder="+91 9876543210"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-email" className="block mb-1 font-medium text-brand-charcoal">Email Address</label>
                  <input
                    id="checkout-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-brand-charcoal text-[16px] sm:text-xs"
                    placeholder="customer@example.com"
                  />
                </div>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-brand-gold/25 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1A1918] flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-[#5B0868] text-white text-xs font-sans font-bold flex items-center justify-center">2</span>
                  <span>Delivery Destination</span>
                </h3>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                    PIN Auto-Fill Ready
                  </span>
                </div>
              </div>

              {/* Quick Select Saved Address Pills */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#5B0868]" />
                  <span>Quick-Select Address Preset:</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {SAVED_ADDRESS_PRESETS.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressPreset(addr.id);
                        setForm({
                          ...form,
                          street: addr.street,
                          city: addr.city,
                          state: addr.state,
                          pincode: addr.pincode
                        });
                        setIsCustomCity(false);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                        selectedAddressPreset === addr.id
                          ? 'bg-[#5B0868] text-white shadow-sm'
                          : 'bg-[#FAF7F2] hover:bg-purple-50 border border-brand-gold/30 text-brand-charcoal'
                      }`}
                    >
                      <MapPin className={`w-3 h-3 ${selectedAddressPreset === addr.id ? 'text-purple-200' : 'text-[#5B0868]'}`} />
                      <span>{addr.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                
                {/* Street */}
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-street" className="block mb-1 font-medium text-brand-charcoal">Street Address / Landmark</label>
                  <input
                    id="checkout-street"
                    name="street"
                    type="text"
                    autoComplete="street-address"
                    required
                    value={form.street}
                    onChange={(e) => setForm({ ...form, street: e.target.value })}
                    className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-brand-charcoal text-[16px] sm:text-xs"
                    placeholder="Flat / Floor, Society, Street"
                  />
                </div>

                {/* State */}
                <div>
                  <label htmlFor="checkout-state" className="block mb-1 font-medium text-brand-charcoal">State / Region</label>
                  <select
                    id="checkout-state"
                    name="state"
                    autoComplete="address-level1"
                    required
                    value={form.state}
                    onChange={(e) => {
                      const newState = e.target.value;
                      const citiesForState = STATE_CITIES[newState] || ['Metropolitan Area'];
                      setForm({
                        ...form,
                        state: newState,
                        city: citiesForState[0] === 'Other City...' ? '' : citiesForState[0]
                      });
                      setIsCustomCity(citiesForState[0] === 'Other City...');
                      setSelectedAddressPreset(null);
                    }}
                    className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] text-brand-charcoal font-medium cursor-pointer text-[16px] sm:text-xs"
                  >
                    {Object.keys(STATE_CITIES).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* City */}
                <div>
                  <label htmlFor="checkout-city" className="block mb-1 font-medium text-brand-charcoal">City / District</label>
                  <select
                    id="checkout-city"
                    name="city"
                    autoComplete="address-level2"
                    required
                    value={isCustomCity ? 'Other City...' : form.city}
                    onChange={(e) => {
                      if (e.target.value === 'Other City...') {
                        setIsCustomCity(true);
                        setForm({ ...form, city: customCity || '' });
                      } else {
                        setIsCustomCity(false);
                        setForm({ ...form, city: e.target.value });
                      }
                      setSelectedAddressPreset(null);
                    }}
                    className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] text-brand-charcoal font-medium cursor-pointer text-[16px] sm:text-xs"
                  >
                    {(STATE_CITIES[form.state] || ['Other City...']).map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optional Custom City input if 'Other City...' selected */}
                {isCustomCity && (
                  <div className="sm:col-span-2">
                    <label htmlFor="checkout-custom-city" className="block mb-1 font-medium text-brand-charcoal">Enter Your Town / Locality Name</label>
                    <input
                      id="checkout-custom-city"
                      name="customCity"
                      type="text"
                      autoComplete="address-level2"
                      required
                      value={form.city}
                      onChange={(e) => {
                        setForm({ ...form, city: e.target.value });
                        setCustomCity(e.target.value);
                      }}
                      placeholder="Enter city or district"
                      className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-brand-charcoal text-[16px] sm:text-xs"
                    />
                  </div>
                )}

                {/* PIN Code with 6-digit Auto-fill */}
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="checkout-pincode" className="font-medium text-brand-charcoal">PIN Code (6 Digits)</label>
                    {pincodeLoading && (
                      <span className="text-[11px] text-[#5B0868] font-medium flex items-center gap-1 animate-pulse">
                        <Loader2 className="w-3 h-3 animate-spin" /> Fetching location...
                      </span>
                    )}
                    {!pincodeLoading && pincodeMessage && (
                      <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {pincodeMessage}
                      </span>
                    )}
                  </div>
                  <input
                    id="checkout-pincode"
                    name="pincode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    required
                    maxLength={6}
                    pattern="^[1-9][0-9]{5}$"
                    value={form.pincode}
                    onChange={(e) => handlePincodeChange(e.target.value)}
                    className="w-full p-2.5 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl focus:outline-none focus:border-[#5B0868] focus:bg-white text-brand-charcoal font-mono font-bold tracking-wider text-[16px] sm:text-xs"
                    placeholder="e.g. 560001 (auto-fills Bengaluru, Karnataka)"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    Entering your 6-digit postal code automatically detects your District and State.
                  </p>
                </div>

              </div>
            </div>

            {/* Payment Mode Selection */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-brand-gold/25 shadow-xs space-y-4">
              <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1A1918] flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#5B0868] text-white text-xs font-sans font-bold flex items-center justify-center">3</span>
                <span>Payment Method</span>
              </h3>

              <fieldset className="space-y-3">
                <legend className="sr-only">Select payment method</legend>

                {/* Razorpay Checkout (Primary Recommended Online Gateway) */}
                <label
                  htmlFor="pm-razorpay"
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                    form.paymentMethod === 'RAZORPAY'
                      ? 'border-[#5B0868] bg-purple-50/45 shadow-2xs'
                      : 'border-brand-gold/25 bg-[#FAF7F2]'
                  }`}
                >
                  <input
                    id="pm-razorpay"
                    type="radio"
                    name="paymentMethod"
                    value="RAZORPAY"
                    checked={form.paymentMethod === 'RAZORPAY'}
                    onChange={() => {
                      setForm({ ...form, paymentMethod: 'RAZORPAY' });
                      setPaymentError('');
                    }}
                    className="mt-1 accent-[#5B0868] focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#5B0868] flex-shrink-0" />
                      <span className="font-semibold text-xs text-[#1A1918]">
                        Razorpay Secure Checkout (Cards, UPI, Netbanking, Wallets)
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#5B0868] text-white">
                        Recommended
                      </span>
                      {razorpayConfig.loaded && razorpayConfig.configured && (
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            razorpayConfig.mode === 'live'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {razorpayConfig.mode === 'live' ? 'Live Mode' : 'Test Mode Active'}
                        </span>
                      )}
                      {razorpayConfig.loaded && !razorpayConfig.configured && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200">
                          Credentials Pending
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-600 mt-1">
                      Pay ₹{total.toLocaleString('en-IN')} instantly via Credit/Debit Cards, UPI Intent/QR, Netbanking, or Wallets with cryptographic server verification.
                    </p>
                    {razorpayConfig.loaded && !razorpayConfig.configured && (
                      <p className="text-[11px] text-amber-800 bg-amber-50/80 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-2">
                        Add <code className="font-mono font-semibold">RAZORPAY_KEY_ID</code> and <code className="font-mono font-semibold">RAZORPAY_KEY_SECRET</code> in <code className="font-mono">server/.env</code> to launch Razorpay Checkout, or choose Direct UPI QR / COD below.
                      </p>
                    )}
                  </div>
                </label>

                {allowDynamicQr && (
                  <label
                    htmlFor="pm-upi-qr"
                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                      form.paymentMethod === 'DYNAMIC_UPI_QR'
                        ? 'border-[#5B0868] bg-purple-50/45 shadow-2xs'
                        : 'border-brand-gold/25 bg-[#FAF7F2]'
                    }`}
                  >
                    <input
                      id="pm-upi-qr"
                      type="radio"
                      name="paymentMethod"
                      value="DYNAMIC_UPI_QR"
                      checked={form.paymentMethod === 'DYNAMIC_UPI_QR'}
                      onChange={() => {
                        setForm({ ...form, paymentMethod: 'DYNAMIC_UPI_QR' });
                        setPaymentError('');
                      }}
                      className="mt-1 accent-[#5B0868] focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <QrCode className="w-4 h-4 text-[#5B0868] flex-shrink-0" />
                        <span className="font-semibold text-xs text-[#1A1918]">
                          Direct UPI QR (GPay, PhonePe, Paytm, BHIM)
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 mt-0.5">
                        Dynamically generated for the exact ₹{total.toLocaleString('en-IN')} invoice amount. Zero fees via any UPI app.
                      </p>
                    </div>
                  </label>
                )}

                <label
                  htmlFor="pm-cod"
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                    form.paymentMethod === 'COD'
                      ? 'border-[#5B0868] bg-purple-50/45 shadow-2xs'
                      : 'border-brand-gold/25 bg-[#FAF7F2]'
                  }`}
                >
                  <input
                    id="pm-cod"
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={form.paymentMethod === 'COD'}
                    onChange={() => {
                      setForm({ ...form, paymentMethod: 'COD' });
                      setPaymentError('');
                    }}
                    className="mt-1 accent-[#5B0868] focus-visible:ring-2 focus-visible:ring-[#5B0868]"
                  />
                  <div>
                    <span className="font-semibold text-xs text-[#1A1918]">
                      Cash on Delivery / Courier Settlement
                    </span>
                    <p className="text-[11px] text-gray-600 mt-0.5">
                      Pay upon delivery to the courier partner.
                    </p>
                  </div>
                </label>
              </fieldset>
            </div>

            {paymentError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Payment Attention Required</p>
                  <p>{paymentError}</p>
                </div>
              </div>
            )}

            {paymentNotice && (
              <div
                aria-live="polite"
                className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-[#5B0868] text-xs flex items-start gap-2.5"
              >
                <Loader2 className={`w-4 h-4 flex-shrink-0 mt-0.5 ${verifyingPayment || reconcilingPayment ? 'animate-spin' : ''}`} />
                <span>{paymentNotice}</span>
              </div>
            )}

            {activeOrder && activeOrder.paymentMethod === 'RAZORPAY' && activeOrder.razorpayOrderId && !confirmedOrder && (
              <div className="p-3.5 rounded-xl bg-white border border-brand-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-[#1A1918] block">
                    Pending Gateway Order #{activeOrder.id}
                  </span>
                  <span className="text-[11px] text-gray-600 font-mono">
                    Razorpay Ref: {activeOrder.razorpayOrderId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleReconcileRazorpay}
                  disabled={reconcilingPayment || verifyingPayment}
                  className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-purple-50 border border-purple-200 text-[#5B0868] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${reconcilingPayment ? 'animate-spin' : ''}`} />
                  <span>{reconcilingPayment ? 'Checking...' : 'Check Payment Status'}</span>
                </button>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="submit"
                disabled={placingOrder || verifyingPayment || items.length === 0}
                className="w-full py-4 bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-semibold tracking-wide rounded-xl transition-all active:scale-[0.98] shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                data-testid="place-order-submit-btn"
              >
                {verifyingPayment ? (
                  <span>Verifying Razorpay Payment...</span>
                ) : placingOrder ? (
                  <span>
                    {form.paymentMethod === 'RAZORPAY'
                      ? 'Opening Razorpay Checkout...'
                      : form.paymentMethod === 'DYNAMIC_UPI_QR'
                      ? 'Generating Dynamic Invoice QR...'
                      : 'Confirming Order...'}
                  </span>
                ) : (
                  <>
                    <span>
                      {form.paymentMethod === 'RAZORPAY'
                        ? `Pay ₹${total.toLocaleString('en-IN')} with Razorpay`
                        : form.paymentMethod === 'COD'
                        ? `Place COD Order • ₹${total.toLocaleString('en-IN')}`
                        : `Place Order & Pay ₹${total.toLocaleString('en-IN')}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* SHOP-44 & SHOP-45: Direct WhatsApp Order Alternative */}
              {items.length > 0 && (
                <a
                  href={`https://wa.me/919963075000?text=${encodeURIComponent(
                    `*NEW ORDER INQUIRY VIA WHATSAPP — GoodBEE*\n━━━━━━━━━━━━━━━━━━━━\n*Customer:* ${form.name || 'Valued Customer'} (${form.phone || 'Phone pending'})\n*Destination:* ${form.street}, ${form.city}, ${form.state} - ${form.pincode}\n\n*ITEMS IN BAG:*\n${items.map((it) => `• ${it.quantity}x ${it.title} (₹${(it.price * it.quantity).toLocaleString('en-IN')})`).join('\n')}\n━━━━━━━━━━━━━━━━━━━━\n*Subtotal:* ₹${subtotal.toLocaleString('en-IN')}${discount > 0 ? `\n*Coupon (${promoterCode}):* -₹${discount.toLocaleString('en-IN')}` : ''}\n*Shipping:* ${shipping === 0 ? 'COMPLIMENTARY' : `₹${shipping}`}\n*Final Payable Total:* ₹${total.toLocaleString('en-IN')}\n\nPlease share UPI payment details and dispatch confirmation.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all active:scale-[0.98] shadow-sm flex items-center justify-center gap-2 group cursor-pointer"
                  data-testid="checkout-whatsapp-btn"
                >
                  <MessageCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  <span>Or Order Directly on WhatsApp (+91-9963075000)</span>
                </a>
              )}
            </div>

          </form>

          {/* Bag Summary (Col 5) */}
          <div className="lg:col-span-5 bg-white p-5 sm:p-6 rounded-2xl border border-brand-gold/25 shadow-xs space-y-5 lg:sticky lg:top-28">
            <h3 className="font-serif text-xl font-semibold text-[#1A1918]">
              Order Summary ({items.length} {items.length === 1 ? 'item' : 'items'})
            </h3>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {items.map((it) => (
                <div key={it.id} className="flex gap-3 items-center border-b border-gray-100 pb-3">
                  <img src={it.image} alt={it.title} className="w-12 h-12 rounded-xl object-cover bg-[#FAF7F2] border border-brand-gold/20" />
                  <div className="flex-1 min-w-0">
                    <h5 className="font-serif text-xs font-semibold text-[#1A1918] truncate">{it.title}</h5>
                    <p className="text-[11px] text-gray-500">Qty: {it.quantity} × ₹{it.price}</p>
                  </div>
                  <span className="text-xs font-bold text-[#1A1918]">
                    ₹{(it.quantity * it.price).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo / Coupon Code Application */}
            <div className="pt-2 border-t border-gray-100 space-y-2.5">
              <form onSubmit={handleApplyCheckoutCoupon} className="space-y-1.5">
                <label
                  htmlFor="checkout-coupon-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-gray-600"
                >
                  Promo or Referral Coupon Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#5B0868] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="checkout-coupon-input"
                      name="couponCode"
                      type="text"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (localCouponFeedback.message) {
                          setLocalCouponFeedback({ message: '', isError: false });
                        }
                      }}
                      placeholder="Enter code (e.g. BOTANICAL10)"
                      className="w-full pl-8 pr-3 py-2 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl text-[16px] sm:text-xs uppercase font-mono text-[#1A1918] focus:outline-none focus:border-[#5B0868] focus:bg-white"
                      data-testid="checkout-coupon-input"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                    data-testid="checkout-apply-coupon-btn"
                  >
                    Apply
                  </button>
                </div>
              </form>

              {isDiscountApplied ? (
                <div
                  aria-live="polite"
                  className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span>
                      Applied <strong>{promoterCode}</strong> (-₹{discount.toLocaleString('en-IN')})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCheckoutCoupon}
                    className="text-emerald-800 hover:text-emerald-950 underline text-[10px] font-bold cursor-pointer"
                    data-testid="checkout-remove-coupon-btn"
                  >
                    Remove
                  </button>
                </div>
              ) : (localCouponFeedback.message || couponFeedback.message) ? (
                <div
                  role={localCouponFeedback.isError || couponFeedback.isError ? 'alert' : 'status'}
                  className={`p-2.5 rounded-xl text-[11px] flex items-center gap-1.5 ${
                    localCouponFeedback.isError || couponFeedback.isError
                      ? 'bg-rose-50 border border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  }`}
                >
                  {localCouponFeedback.isError || couponFeedback.isError ? (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  )}
                  <span>{localCouponFeedback.message || couponFeedback.message}</span>
                </div>
              ) : null}

              {Array.isArray(availableCoupons) && availableCoupons.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] font-semibold text-gray-500">Available:</span>
                  {availableCoupons.slice(0, 4).map((cp) => (
                    <button
                      key={cp.code}
                      type="button"
                      onClick={() => handleQuickApplyCoupon(cp.code)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                        isDiscountApplied && promoterCode === cp.code
                          ? 'bg-[#5B0868] text-white border-[#5B0868]'
                          : 'bg-[#FAF7F2] hover:bg-purple-50 text-[#5B0868] border-purple-200'
                      }`}
                      title={cp.description || `${cp.discountPct}% off`}
                    >
                      {cp.code} ({cp.discountPct}% off)
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs border-t border-gray-100 pt-4 text-gray-700">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-[#1A1918]">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Promo Discount ({promoterCode})</span>
                  <span>-₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className={shipping === 0 ? 'text-emerald-700 font-semibold' : ''}>
                  {shipping === 0 ? 'COMPLIMENTARY' : `₹${shipping}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#1A1918] pt-2.5 border-t border-brand-gold/20">
                <span>Payable Total</span>
                <span className="font-serif text-xl text-[#5B0868]">₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="p-3 bg-[#FAF7F2] rounded-xl border border-brand-gold/25 flex items-center gap-2.5 text-[11px] text-[#1A1918]">
              <ShieldCheck className="w-4 h-4 text-[#5B0868] flex-shrink-0" />
              <span>100% Secure Transaction • Batch-verified Good Bee dispatch.</span>
            </div>
          </div>

        </div>

      </div>

      {/* Dynamic QR Modal */}
      {showQrModal && activeOrder && dynamicQrData && (
        <DynamicPaymentQrModal
          order={activeOrder}
          dynamicQr={dynamicQrData}
          checkoutToken={checkoutToken}
          whatsappSupportUrl={whatsappSupportUrl}
          onClose={() => setShowQrModal(false)}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}
