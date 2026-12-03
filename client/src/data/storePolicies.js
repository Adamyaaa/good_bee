export const BRANDING_ASSETS = {
  logoPrimary: '/assets/good-bee-logo.png',
  logoTransparent: '/assets/goodbee-logo-transparent.png',
  logoWhiteOnDark: '/assets/goodbee-logo-white-on-dark.png',
  beeMarkGold: '/assets/goodbee-bee-mark-gold.png',
  beeMark: '/assets/goodbee-bee-mark.png',
  beeMarkWhite: '/assets/goodbee-bee-mark-white.png'
};

export const STORE_POLICIES = [
  {
    id: 'shipping',
    title: 'Shipping & Delivery Policy',
    summary: 'Complimentary pan-India shipping on orders ₹999+. Express metro dispatch in 1–2 days; standard delivery in 3–5 business days.',
    sections: [
      'Orders placed before 2:00 PM IST are batch-inspected and dispatched the same or next business day.',
      'Shipping is complimentary across India on orders of ₹999 or above; a flat ₹99 fee applies to orders below ₹999.',
      'Metro hubs (Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Pune, Kolkata) deliver within 1–3 business days; rest of India within 3–5 business days.'
    ]
  },
  {
    id: 'returns',
    title: 'Returns, Replacement & Refund Policy',
    summary: '48-hour damage/mismatch replacement guarantee and hassle-free cancellation prior to laboratory dispatch.',
    sections: [
      'Because our botanical formulations are cold-processed without synthetic preservatives, opened jars/oils cannot be restocked once delivered.',
      'If your parcel arrives damaged, leaking, or incorrect, share photos with Customer Care within 48 hours of delivery for an instant free replacement or full refund.',
      'Orders may be cancelled prior to dispatch; approved refunds credit to your original UPI/payment method within 3–5 business days.'
    ]
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    summary: 'We protect your personal profile, address, location pincode, and order data and never sell it to third parties.',
    sections: [
      'Location permission is used exclusively to auto-detect your 6-digit delivery pincode, estimate dispatch timelines, and pre-fill checkout addresses.',
      'Account contact details (name, email, phone, saved addresses, wishlist) are used solely to fulfill orders, track deliveries, and manage Bee-Coins rewards.',
      'You can edit your account details anytime inside My Account or request deletion by emailing care@goodbee.in.'
    ]
  },
  {
    id: 'purity',
    title: '100% Natural Safety & Batch Purity Policy',
    summary: 'Zero synthetic parabens, sulfates, silicones, mineral oils, or artificial dyes across every small-batch formulation.',
    sections: [
      'Every Good Bee batch is stabilized using active-preservation research and traceable sourcing from certified apiaries and farms.',
      'Natural botanical bars and cold-pressed oils may exhibit subtle seasonal variations in aroma or shade—a hallmark of unbleached purity.',
      'Perform a 24-hour inner-arm patch test before first use of concentrated steam-distilled essential oils.'
    ]
  },
  {
    id: 'terms',
    title: 'Terms & Conditions',
    summary: 'Standard terms governing purchases, Dynamic UPI QR / COD payments, coupons, and Bee-Coins loyalty rewards.',
    sections: [
      'All prices are inclusive of applicable GST in INR. Promotional codes (e.g. HONEY15, BOTANICAL10, PUREBEE15) are subject to minimum subtotal rules.',
      'Patrons earn 1 Bee-Coin per ₹20 spent on completed orders (1 Bee-Coin = ₹1 redeemable credit on future orders).',
      'Disputes are governed under Indian law with jurisdiction in Bengaluru, Karnataka.'
    ]
  }
];

const PINCODE_PREFIX_ZONES = {
  '56': { city: 'Bengaluru', state: 'Karnataka', hub: 'Bengaluru Origin Studio', etaMin: 1, etaMax: 2, zone: 'EXPRESS_HUB', climateTip: 'Dry/hard-water metro climate: pair Donkey Milk Soap with Damask Rose Mist & Body Butter.', recommendedConcernIds: ['face-care', 'winter-care'] },
  '40': { city: 'Mumbai', state: 'Maharashtra', hub: 'Mumbai West Hub', etaMin: 1, etaMax: 2, zone: 'EXPRESS_HUB', climateTip: 'Humid coastal air: ideal for Clear Skin Neem Soap, Charcoal Bar & lightweight Hydrosol Mists.', recommendedConcernIds: ['face-care', 'hair-care'] },
  '41': { city: 'Pune', state: 'Maharashtra', hub: 'Mumbai West Hub', etaMin: 2, etaMax: 3, zone: 'METRO_AIR', climateTip: 'Mild dry breeze: balance scalp & skin with Brahmi Neem Hair Oil and Almond Oil.', recommendedConcernIds: ['hair-care', 'pure-oils'] },
  '11': { city: 'New Delhi', state: 'Delhi', hub: 'Delhi NCR Hub', etaMin: 2, etaMax: 3, zone: 'METRO_AIR', climateTip: 'Urban dust & seasonal dryness: try Activated Charcoal Soap + Frankincense & Body Butter.', recommendedConcernIds: ['winter-care', 'face-care'] },
  '12': { city: 'Gurugram', state: 'Haryana', hub: 'Delhi NCR Hub', etaMin: 2, etaMax: 3, zone: 'METRO_AIR', climateTip: 'Hard-water protection: Rosemary Hydrosol & Cold-Cured Milk Bars help keep barrier calm.', recommendedConcernIds: ['hair-care', 'winter-care'] },
  '20': { city: 'Noida', state: 'Uttar Pradesh', hub: 'Delhi NCR Hub', etaMin: 2, etaMax: 3, zone: 'METRO_AIR', climateTip: 'Dry indoor AC air: keep No-Tint or Tinted Beeswax Lip Balm handy daily.', recommendedConcernIds: ['lip-care', 'winter-care'] },
  '50': { city: 'Hyderabad', state: 'Telangana', hub: 'Deccan Regional Hub', etaMin: 1, etaMax: 2, zone: 'EXPRESS_HUB', climateTip: 'Warm Deccan climate: refresh daily with Seethala Amrutham & Sunnipindi Ubtan Soap.', recommendedConcernIds: ['herbal-nutrition', 'body-soaps'] },
  '60': { city: 'Chennai', state: 'Tamil Nadu', hub: 'Chennai Coastal Hub', etaMin: 2, etaMax: 3, zone: 'METRO_AIR', climateTip: 'Tropical humidity: cooling Herbal Syrups, Rose Mist & Neem Clear Skin Soap keep pores fresh.', recommendedConcernIds: ['herbal-nutrition', 'face-care'] },
  '70': { city: 'Kolkata', state: 'West Bengal', hub: 'Eastern Regional Hub', etaMin: 2, etaMax: 4, zone: 'METRO_AIR', climateTip: 'Humid river-delta climate: Turmeric Essential Oil & Coffee Exfoliating Bar brighten naturally.', recommendedConcernIds: ['body-soaps', 'face-care'] },
  '38': { city: 'Ahmedabad', state: 'Gujarat', hub: 'West India Hub', etaMin: 2, etaMax: 4, zone: 'METRO_AIR', climateTip: 'Warm arid air: seal moisture with Whipped Body Butter & Cold-Pressed Sweet Almond Oil.', recommendedConcernIds: ['pure-oils', 'winter-care'] },
  '30': { city: 'Jaipur', state: 'Rajasthan', hub: 'North-West Hub', etaMin: 3, etaMax: 4, zone: 'STANDARD', climateTip: 'Dry desert climate: Happy Feet Cream, Beeswax Lip Balm & Donkey Milk Soap lock in hydration.', recommendedConcernIds: ['winter-care', 'lip-care'] },
  '68': { city: 'Kochi', state: 'Kerala', hub: 'Malabar Coastal Hub', etaMin: 2, etaMax: 3, zone: 'METRO_AIR', climateTip: 'Monsoon/coastal humidity: Rosemary Mist & Soapnut Powder maintain airy, healthy roots.', recommendedConcernIds: ['hair-care', 'herbal-powders'] },
  '16': { city: 'Chandigarh', state: 'Punjab', hub: 'North India Hub', etaMin: 3, etaMax: 4, zone: 'STANDARD', climateTip: 'Crisp northern weather: Pure Bilona A2 Ghee & Winter Moisture Shield nourish inside and out.', recommendedConcernIds: ['herbal-nutrition', 'winter-care'] },
  '22': { city: 'Lucknow', state: 'Uttar Pradesh', hub: 'Awadh Hub', etaMin: 3, etaMax: 4, zone: 'STANDARD', climateTip: 'Seasonal shifts: Pair Sunnipindi Bathing Bar with Geranium Floral Oil for balanced tone.', recommendedConcernIds: ['body-soaps', 'pure-oils'] },
  '45': { city: 'Indore', state: 'Madhya Pradesh', hub: 'Central India Hub', etaMin: 3, etaMax: 4, zone: 'STANDARD', climateTip: 'Balanced care: ABC Superfood Powder & Turmeric Soap support daily radiance.', recommendedConcernIds: ['herbal-powders', 'face-care'] }
};

export function evaluatePincodeLocal(rawPincode, detectedMeta = {}) {
  const pincode = String(rawPincode || '').replace(/\D/g, '').slice(0, 6);
  if (!/^[1-9][0-9]{5}$/.test(pincode)) {
    return {
      valid: false,
      pincode,
      serviceable: false,
      error: 'Please enter a valid 6-digit Indian pincode.'
    };
  }

  const prefix2 = pincode.slice(0, 2);
  const info = PINCODE_PREFIX_ZONES[prefix2];
  const isRemote = ['79', '74', '19'].includes(prefix2);
  const etaMin = info ? info.etaMin : isRemote ? 5 : 3;
  const etaMax = info ? info.etaMax : isRemote ? 7 : 5;

  return {
    valid: true,
    pincode,
    serviceable: true,
    city: detectedMeta.city || info?.city || 'Your Area',
    state: detectedMeta.state || info?.state || 'India',
    hubCity: info?.hub || 'Bengaluru Central Lab',
    deliveryZone: info?.zone || (isRemote ? 'EXTENDED' : 'STANDARD'),
    etaDaysMin: etaMin,
    etaDaysMax: etaMax,
    etaLabel: etaMin <= 2 ? `Express ${etaMin}–${etaMax} Days` : `Est. ${etaMin}–${etaMax} Business Days`,
    codAvailable: !isRemote,
    freeDeliveryThreshold: 999,
    shippingFeeBelowThreshold: 99,
    climateTip:
      info?.climateTip ||
      '100% natural cold-stabilized formulations shipped fresh with batch-verified protection.',
    recommendedConcernIds: info?.recommendedConcernIds || ['flash-deals', 'face-care']
  };
}
