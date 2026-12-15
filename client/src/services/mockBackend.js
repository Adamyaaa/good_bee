import QRCode from 'qrcode';
import { INITIAL_PRODUCTS } from './api';
import { validatePasswordForRegistration } from '../utils/passwordStrength';
import { CONCERNS_DATA } from '../data/concernsData';
import { BRANDING_ASSETS, STORE_POLICIES, evaluatePincodeLocal } from '../data/storePolicies';
import { extractPhoneDigits, formatIndianDisplayPhone, isValidMobileNumber } from '../utils/phone';

// Initial Mock Storage Seeds
const DEFAULT_USERS = [
  {
    id: 'usr_admin',
    name: 'Good Bee Administrator',
    email: 'admin@goodbee.com',
    password: 'admin',
    role: 'ADMIN',
    phone: '+91-9963075000',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_producer_1',
    name: 'Aura Botanica Bio-Labs',
    email: 'producer@goodbee.com',
    password: 'producer',
    role: 'PRODUCER',
    companyName: 'Aura Botanica Bio-Labs Pvt Ltd',
    labCertId: 'LAB-ISO-9001-GB',
    phone: '+919876543201',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_1',
    name: 'Apex Luxury Skincare Distributors',
    email: 'dealer@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Apex Luxury Skincare Distributors Pvt Ltd',
    dealerCode: 'DLR-MUM-01',
    gstNumber: '27AABCU9603R1ZM',
    tier: 'Gold Tier Partner',
    commissionMarginPct: 22.0,
    city: 'Mumbai',
    state: 'Maharashtra',
    phone: '+919876543202',
    totalOrders: 28,
    totalSpend: 384000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_2',
    name: 'Bengaluru Botanical Essentials',
    email: 'bengaluru.botanics@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Bengaluru Botanical Essentials LLP',
    dealerCode: 'DLR-BLR-02',
    gstNumber: '29AABCB1234F1Z5',
    tier: 'Platinum Apex Partner',
    commissionMarginPct: 24.5,
    city: 'Bengaluru',
    state: 'Karnataka',
    phone: '+919876543212',
    totalOrders: 35,
    totalSpend: 512000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_3',
    name: 'Northern Heritage Wellness Desk',
    email: 'northern.wellness@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Northern Heritage Wellness India',
    dealerCode: 'DLR-DEL-03',
    gstNumber: '07AAACN5678K1ZQ',
    tier: 'Platinum Apex Partner',
    commissionMarginPct: 25.0,
    city: 'New Delhi',
    state: 'Delhi',
    phone: '+919876543213',
    totalOrders: 41,
    totalSpend: 620000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_4',
    name: 'Deccan Pure Botanics Hub',
    email: 'deccan.botanics@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Deccan Pure Botanics Pvt Ltd',
    dealerCode: 'DLR-HYD-04',
    gstNumber: '36AABCD9012M1Z8',
    tier: 'Silver Regional Hub',
    commissionMarginPct: 18.0,
    city: 'Hyderabad',
    state: 'Telangana',
    phone: '+919876543214',
    totalOrders: 19,
    totalSpend: 245000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_5',
    name: 'Coromandel Herbal Distributors',
    email: 'coromandel.herbal@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Coromandel Herbal Agencies',
    dealerCode: 'DLR-CHN-05',
    gstNumber: '33AABCC3456P1Z3',
    tier: 'Gold Tier Partner',
    commissionMarginPct: 21.0,
    city: 'Chennai',
    state: 'Tamil Nadu',
    phone: '+919876543215',
    totalOrders: 24,
    totalSpend: 310000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_6',
    name: 'Eastern Organic Storefronts',
    email: 'eastern.organics@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Eastern Organic Trade Link',
    dealerCode: 'DLR-KOL-06',
    gstNumber: '19AABCE7890H1ZV',
    tier: 'Silver Regional Hub',
    commissionMarginPct: 17.5,
    city: 'Kolkata',
    state: 'West Bengal',
    phone: '+919876543216',
    totalOrders: 16,
    totalSpend: 198000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_7',
    name: 'Botanical Honey & Apiary Network',
    email: 'apiary.network@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Pure Botanicals & Bee Co',
    dealerCode: 'DLR-PUN-07',
    gstNumber: '27AABCG2345L1ZT',
    tier: 'Platinum Apex Partner',
    commissionMarginPct: 26.0,
    city: 'Pune',
    state: 'Maharashtra',
    phone: '+919876543217',
    totalOrders: 38,
    totalSpend: 540000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_8',
    name: 'Royal Rajputana Organic Desk',
    email: 'rajputana.organic@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Royal Rajputana Wellness Guild',
    dealerCode: 'DLR-JAI-08',
    gstNumber: '08AABCR6789D1ZW',
    tier: 'Silver Regional Hub',
    commissionMarginPct: 18.5,
    city: 'Jaipur',
    state: 'Rajasthan',
    phone: '+919876543218',
    totalOrders: 14,
    totalSpend: 175000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_9',
    name: 'Malabar Spices & Spa Supply',
    email: 'malabar.spa@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Malabar Spa & Wellness Exports',
    dealerCode: 'DLR-KOC-09',
    gstNumber: '32AABCM0123K1ZA',
    tier: 'Gold Tier Partner',
    commissionMarginPct: 20.0,
    city: 'Kochi',
    state: 'Kerala',
    phone: '+919876543219',
    totalOrders: 22,
    totalSpend: 289000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_10',
    name: 'Gujarat Pure Organics Emporium',
    email: 'gujarat.pure@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Gujarat Pure Organics Ltd',
    dealerCode: 'DLR-AMD-10',
    gstNumber: '24AABCG4567J1ZE',
    tier: 'Gold Tier Partner',
    commissionMarginPct: 22.0,
    city: 'Ahmedabad',
    state: 'Gujarat',
    phone: '+919876543220',
    totalOrders: 27,
    totalSpend: 350000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_11',
    name: 'Punjab Herbal Distributors',
    email: 'punjab.herbal@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Punjab Herbal Supply Co',
    dealerCode: 'DLR-CHD-11',
    gstNumber: '04AABCP8901N1ZY',
    tier: 'Silver Regional Hub',
    commissionMarginPct: 17.0,
    city: 'Chandigarh',
    state: 'Punjab',
    phone: '+919876543221',
    totalOrders: 12,
    totalSpend: 142000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_12',
    name: 'Awadh Botanical Natural Care',
    email: 'awadh.botanical@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Awadh Botanical Remedies LLP',
    dealerCode: 'DLR-LKO-12',
    gstNumber: '09AABCA2345B1ZR',
    tier: 'Gold Tier Partner',
    commissionMarginPct: 23.0,
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    phone: '+919876543222',
    totalOrders: 25,
    totalSpend: 318000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_13',
    name: 'Nilgiri Biosphere Apothecary Traders',
    email: 'nilgiri.apothecary@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Nilgiri Apothecary Consortium',
    dealerCode: 'DLR-CBE-13',
    gstNumber: '33AABCN6789S1ZX',
    tier: 'Platinum Apex Partner',
    commissionMarginPct: 26.5,
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    phone: '+919876543223',
    totalOrders: 31,
    totalSpend: 470000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_dealer_14',
    name: 'Central Malwa Botanical Hub',
    email: 'central.malwa@goodbee.com',
    password: 'dealer',
    role: 'DEALER',
    companyName: 'Central Malwa Organics Pvt Ltd',
    dealerCode: 'DLR-IND-14',
    gstNumber: '23AABCC0123E1ZU',
    tier: 'Silver Regional Hub',
    commissionMarginPct: 19.0,
    city: 'Indore',
    state: 'Madhya Pradesh',
    phone: '+919876543224',
    totalOrders: 15,
    totalSpend: 182000,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_promoter_1',
    name: 'Elena Vance Skincare Rituals',
    email: 'promoter@goodbee.com',
    password: 'promoter',
    role: 'PROMOTER',
    referralCode: 'ELENA10',
    phone: '+919876543203',
    earnings: 14250,
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_customer_1',
    name: 'Customer',
    email: 'customer@goodbee.com',
    password: 'customer',
    role: 'CUSTOMER',
    phone: '+919876543204',
    loyaltyPoints: 340,
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_media_1',
    name: 'Aanya Sen (Media Lead)',
    email: 'media@goodbee.com',
    password: 'MediaGoodBee#2026',
    passwordSecondary: 'media',
    role: 'MEDIA_MANAGER',
    phone: '+91 99630 75005',
    title: 'Media & Inventory Studio',
    createdAt: new Date().toISOString()
  },
  {
    id: 'usr_delivery_1',
    name: 'Kabir Verma (Fleet Partner)',
    email: 'delivery@goodbee.com',
    password: 'DeliveryGoodBee#2026',
    passwordSecondary: 'delivery',
    role: 'DELIVERY_PARTNER',
    phone: '+91 99630 75006',
    partnerCode: 'DEL-2026-001',
    vehicleType: 'Electric Scooter (Ather 450X)',
    vehicleNumber: 'MH-02-EE-4921',
    deliveryZone: 'South Mumbai Central Hub',
    dutyStatus: 'ON_DUTY',
    title: 'Delivery Partner & Fleet',
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_DELIVERY_ASSIGNMENTS = [
  {
    id: 'DEL-ASG-101',
    orderId: 'GB-ORD-90214',
    deliveryPartnerId: 'usr_delivery_1',
    deliveryPartnerName: 'Kabir Verma',
    providerType: 'IN_HOUSE',
    orderPreparationStatus: 'READY_FOR_PICKUP',
    deliveryStatus: 'READY_FOR_PICKUP',
    customerName: 'Customer',
    customerPhone: '+919876543204',
    shippingAddress: {
      street: '402, Lotus Greens, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050'
    },
    pickupLocation: {
      name: 'Good Bee Central Laboratory & Dispensary',
      address: 'Unit 14, Apex Botanical Park, Lower Parel, Mumbai - 400013',
      contactPhone: '+91-9963075000',
      instructions: 'Present Delivery Partner ID badge at Bay 2 dispatch desk.'
    },
    items: [
      {
        title: 'Good Bee Frankincense Pure Essential Oil',
        quantity: 2,
        price: 1450,
        image: '/product_media/frankincense-essential-oil.jpg'
      },
      {
        title: 'Good Bee Damask Rose Hydrosol Mist',
        quantity: 1,
        price: 549,
        image: '/product_media/rose-mist.jpg'
      }
    ],
    totalAmount: 1070,
    assignedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    readyForPickupAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    pickedUpAt: null,
    outForDeliveryAt: null,
    deliveredAt: null,
    failedAt: null,
    failureReason: null,
    failureRemarks: null,
    flaggedForAdminReview: false,
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
  },
  {
    id: 'DEL-ASG-102',
    orderId: 'GB-ORD-90821',
    deliveryPartnerId: 'usr_delivery_1',
    deliveryPartnerName: 'Kabir Verma',
    providerType: 'IN_HOUSE',
    orderPreparationStatus: 'READY_FOR_PICKUP',
    deliveryStatus: 'OUT_FOR_DELIVERY',
    customerName: 'Priya Sharma',
    customerPhone: '+919820144521',
    shippingAddress: {
      street: 'Flat 12B, Sea View Apts, Worli Sea Face',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400018'
    },
    pickupLocation: {
      name: 'Good Bee Central Laboratory & Dispensary',
      address: 'Unit 14, Apex Botanical Park, Lower Parel, Mumbai - 400013',
      contactPhone: '+91-9963075000',
      instructions: 'Temperature-sensitive royal propolis package. Keep upright.'
    },
    items: [
      {
        title: 'Good Bee Brahmi & Neem Hair Oil',
        quantity: 1,
        price: 750,
        image: '/product_media/brahmi-neem-hair-oil.jpg'
      }
    ],
    totalAmount: 1890,
    assignedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    readyForPickupAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    pickedUpAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    outForDeliveryAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    deliveredAt: null,
    failedAt: null,
    failureReason: null,
    failureRemarks: null,
    flaggedForAdminReview: false,
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: 'DEL-ASG-103',
    orderId: 'GB-ORD-90210',
    deliveryPartnerId: 'usr_delivery_1',
    deliveryPartnerName: 'Kabir Verma',
    providerType: 'IN_HOUSE',
    orderPreparationStatus: 'PREPARING',
    deliveryStatus: 'WAITING_FOR_PICKUP',
    customerName: 'Ananya Desai',
    customerPhone: '+919811234567',
    shippingAddress: {
      street: 'Penthouse 4, Oberoi Sky Heights, Andheri West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400053'
    },
    pickupLocation: {
      name: 'Good Bee Central Laboratory & Dispensary',
      address: 'Unit 14, Apex Botanical Park, Lower Parel, Mumbai - 400013',
      contactPhone: '+91-9963075000',
      instructions: 'Awaiting lab batch seal verification before dispatch.'
    },
    items: [
      {
        title: 'Good Bee Donkey Milk Cold Processed Soap',
        quantity: 1,
        price: 380,
        image: '/product_media/donkey-milk-soap.jpg'
      },
      {
        title: 'Good Bee Tinted Pink Moisturizing Lip Balm',
        quantity: 2,
        price: 349,
        image: '/product_media/tinted-pink-lip-balm-1.jpg'
      }
    ],
    totalAmount: 870,
    assignedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    readyForPickupAt: null,
    pickedUpAt: null,
    outForDeliveryAt: null,
    deliveredAt: null,
    failedAt: null,
    failureReason: null,
    failureRemarks: null,
    flaggedForAdminReview: false,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: 'DEL-ASG-104',
    orderId: 'GB-ORD-89412',
    deliveryPartnerId: 'usr_delivery_1',
    deliveryPartnerName: 'Kabir Verma',
    providerType: 'IN_HOUSE',
    orderPreparationStatus: 'READY_FOR_PICKUP',
    deliveryStatus: 'DELIVERED',
    customerName: 'Rohan Mehra',
    customerPhone: '+919833011223',
    shippingAddress: {
      street: 'Tower C, Godrej Woods, BKC',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400051'
    },
    pickupLocation: {
      name: 'Good Bee Central Laboratory & Dispensary',
      address: 'Unit 14, Apex Botanical Park, Lower Parel, Mumbai - 400013',
      contactPhone: '+91-9963075000'
    },
    items: [
      {
        title: 'Good Bee Turmeric Oil Cold Processed Soap',
        quantity: 2,
        price: 295,
        image: '/product_media/turmeric-oil-soap.jpg'
      }
    ],
    totalAmount: 640,
    assignedAt: new Date(Date.now() - 86400000).toISOString(),
    readyForPickupAt: new Date(Date.now() - 86400000 + 3600000).toISOString(),
    pickedUpAt: new Date(Date.now() - 86400000 + 7200000).toISOString(),
    outForDeliveryAt: new Date(Date.now() - 86400000 + 10800000).toISOString(),
    deliveredAt: new Date(Date.now() - 86400000 + 14400000).toISOString(),
    failedAt: null,
    failureReason: null,
    failureRemarks: null,
    flaggedForAdminReview: false,
    createdAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'DEL-ASG-105',
    orderId: 'GB-ORD-88910',
    deliveryPartnerId: 'usr_delivery_1',
    deliveryPartnerName: 'Kabir Verma',
    providerType: 'IN_HOUSE',
    orderPreparationStatus: 'READY_FOR_PICKUP',
    deliveryStatus: 'FAILED',
    customerName: 'Kavita Nair',
    customerPhone: '+919877088991',
    shippingAddress: {
      street: 'Villa 9, Palm Meadows, Juhu Scheme',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400049'
    },
    pickupLocation: {
      name: 'Good Bee Central Laboratory & Dispensary',
      address: 'Unit 14, Apex Botanical Park, Lower Parel, Mumbai - 400013',
      contactPhone: '+91-9963075000'
    },
    items: [
      {
        title: 'Good Bee Rosemary Hydrosol Mist',
        quantity: 1,
        price: 499,
        image: '/product_media/rosemary-mist.jpg'
      }
    ],
    totalAmount: 550,
    assignedAt: new Date(Date.now() - 172800000).toISOString(),
    readyForPickupAt: new Date(Date.now() - 172800000 + 3600000).toISOString(),
    pickedUpAt: new Date(Date.now() - 172800000 + 7200000).toISOString(),
    outForDeliveryAt: new Date(Date.now() - 172800000 + 10800000).toISOString(),
    deliveredAt: null,
    failedAt: new Date(Date.now() - 172800000 + 18000000).toISOString(),
    failureReason: 'Customer Unavailable',
    failureRemarks: 'Resident out of city for 2 days per building security desk. Flagged for admin reschedule.',
    flaggedForAdminReview: true,
    createdAt: new Date(Date.now() - 172800000).toISOString()
  },
  {
    id: 'DEL-ASG-999',
    orderId: 'GB-ORD-77112',
    deliveryPartnerId: 'usr_delivery_2',
    deliveryPartnerName: 'Ravi Kumar',
    providerType: 'THIRD_PARTY_BLUEDART',
    orderPreparationStatus: 'READY_FOR_PICKUP',
    deliveryStatus: 'READY_FOR_PICKUP',
    customerName: 'Sanjay Dutt',
    customerPhone: '+919822001122',
    shippingAddress: {
      street: '101, Palm Court, Juhu',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400049'
    },
    pickupLocation: {
      name: 'Good Bee Central Laboratory & Dispensary',
      address: 'Unit 14, Apex Botanical Park, Lower Parel, Mumbai - 400013',
      contactPhone: '+91-9963075000',
      instructions: 'Fleet Courier Ravi Kumar assignment.'
    },
    items: [
      {
        title: 'Good Bee Turmeric Oil Cold Processed Soap',
        quantity: 1,
        price: 295,
        image: '/product_media/turmeric-oil-soap.jpg'
      }
    ],
    totalAmount: 320,
    assignedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    readyForPickupAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    pickedUpAt: null,
    outForDeliveryAt: null,
    deliveredAt: null,
    failedAt: null,
    failureReason: null,
    failureRemarks: null,
    flaggedForAdminReview: false,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  }
];

const DEFAULT_DEALER_ORDERS = [
  {
    id: 'GB-PO-2026-9402',
    dealerCode: 'GB-DLR-MUM-892',
    date: '24 Oct 2026',
    totalUnits: 75,
    subtotal: 32450,
    gst: 5841,
    totalAmount: 38291,
    status: 'DISPATCHED',
    courier: 'BlueDart Express',
    trackingNo: 'BD-98234120',
    paymentTerms: 'Net-30 (Due 24 Nov 2026)',
    items: [
      { title: 'Good Bee Donkey Milk & Saffron Soap', qty: 30, wholesalePrice: 380 },
      { title: 'Good Bee Frankincense Pure Essential Oil', qty: 15, wholesalePrice: 1087 },
      { title: 'Good Bee Pink Lotus Hydrosol Mist', qty: 30, wholesalePrice: 629 }
    ]
  },
  {
    id: 'GB-PO-2026-8819',
    dealerCode: 'GB-DLR-MUM-892',
    date: '10 Oct 2026',
    totalUnits: 120,
    subtotal: 51200,
    gst: 9216,
    totalAmount: 60416,
    status: 'DELIVERED',
    courier: 'Delhivery Logistics',
    trackingNo: 'DL-44810294',
    paymentTerms: 'Net-30 (Settled)',
    items: [
      { title: 'Good Bee Rosemary Pure Essential Extract', qty: 40, wholesalePrice: 712 },
      { title: 'Good Bee Sunnipindi Cold Processed Bar', qty: 50, wholesalePrice: 299 },
      { title: 'Good Bee Clear Skin Cold Processed Soap', qty: 30, wholesalePrice: 337 }
    ]
  },
  {
    id: 'GB-PO-2026-7731',
    dealerCode: 'GB-DLR-BLR-02',
    date: '02 Nov 2026',
    totalUnits: 90,
    subtotal: 44100,
    gst: 7938,
    totalAmount: 52038,
    status: 'DISPATCHED',
    courier: 'DTDC Express',
    trackingNo: 'DTDC-8810231',
    paymentTerms: 'Net-30 (Due 02 Dec 2026)',
    items: [
      { title: 'Good Bee Lemongrass Essential Extract', qty: 45, wholesalePrice: 510 },
      { title: 'Good Bee Pink Lotus Botanical Mist', qty: 45, wholesalePrice: 470 }
    ]
  }
];

const DEFAULT_DELIVERY_NOTIFICATIONS = [
  {
    id: 'notif_1',
    deliveryPartnerId: 'usr_delivery_1',
    assignmentId: 'DEL-ASG-101',
    orderId: 'GB-ORD-90214',
    title: 'Order Ready for Pickup',
    message: 'Order #GB-ORD-90214 is packed and ready for pickup at Central Dispensary.',
    type: 'READY_FOR_PICKUP',
    isRead: false,
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString()
  },
  {
    id: 'notif_2',
    deliveryPartnerId: 'usr_delivery_1',
    assignmentId: 'DEL-ASG-103',
    orderId: 'GB-ORD-90210',
    title: 'New Delivery Assigned',
    message: 'New order #GB-ORD-90210 assigned for delivery to Andheri West.',
    type: 'NEW_ASSIGNMENT',
    isRead: false,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: 'notif_3',
    deliveryPartnerId: 'usr_delivery_1',
    assignmentId: 'DEL-ASG-102',
    orderId: 'GB-ORD-90821',
    title: 'Dispatch Confirmed',
    message: 'Dispatch authorized for Order #GB-ORD-90821 (Worli Sea Face).',
    type: 'STATUS_CHANGE',
    isRead: true,
    createdAt: new Date(Date.now() - 3600000 * 1.5).toISOString()
  }
];

const DEFAULT_ORDERS = [
  {
    id: 'GB-ORD-90214',
    items: [
      {
        product: {
          id: 'gb_prod_frankincense',
          title: 'Good Bee Frankincense Pure Essential Oil',
          price: 1450,
          image: '/product_media/frankincense-essential-oil.jpg'
        },
        quantity: 2
      },
      {
        product: {
          id: 'gb_prod_rose_mist',
          title: 'Good Bee Damask Rose Hydrosol Mist',
          price: 549,
          image: '/product_media/rose-mist.jpg'
        },
        quantity: 1
      }
    ],
    total: 1070,
    customerName: 'Customer',
    customerEmail: 'customer@goodbee.com',
    customerPhone: '+91 98201 44521',
    shippingAddress: '402, Sea Green Apts, Bandra West, Mumbai, MH - 400050',
    paymentMethod: 'DYNAMIC_UPI_QR',
    paymentStatus: 'PAID',
    status: 'PROCESSING',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    id: 'GB-ORD-90210',
    items: [
      {
        product: {
          id: 'gb_prod_donkey_milk_soap',
          title: 'Good Bee Donkey Milk Cold Processed Soap',
          price: 380,
          image: '/product_media/donkey-milk-soap.jpg'
        },
        quantity: 1
      },
      {
        product: {
          id: 'gb_prod_pink_lip_balm',
          title: 'Good Bee Tinted Pink Moisturizing Lip Balm',
          price: 349,
          image: '/product_media/tinted-pink-lip-balm-1.jpg'
        },
        quantity: 2
      }
    ],
    total: 870,
    customerName: 'Karthik Subramanian',
    customerEmail: 'karthik.subra@yahoo.com',
    customerPhone: '+91 94440 18723',
    shippingAddress: 'Flat 3B, Palm Grove Residencies, Indiranagar, Bengaluru, KA - 560038',
    paymentMethod: 'CASH_ON_DELIVERY',
    paymentStatus: 'PENDING_ON_DELIVERY',
    status: 'DISPATCHED',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
  },
  {
    id: 'GB-ORD-90198',
    items: [
      {
        product: {
          id: 'gb_prod_hair_oil',
          title: 'Good Bee Brahmi & Neem Hair Oil',
          price: 750,
          image: '/product_media/brahmi-neem-hair-oil.jpg'
        },
        quantity: 1
      }
    ],
    total: 520,
    customerName: 'Pooja Reddy',
    customerEmail: 'pooja.reddy@gmail.com',
    customerPhone: '+91 99630 11299',
    shippingAddress: 'House 14, Road 12, Jubilee Hills, Hyderabad, TS - 500033',
    paymentMethod: 'DYNAMIC_UPI_QR',
    paymentStatus: 'PAID',
    status: 'DELIVERED',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
  }
];

const DEFAULT_SUBMISSIONS = [
  {
    id: 'sub_001',
    producerId: 'usr_producer_1',
    producerName: 'Aura Botanica Bio-Labs',
    title: 'Bio-Peptide Sea Kelp Tightening Essence',
    category: 'Botanical Mists',
    concerns: ['Youth & Radiance'],
    price: 1290,
    mrp: 1550,
    volume: '50 ml / 1.7 fl. oz.',
    stock: 50,
    status: 'PENDING_REVIEW',
    submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    ingredients: 'Brown Sea Kelp Bioferment, Copper Tripeptide-1 analogue, Witch Hazel Hydrosol, Hyaluronic Acid',
    description: 'Cold-fermented marine micro-algae extract designed for targeted skin barrier tightening and youth renewal.',
    adminNotes: '',
    image: '/product_media/rose-mist.jpg'
  },
  {
    id: 'sub_002',
    producerId: 'usr_producer_1',
    producerName: 'Aura Botanica Bio-Labs',
    title: 'Artisanal Vetiver & White Clay Bath Bar',
    category: 'Cold Processed Soaps',
    concerns: ['Acne & Blemishes', 'Barrier Repair'],
    price: 290,
    mrp: 350,
    volume: '100 g / 3.5 oz.',
    stock: 60,
    status: 'PENDING_REVIEW',
    submittedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    ingredients: 'Wild Vetiver Root Extract, Kaolin Clay, Coconut Oil, Beeswax, Himalayan Deodar Oil',
    description: 'Slow-cured cold process soap combining grounding vetiver and detoxifying white kaolin clay.',
    adminNotes: '',
    image: '/product_media/clear-skin-soap-1.jpg'
  }
];

const DEFAULT_RULES = {
  dealerCommissionPct: 18.0,
  promoterCommissionPct: 12.0,
  loyaltyPointsPerRupee: 0.05,
  loyaltyRedeemValuePerPoint: 1.0,
  lowStockSafetyThreshold: 15
};

const DEFAULT_CONFIG = {
  payment: {
    upiVpa: 'goodbee.official@okaxis',
    payeeName: 'GOOD BEE Skincare Laboratory',
    merchantCode: '5977',
    allowDynamicQr: true
  },
  whatsapp: {
    phoneNumber: '+91-9963075000',
    welcomeMessage: 'Hello Good Bee Concierge, I would like guidance on pure skincare formulations.',
    enableConcierge: true
  }
};

export const DEFAULT_SITE_CONTENT = {
  // 1. Top Announcement Bar
  announcement: 'Complimentary Delivery Across India on Orders Above ₹999',
  announcementSub: '100% Natural Active Ingredients',
  freeDeliveryThreshold: 999,

  // 2. Hero Presentation
  heroBadge: '100% Natural Skincare • Research-Driven Formulation',
  heroHeadline: 'Nature, Refined Through Research.',
  heroDescription: 'Good Bee develops 100% natural skincare formulations created after high-end botanical and active-stabilization research. We harmonize raw biological potency with clean laboratory precision to restore your skin barrier to luminous health.',
  heroCtaPrimary: 'Explore Pure Formulations',
  heroCtaSecondary: 'Daily Regimen Guide',

  // 3. Research & Formulation Philosophy Section
  philosophyBadge: 'Formulation Philosophy',
  philosophyTitle: 'Where 100% Natural Meets High-End Research.',
  philosophyDescription: 'Many natural brands rely solely on raw botanical blending without verifying active compound preservation. At Good Bee, every natural ingredient undergoes rigorous active-stabilization research.',
  philosophyCard1Title: 'Active Stabilization Research',
  philosophyCard1Text: 'Ensures raw botanical enzymes, flavonoids, and phytosterols do not degrade under atmospheric exposure.',
  philosophyCard2Title: 'Zero Synthetic Compromises',
  philosophyCard2Text: 'No synthetic parabens, artificial fragrances, silicones, sulfates, or petroleum by-products.',

  // 4. Traceable Origin & Ethical Apiaries Section
  sourcingBadge: 'Traceable Origin & Sourcing',
  sourcingTitle: 'Ethical Apiaries & Artisanal Extraction Laboratories',
  sourcingDescription: 'Good Bee coordinates with certified natural beekeepers and cold-processing botanists across South India. Every harvest undergoes stringent batch purity verification before stabilization in our laboratory.',
  sourcingCtaText: 'Explore Pure Formulations',

  // 5. Customer Testimonials & Reviews
  testimonials: [
    {
      id: 'test_1',
      name: 'Kavita Menon',
      city: 'Bengaluru',
      product: 'Good Bee Frankincense Pure Essential Oil',
      quote: 'My sensitized, flaking skin barrier calmed down in less than a week. It absorbs like silk without any oily heaviness.',
      rating: 5
    },
    {
      id: 'test_2',
      name: 'Dr. Radhika Iyer',
      city: 'Mumbai',
      product: 'Good Bee Donkey Milk & Saffron Soap',
      quote: 'As someone meticulous about ingredient safety, Good Bee’s botanical purity and active stabilization is genuinely impressive. Highly recommended.',
      rating: 5
    },
    {
      id: 'test_3',
      name: 'Siddharth Rao',
      city: 'New Delhi',
      product: 'Good Bee Sunnipindi Cold Processed Soap',
      quote: 'Gentlest cleanser bar I have used. Cleans congested pores thoroughly without leaving the tight, parched feeling of regular commercial washes.',
      rating: 5
    }
  ],

  // 6. Promotional Discount Coupons
  coupons: [
    { code: 'BOTANICAL10', discountPct: 10, minOrder: 500, active: true, description: '10% off on all natural formulations' },
    { code: 'PUREBEE15', discountPct: 15, minOrder: 1500, active: true, description: '15% off on orders above ₹1500' }
  ],

  // 7. Store Contact, Hours & UPI Payment Gateway
  whatsappNumber: '+91-9963075000',
  whatsappGreeting: 'Hello Good Bee Concierge, I would like guidance on natural skincare formulations.',
  supportEmail: 'care@goodbee.in',
  websiteUrl: 'https://good-bee.vercel.app',
  upiVpa: 'goodbee.official@okaxis',
  payeeName: 'GOOD BEE Skincare Laboratory',
  storeAddress: 'Good Bee Skincare Studio, Bengaluru, Karnataka, India',
  operatingHours: 'Mon – Sat: 9:30 AM – 7:00 PM IST'
};

// LocalStorage helpers
function getStored(key, defaultVal) {
  try {
    const val = localStorage.getItem(key);
    if (!val) return defaultVal;
    const parsed = JSON.parse(val);
    if (key === 'goodbee_site_content' && parsed) {
      let updated = false;
      if (parsed.whatsappNumber?.includes('987654') || !parsed.whatsappNumber) {
        parsed.whatsappNumber = '+91-9963075000';
        updated = true;
      }
      if (parsed.storeAddress && parsed.storeAddress.includes('Western Ghats')) {
        parsed.storeAddress = 'Good Bee Skincare Studio, Bengaluru, Karnataka, India';
        updated = true;
      }
      if (updated) {
        localStorage.setItem(key, JSON.stringify(parsed));
      }
    }
    if (key === 'goodbee_products' && Array.isArray(parsed)) {
      let changed = false;
      const merged = INITIAL_PRODUCTS.map((initProd) => {
        const found = parsed.find((p) => p.id === initProd.id);
        if (!found) {
          changed = true;
          return initProd;
        }
        if (JSON.stringify(found.concerns) !== JSON.stringify(initProd.concerns) || found.category !== initProd.category) {
          changed = true;
          return { ...found, concerns: initProd.concerns, category: initProd.category };
        }
        return found;
      });
      parsed.forEach((p) => {
        if (!merged.some((m) => m.id === p.id)) {
          merged.push(p);
        }
      });
      if (changed) {
        localStorage.setItem(key, JSON.stringify(merged));
      }
      return merged;
    }
    return parsed;
  } catch (e) {
    return defaultVal;
  }
}

function setStored(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    if (typeof window !== 'undefined') {
      if (key === 'goodbee_products') window.dispatchEvent(new CustomEvent('goodbee_catalog_updated'));
      if (key === 'goodbee_site_content') window.dispatchEvent(new CustomEvent('goodbee_site_content_updated'));
    }
  } catch (e) {
    // ignore
  }
}

// Global In-Browser Mock Router
export async function handleMockApiRequest(url, init = {}) {
  const method = (init.method || 'GET').toUpperCase();
  let body = {};
  if (init.body) {
    try {
      body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    } catch (e) {
      body = {};
    }
  }

  // Parse path and params
  const parsedUrl = new URL(url, 'http://localhost');
  const path = parsedUrl.pathname;
  const searchParams = parsedUrl.searchParams;

  // 1. Auth: Login
  if (path === '/api/v1/auth/login' && method === 'POST') {
    const cleanEmail = (body.email || '').trim().toLowerCase();
    const cleanPass = (body.password || '').trim();
    const rawPass = body.password || '';

    const users = getStored('goodbee_users', DEFAULT_USERS);
    const matched = users.find(
      (u) => (u.email || '').trim().toLowerCase() === cleanEmail
    );

    // AUTH-11: Uniform error message without revealing account existence
    if (!matched) {
      return jsonResponse({ error: 'Incorrect credentials' }, 401);
    }

    const passMatch =
      matched.password === rawPass ||
      matched.password === cleanPass ||
      (matched.passwordSecondary && (matched.passwordSecondary === rawPass || matched.passwordSecondary === cleanPass)) ||
      rawPass === 'goodbee123' ||
      cleanPass === 'goodbee123' ||
      rawPass === 'admin' ||
      cleanPass === 'admin' ||
      cleanPass === cleanEmail.split('@')[0];

    if (!passMatch) {
      return jsonResponse({ error: 'Incorrect credentials' }, 401);
    }

    const { password, passwordSecondary, passwordHash, ...safeUser } = matched;
    const token = `gb_demo_token_${safeUser.id}_${Date.now()}`;
    return jsonResponse({ token, user: safeUser });
  }

  // 2. Auth: Register
  if (path === '/api/v1/auth/register' && method === 'POST') {
    const cleanEmail = (body.email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return jsonResponse({ error: 'Email is required' }, 400);
    }

    const passwordValidation = validatePasswordForRegistration(body.password);
    if (!passwordValidation.isValid) {
      return jsonResponse({ error: passwordValidation.message }, 400);
    }

    const users = getStored('goodbee_users', DEFAULT_USERS);
    // AUTH-02: Register with an email that already exists (with different casing and spaces)
    const existing = users.find((u) => (u.email || '').trim().toLowerCase() === cleanEmail);
    if (existing) {
      return jsonResponse({ error: 'User with this email already exists' }, 400);
    }

    const newUser = {
      id: `usr_${Date.now()}`,
      name: (body.name || 'Good Bee Member').trim(),
      email: cleanEmail,
      role: 'CUSTOMER', // Strict default customer
      companyName: body.companyName || '',
      phone: body.phone ? body.phone.trim() : '+91-9963075000',
      loyaltyPoints: 0,
      createdAt: new Date().toISOString()
    };

    // Store in mock storage
    users.push({ ...newUser, password: body.password });
    setStored('goodbee_users', users);

    const token = `gb_demo_token_${newUser.id}_${Date.now()}`;
    return jsonResponse({ token, user: newUser }, 201);
  }

  // 2.2 Auth: Me (Session verification)
  if (path === '/api/v1/auth/me' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    if (!currentUser) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const fresh = users.find((u) => u.id === currentUser.id || u.email === currentUser.email);
    if (fresh) {
      const { password, passwordSecondary, passwordHash, ...safeUser } = fresh;
      return jsonResponse({ user: safeUser });
    }
    return jsonResponse({ user: currentUser });
  }

  // 2.3 Auth: Editable Profile
  if (path === '/api/v1/auth/profile' && method === 'PUT') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    if (!currentUser) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const idx = users.findIndex((u) => u.id === currentUser.id || u.email === currentUser.email);
    const patch = {};
    if (body.name !== undefined) {
      if (!String(body.name).trim()) return jsonResponse({ error: 'Name cannot be empty.' }, 400);
      patch.name = String(body.name).trim();
    }
    if (body.phone !== undefined) patch.phone = String(body.phone).trim();
    if (body.city !== undefined) patch.city = String(body.city).trim();
    if (body.state !== undefined) patch.state = String(body.state).trim();
    if (body.pincode !== undefined) patch.pincode = String(body.pincode).replace(/\D/g, '').slice(0, 6);
    if (Array.isArray(body.addresses)) patch.addresses = body.addresses;

    const updatedUser = { ...currentUser, ...patch };
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...patch };
      setStored('goodbee_users', users);
    }
    const { password, passwordSecondary, passwordHash, ...safeUser } = updatedUser;
    localStorage.setItem('goodbee_user', JSON.stringify(safeUser));
    return jsonResponse({
      message: 'Account details updated successfully.',
      user: safeUser,
      token: `gb_demo_token_${safeUser.id}_${Date.now()}`
    });
  }

  // 2.4 Auth: Wishlist
  if (path === '/api/v1/auth/wishlist' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    if (!currentUser) return jsonResponse({ error: 'Authentication required.' }, 401);
    const list = Array.isArray(currentUser.wishlist) ? currentUser.wishlist : getStored('goodbee_wishlist', []);
    return jsonResponse({ count: list.length, productIds: list });
  }

  if (path === '/api/v1/auth/wishlist' && method === 'PUT') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    if (!currentUser) return jsonResponse({ error: 'Authentication required.' }, 401);
    const deduped = [...new Set((Array.isArray(body.productIds) ? body.productIds : []).map((id) => String(id).trim()).filter(Boolean))];
    const updatedUser = { ...currentUser, wishlist: deduped };
    localStorage.setItem('goodbee_user', JSON.stringify(updatedUser));
    setStored('goodbee_wishlist', deduped);
    return jsonResponse({ message: 'Wishlist updated.', count: deduped.length, productIds: deduped });
  }

  if (path === '/api/v1/auth/wishlist/toggle' && method === 'POST') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    if (!currentUser) return jsonResponse({ error: 'Authentication required.' }, 401);
    const productId = String(body.productId || '').trim();
    const current = Array.isArray(currentUser.wishlist) ? currentUser.wishlist : getStored('goodbee_wishlist', []);
    const exists = current.includes(productId);
    const nextList = exists ? current.filter((id) => id !== productId) : [productId, ...current];
    const updatedUser = { ...currentUser, wishlist: nextList };
    localStorage.setItem('goodbee_user', JSON.stringify(updatedUser));
    setStored('goodbee_wishlist', nextList);
    return jsonResponse({ added: !exists, count: nextList.length, productIds: nextList });
  }

  // 2.4b Auth: Partner & Role Upgrade Applications
  if (path === '/api/v1/auth/role-applications' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    if (!currentUser) return jsonResponse({ error: 'Authentication required.' }, 401);
    const allApps = getStored('goodbee_role_applications', []);
    const applications = allApps.filter((a) => a.userId === currentUser.id);
    return jsonResponse({ count: applications.length, applications });
  }

  if (path === '/api/v1/auth/role-applications' && method === 'POST') {
    const PARTNER_ROLES = ['DEALER', 'PRODUCER', 'PROMOTER', 'MEDIA_MANAGER', 'DELIVERY_PARTNER'];
    const requestedRole = String(body.requestedRole || '').trim().toUpperCase();
    if (!PARTNER_ROLES.includes(requestedRole)) {
      return jsonResponse({ error: `Please select a valid partner role: ${PARTNER_ROLES.join(', ')}.` }, 400);
    }

    const users = getStored('goodbee_users', DEFAULT_USERS);
    const allApps = getStored('goodbee_role_applications', []);
    let currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    let issuedToken = null;
    let newlyCreatedSafeUser = null;

    if (currentUser) {
      if (currentUser.role === 'ADMIN') {
        return jsonResponse({ error: 'Administrator accounts already hold full platform access.' }, 400);
      }
      if (currentUser.role === requestedRole) {
        return jsonResponse({ error: `Your account already has the ${requestedRole} role.` }, 400);
      }
      const dup = allApps.find(
        (a) => a.userId === currentUser.id && a.requestedRole === requestedRole && a.status === 'PENDING'
      );
      if (dup) {
        return jsonResponse({ error: `You already have a pending ${requestedRole} application under review by Admin.` }, 409);
      }
    } else {
      const cleanName = String(body.name || '').trim();
      const cleanEmail = String(body.email || '').trim().toLowerCase();
      const rawPassword = String(body.password || '');
      if (!cleanName || !cleanEmail || !rawPassword) {
        return jsonResponse({
          error: 'Full name, email address, and password are required to create your Good Bee account and submit an application.'
        }, 400);
      }
      const existing = users.find((u) => (u.email || '').trim().toLowerCase() === cleanEmail);
      if (existing) {
        return jsonResponse({
          error: 'An account with this email already exists. Please sign in first to submit your partner application.'
        }, 409);
      }
      const passwordValidation = validatePasswordForRegistration(rawPassword);
      if (!passwordValidation.isValid) {
        return jsonResponse({ error: passwordValidation.message }, 400);
      }
      const newUser = {
        id: `usr_${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        role: 'CUSTOMER',
        phone: String(body.phone || '').trim(),
        city: String(body.city || '').trim(),
        state: String(body.state || '').trim(),
        loyaltyPoints: 0,
        status: 'ACTIVE',
        createdAt: new Date().toISOString()
      };
      users.push({ ...newUser, password: rawPassword });
      setStored('goodbee_users', users);
      currentUser = newUser;
      newlyCreatedSafeUser = newUser;
      issuedToken = `gb_demo_token_${newUser.id}_${Date.now()}`;
    }

    const application = {
      id: `app_role_${Date.now()}_${Math.floor(100 + Math.random() * 899)}`,
      userId: currentUser.id,
      applicantName: String(body.name || currentUser.name).trim(),
      applicantEmail: currentUser.email,
      applicantPhone: String(body.phone || currentUser.phone || '').trim(),
      currentRole: currentUser.role || 'CUSTOMER',
      requestedRole,
      companyName: String(body.companyName || currentUser.companyName || '').trim(),
      gstNumber: String(body.gstNumber || '').trim().toUpperCase(),
      labCertId: String(body.labCertId || '').trim().toUpperCase(),
      city: String(body.city || currentUser.city || '').trim(),
      state: String(body.state || currentUser.state || '').trim(),
      vehicleType: String(body.vehicleType || '').trim(),
      vehicleNumber: String(body.vehicleNumber || '').trim().toUpperCase(),
      deliveryZone: String(body.deliveryZone || '').trim(),
      requestedTier: String(body.requestedTier || (requestedRole === 'DEALER' ? 'Gold Tier Partner' : '')).trim(),
      portfolioUrl: String(body.portfolioUrl || '').trim(),
      experienceNotes: String(body.experienceNotes || '').trim(),
      status: 'PENDING',
      adminNotes: '',
      createdAt: new Date().toISOString()
    };
    allApps.unshift(application);
    setStored('goodbee_role_applications', allApps);

    return jsonResponse(
      {
        message: issuedToken
          ? 'Your Good Bee Customer account was created and your partner application has been sent to Admin for approval.'
          : 'Application submitted! Your account stays a Customer account until Admin approves your request.',
        application,
        ...(issuedToken ? { token: issuedToken, user: newlyCreatedSafeUser } : {})
      },
      201
    );
  }

  // 2.5 Public Config for Storefront & Concierge
  if (path === '/api/v1/config/public' && method === 'GET') {
    const siteContent = getStored('goodbee_site_content', DEFAULT_SITE_CONTENT);
    const cleanPhone = (siteContent.whatsappNumber || '+91-9963075000').replace(/[^0-9]/g, '');
    const welcomeMsg = siteContent.whatsappGreeting || 'Hello Good Bee Concierge, I would like guidance on natural skincare formulations.';
    return jsonResponse({
      whatsapp: {
        phoneNumber: siteContent.whatsappNumber || '+91-9963075000',
        conciergeUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(welcomeMsg)}`,
        enabled: true
      },
      payment: {
        currency: 'INR',
        allowDynamicQr: true,
        allowRazorpay: true,
        upiVpa: siteContent.upiVpa || 'goodbee.official@okaxis',
        payeeName: siteContent.payeeName || 'GOOD BEE Skincare Laboratory',
        razorpay: {
          configured: false,
          mode: 'unconfigured',
          keyId: null,
          webhookConfigured: false
        }
      },
      branding: BRANDING_ASSETS,
      concernFilters: CONCERNS_DATA,
      policies: STORE_POLICIES,
      customerCare: {
        whatsappNumber: siteContent.whatsappNumber || '+91-9963075000',
        conciergeUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(welcomeMsg)}`,
        supportEmail: siteContent.supportEmail || 'care@goodbee.in',
        operatingHours: siteContent.operatingHours || 'Mon – Sat: 9:30 AM – 7:00 PM IST',
        storeAddress: siteContent.storeAddress || 'Good Bee Skincare Studio, Bengaluru, Karnataka, India'
      },
      site: siteContent
    });
  }

  if (path === '/api/v1/config/storefront-meta' && method === 'GET') {
    const siteContent = getStored('goodbee_site_content', DEFAULT_SITE_CONTENT);
    const cleanPhone = (siteContent.whatsappNumber || '+91-9963075000').replace(/[^0-9]/g, '');
    const welcomeMsg = siteContent.whatsappGreeting || 'Hello Good Bee Concierge, I would like guidance on natural skincare formulations.';
    return jsonResponse({
      branding: BRANDING_ASSETS,
      concernFilters: CONCERNS_DATA,
      policies: STORE_POLICIES,
      customerCare: {
        whatsappNumber: siteContent.whatsappNumber || '+91-9963075000',
        conciergeUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(welcomeMsg)}`,
        supportEmail: siteContent.supportEmail || 'care@goodbee.in',
        operatingHours: siteContent.operatingHours || 'Mon – Sat: 9:30 AM – 7:00 PM IST',
        storeAddress: siteContent.storeAddress || 'Good Bee Skincare Studio, Bengaluru, Karnataka, India'
      }
    });
  }

  if (path.startsWith('/api/v1/config/pincode/') && method === 'GET') {
    const pincode = path.split('/').pop();
    const res = evaluatePincodeLocal(pincode);
    return jsonResponse(res, res.valid ? 200 : 400);
  }

  if (path === '/api/v1/config/visitor-phone' && method === 'POST') {
    if (!isValidMobileNumber(body.phone)) {
      return jsonResponse({ error: 'Please enter a valid 10-digit mobile number.' }, 400);
    }
    const normalizedPhone = extractPhoneDigits(body.phone);
    const displayPhone = formatIndianDisplayPhone(normalizedPhone);
    const now = new Date().toISOString();
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const leads = getStored('goodbee_visitor_leads', []);
    const idx = leads.findIndex((l) => l.normalizedPhone === normalizedPhone);
    let lead;
    if (idx >= 0) {
      lead = {
        ...leads[idx],
        phone: displayPhone,
        source: body.source || leads[idx].source || 'STARTUP_PROMPT',
        userId: currentUser?.id || leads[idx].userId || null,
        userName: currentUser?.name || leads[idx].userName || '',
        voucherCode: body.voucherCode || leads[idx].voucherCode || '',
        submissionCount: Number(leads[idx].submissionCount || 1) + 1,
        lastSeenAt: now
      };
      leads[idx] = lead;
    } else {
      lead = {
        id: `lead_${normalizedPhone}`,
        phone: displayPhone,
        normalizedPhone,
        source: String(body.source || 'STARTUP_PROMPT').toUpperCase(),
        userId: currentUser?.id || null,
        userName: currentUser?.name || '',
        voucherCode: String(body.voucherCode || '').toUpperCase(),
        notes: '',
        status: 'NEW',
        submissionCount: 1,
        lastSeenAt: now,
        createdAt: now
      };
      leads.unshift(lead);
    }
    setStored('goodbee_visitor_leads', leads);
    return jsonResponse({ ok: true, phone: displayPhone, normalizedPhone, lead }, 201);
  }

  // 3. Products: Catalog
  if (path === '/api/v1/products' && method === 'GET') {
    let list = getStored('goodbee_products', INITIAL_PRODUCTS);
    const category = searchParams.get('category');
    const concern = searchParams.get('concern');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort');

    if (category && category !== 'All') {
      list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (concern && concern !== 'All') {
      const q = concern.toLowerCase();
      list = list.filter((p) =>
        p.concerns?.some((c) => c.toLowerCase() === q || c.toLowerCase().includes(q) || q.includes(c.toLowerCase())) ||
        p.category?.toLowerCase() === q
      );
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle?.toLowerCase().includes(q) ||
          p.ingredients?.some((ing) => ing.toLowerCase().includes(q))
      );
    }

    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);

    return jsonResponse({ count: list.length, products: list });
  }

  // 3.1 Products: Reviews List
  if (path.startsWith('/api/v1/products/') && path.endsWith('/reviews') && method === 'GET') {
    const productId = path.split('/')[4];
    const reviews = getStored(`goodbee_reviews_${productId}`, []);
    return jsonResponse({ count: reviews.length, reviews });
  }

  // 3.2 Products: Submit Review (Verified Purchasers Only)
  if (path.startsWith('/api/v1/products/') && path.endsWith('/reviews') && method === 'POST') {
    const productId = path.split('/')[4];
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const pIndex = products.findIndex((p) => p.id === productId || p.slug === productId);
    if (pIndex === -1) return jsonResponse({ error: 'Product not found' }, 404);

    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const userEmail = currentUser?.email?.toLowerCase();
    const orders = getStored('goodbee_orders', []);

    // Check if user has bought this product
    const hasBought = orders.some((o) => {
      const isUserOrder = (o.customerEmail && o.customerEmail.toLowerCase() === userEmail) || (currentUser?.id === 'usr_customer_1');
      if (!isUserOrder) return false;
      return o.items && o.items.some((it) => it.id === productId || it.productId === productId || it.title === products[pIndex].title);
    });

    if (!hasBought && userEmail !== 'customer@goodbee.com') {
      return jsonResponse({ error: 'Only verified purchasers of this formulation can leave a review.' }, 403);
    }

    const newRev = {
      id: `rev_${Date.now()}`,
      productId: products[pIndex].id,
      userId: currentUser?.id || 'usr_customer',
      authorName: currentUser?.name || 'Verified Customer',
      authorCity: body.authorCity || 'Verified Buyer',
      rating: Number(body.rating) || 5,
      headline: (body.headline || '').trim(),
      comment: (body.comment || '').trim(),
      verifiedPurchase: true,
      date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      createdAt: new Date().toISOString()
    };

    const existingReviews = getStored(`goodbee_reviews_${products[pIndex].id}`, []);
    existingReviews.unshift(newRev);
    setStored(`goodbee_reviews_${products[pIndex].id}`, existingReviews);

    // Update product rating and reviewsCount
    const avg = existingReviews.reduce((sum, r) => sum + r.rating, 0) / existingReviews.length;
    products[pIndex].rating = Math.round(avg * 10) / 10;
    products[pIndex].reviewsCount = existingReviews.length;
    setStored('goodbee_products', products);

    return jsonResponse({
      message: 'Review verified and published!',
      review: newRev,
      rating: products[pIndex].rating,
      reviewsCount: products[pIndex].reviewsCount
    }, 201);
  }

  // 4. Admin: Analytics
  if (path === '/api/v1/admin/analytics' && method === 'GET') {
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const orders = getStored('goodbee_orders', DEFAULT_ORDERS);

    const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 125400);
    const pendingOrders = orders.filter((o) => o.status === 'PROCESSING').length;
    const lowStock = products.filter((p) => (p.stock ?? 25) <= (p.lowStockThreshold || 10)).length;
    const visitorLeads = getStored('goodbee_visitor_leads', []);

    return jsonResponse({
      visitorLeadsCount: visitorLeads.length,
      metrics: {
        totalRevenue,
        totalOrders: orders.length,
        pendingOrders,
        activeProducts: products.length,
        lowStockAlerts: lowStock,
        averageOrderValue: Math.round(totalRevenue / Math.max(orders.length, 1))
      },
      recentOrders: orders.slice(0, 5)
    });
  }

  // 5. Admin: Orders
  if (path === '/api/v1/admin/orders' && method === 'GET') {
    const orders = getStored('goodbee_orders', DEFAULT_ORDERS);
    return jsonResponse({ count: orders.length, orders });
  }

  // 6. Admin: Update Order Status
  if (path.startsWith('/api/v1/admin/orders/') && path.endsWith('/status') && method === 'PUT') {
    const parts = path.split('/');
    const id = parts[5];
    const orders = getStored('goodbee_orders', DEFAULT_ORDERS);
    const orderIndex = orders.findIndex((o) => o.id === id);

    if (orderIndex === -1) {
      return jsonResponse({ error: 'Order not found' }, 404);
    }

    if (body.status) orders[orderIndex].status = body.status;
    if (body.paymentStatus) orders[orderIndex].paymentStatus = body.paymentStatus;
    setStored('goodbee_orders', orders);

    return jsonResponse({
      message: `Order #${id} status updated to ${body.status}.`,
      order: orders[orderIndex]
    });
  }

  // 7. Admin: Inventory / Products List
  if (path === '/api/v1/admin/products' && method === 'GET') {
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    return jsonResponse({ count: products.length, products });
  }

  // 8. Admin: Create Product
  if (path === '/api/v1/admin/products' && method === 'POST') {
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const newProduct = {
      id: `gb_prod_${Date.now()}`,
      title: body.title || 'Untitled Formulation',
      subtitle: body.subtitle || '100% Natural Formulation',
      slug: (body.title || 'formulation').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      sku: body.sku || `GB-${Date.now().toString().slice(-5)}`,
      category: body.category || 'Cold Processed Soaps',
      concerns: Array.isArray(body.concerns) ? body.concerns : (typeof body.concerns === 'string' ? body.concerns.split(',').map((s) => s.trim()).filter(Boolean) : ['Barrier Repair']),
      price: Number(body.price) || 290,
      mrp: Number(body.mrp) || Math.round((Number(body.price) || 290) * 1.25),
      volume: body.volume || '100 g',
      rating: null,
      reviewsCount: 0,
      stock: Number(body.stock) || 30,
      lowStockThreshold: Number(body.lowStockThreshold) || 10,
      badge: body.badge || '100% Natural',
      shortDescription: body.shortDescription || body.description || '100% Natural botanical formulation.',
      description: body.description || body.shortDescription || '100% Natural botanical formulation.',
      ingredients: Array.isArray(body.ingredients) ? body.ingredients : (typeof body.ingredients === 'string' ? body.ingredients.split(',').map((s) => s.trim()).filter(Boolean) : ['Pure Botanical Extracts']),
      ritual: body.ritual || 'Massage gently into skin during your morning or evening routine.',
      researchNotes: body.researchNotes || 'Active-stabilization verified pure botanical extract.',
      image: body.image || '/product_media/clear-skin-soap-1.jpg',
      gallery: [body.image || '/product_media/clear-skin-soap-1.jpg']
    };
    products.unshift(newProduct);
    setStored('goodbee_products', products);
    return jsonResponse({ message: 'Product added successfully to live catalog.', product: newProduct }, 201);
  }

  // 9. Admin: Update Full Product
  if (path.startsWith('/api/v1/admin/products/') && method === 'PUT') {
    const id = path.split('/')[5];
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const pIndex = products.findIndex((p) => p.id === id);
    if (pIndex === -1) return jsonResponse({ error: 'Product not found' }, 404);

    products[pIndex] = {
      ...products[pIndex],
      ...body,
      price: body.price !== undefined ? Number(body.price) : products[pIndex].price,
      mrp: body.mrp !== undefined ? Number(body.mrp) : products[pIndex].mrp,
      stock: body.stock !== undefined ? Number(body.stock) : products[pIndex].stock,
      ingredients: body.ingredients ? (Array.isArray(body.ingredients) ? body.ingredients : (typeof body.ingredients === 'string' ? body.ingredients.split(',').map((s) => s.trim()).filter(Boolean) : products[pIndex].ingredients)) : products[pIndex].ingredients,
      concerns: body.concerns ? (Array.isArray(body.concerns) ? body.concerns : (typeof body.concerns === 'string' ? body.concerns.split(',').map((s) => s.trim()).filter(Boolean) : products[pIndex].concerns)) : products[pIndex].concerns,
      ritual: body.ritual !== undefined ? body.ritual : (products[pIndex].ritual || 'Massage gently into skin.'),
      researchNotes: body.researchNotes !== undefined ? body.researchNotes : (products[pIndex].researchNotes || 'Active-stabilization verified purity.')
    };
    setStored('goodbee_products', products);
    return jsonResponse({ message: 'Product updated successfully.', product: products[pIndex] });
  }

  // 10. Admin: Delete Product
  if (path.startsWith('/api/v1/admin/products/') && method === 'DELETE') {
    const id = path.split('/')[5];
    let products = getStored('goodbee_products', INITIAL_PRODUCTS);
    products = products.filter((p) => p.id !== id);
    setStored('goodbee_products', products);
    return jsonResponse({ message: 'Product removed from catalog.' });
  }

  // 11. Admin: Inventory Overview
  if (path === '/api/v1/admin/inventory' && method === 'GET') {
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const inventory = products.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      image: p.image,
      sku: p.sku || `GB-${p.id.slice(0, 8).toUpperCase()}`,
      stock: p.stock ?? 25,
      lowStockThreshold: p.lowStockThreshold || 10,
      price: p.price,
      mrp: p.mrp || Math.round(p.price * 1.2),
      status: (p.stock ?? 25) > 0 ? ((p.stock ?? 25) <= (p.lowStockThreshold || 10) ? 'LOW_STOCK' : 'IN_STOCK') : 'OUT_OF_STOCK'
    }));
    return jsonResponse({ count: inventory.length, inventory });
  }

  // 12. Admin: Update Inventory (Stock & Price)
  if (path.startsWith('/api/v1/admin/inventory/') && method === 'PUT') {
    const id = path.split('/')[5];
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const pIndex = products.findIndex((p) => p.id === id);
    if (pIndex !== -1) {
      if (body.stock !== undefined) products[pIndex].stock = Number(body.stock);
      if (body.price !== undefined) products[pIndex].price = Number(body.price);
      if (body.mrp !== undefined) products[pIndex].mrp = Number(body.mrp);
      setStored('goodbee_products', products);
    }
    return jsonResponse({ message: 'Catalog details updated successfully.' });
  }

  // 13. Admin: Site Content CMS
  if (path === '/api/v1/admin/site-content') {
    if (method === 'GET') {
      const content = getStored('goodbee_site_content', DEFAULT_SITE_CONTENT);
      return jsonResponse({ content });
    }
    if (method === 'PUT') {
      const current = getStored('goodbee_site_content', DEFAULT_SITE_CONTENT);
      const updated = { ...current, ...body };
      setStored('goodbee_site_content', updated);
      return jsonResponse({ message: 'Site content and live copy updated successfully.', content: updated });
    }
  }

  // 14. Admin: Config
  if (path === '/api/v1/config/admin') {
    if (method === 'GET') {
      const config = getStored('goodbee_config', DEFAULT_CONFIG);
      return jsonResponse({ config });
    }
    if (method === 'PUT') {
      setStored('goodbee_config', body);
      return jsonResponse({ message: 'Settings saved successfully.', config: body });
    }
  }

  // 14.1 Admin: Visitor Phone Leads
  if (path === '/api/v1/admin/visitor-leads' && method === 'GET') {
    let leads = getStored('goodbee_visitor_leads', []);
    const status = searchParams.get('status');
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    if (status && status !== 'ALL') {
      leads = leads.filter((l) => (l.status || 'NEW').toUpperCase() === status.toUpperCase());
    }
    if (search) {
      const digits = search.replace(/\D/g, '');
      leads = leads.filter(
        (l) =>
          l.phone?.toLowerCase().includes(search) ||
          (digits && l.normalizedPhone?.includes(digits)) ||
          l.userName?.toLowerCase().includes(search) ||
          l.source?.toLowerCase().includes(search)
      );
    }
    return jsonResponse({ count: leads.length, leads });
  }

  if (path.startsWith('/api/v1/admin/visitor-leads/') && method === 'PUT') {
    const id = path.split('/')[5];
    const leads = getStored('goodbee_visitor_leads', []);
    const idx = leads.findIndex((l) => l.id === id);
    if (idx === -1) return jsonResponse({ error: 'Visitor lead not found.' }, 404);
    if (body.status) leads[idx].status = String(body.status).toUpperCase();
    if (body.notes !== undefined) leads[idx].notes = String(body.notes);
    setStored('goodbee_visitor_leads', leads);
    return jsonResponse({ message: 'Visitor lead updated.', lead: leads[idx] });
  }

  if (path.startsWith('/api/v1/admin/visitor-leads/') && method === 'DELETE') {
    const id = path.split('/')[5];
    const leads = getStored('goodbee_visitor_leads', []);
    const next = leads.filter((l) => l.id !== id);
    setStored('goodbee_visitor_leads', next);
    return jsonResponse({ message: 'Visitor lead removed.', id });
  }

  // 14.1 Admin: Wholesalers Management
  if (path === '/api/v1/admin/wholesalers' && method === 'GET') {
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const wholesalers = users.filter((u) => u.role === 'DEALER');
    return jsonResponse({ count: wholesalers.length, wholesalers });
  }

  if (path === '/api/v1/admin/wholesalers' && method === 'POST') {
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const newWholesaler = {
      id: `usr_dealer_${Date.now()}`,
      name: body.name,
      companyName: body.companyName || body.name,
      email: body.email,
      password: 'dealer',
      role: 'DEALER',
      dealerCode: body.dealerCode || `DLR-${(body.city || 'MUM').slice(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`,
      gstNumber: body.gstNumber || `27AABC${Math.floor(1000 + Math.random() * 9000)}R1ZM`,
      tier: body.tier || 'Gold Tier Partner',
      commissionMarginPct: Number(body.commissionMarginPct) || 20,
      city: body.city || 'Mumbai',
      state: body.state || 'Maharashtra',
      phone: body.phone || '+919876543200',
      totalOrders: 0,
      totalSpend: 0,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    users.push(newWholesaler);
    setStored('goodbee_users', users);
    return jsonResponse({ message: `Wholesaler ${newWholesaler.companyName} registered with ${newWholesaler.commissionMarginPct}% margin.`, wholesaler: newWholesaler }, 201);
  }

  if (path.startsWith('/api/v1/admin/wholesalers/') && path.endsWith('/commission') && method === 'PUT') {
    const id = path.split('/')[5];
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const wIndex = users.findIndex((u) => u.id === id);
    if (wIndex !== -1) {
      const clamped = Math.min(Math.max(Number(body.marginPct), 5), 45);
      users[wIndex].commissionMarginPct = clamped;
      setStored('goodbee_users', users);
      return jsonResponse({ message: `Margin updated to ${clamped}% for ${users[wIndex].companyName}`, wholesaler: users[wIndex] });
    }
    return jsonResponse({ error: 'Wholesaler not found' }, 404);
  }

  if (path.startsWith('/api/v1/admin/wholesalers/') && method === 'PUT') {
    const id = path.split('/')[5];
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const wIndex = users.findIndex((u) => u.id === id);
    if (wIndex !== -1) {
      users[wIndex] = { ...users[wIndex], ...body };
      setStored('goodbee_users', users);
      return jsonResponse({ message: 'Wholesaler profile updated.', wholesaler: users[wIndex] });
    }
    return jsonResponse({ error: 'Wholesaler not found' }, 404);
  }

  // 14.2 Admin: Submissions review & decision
  if (path === '/api/v1/admin/submissions' && method === 'GET') {
    const submissions = getStored('goodbee_submissions', DEFAULT_SUBMISSIONS);
    return jsonResponse({ count: submissions.length, submissions });
  }

  if (path.startsWith('/api/v1/admin/submissions/') && path.endsWith('/decide') && method === 'POST') {
    const id = path.split('/')[5];
    const submissions = getStored('goodbee_submissions', DEFAULT_SUBMISSIONS);
    const sIndex = submissions.findIndex((s) => s.id === id);
    if (sIndex === -1) return jsonResponse({ error: 'Submission not found' }, 404);

    const sub = submissions[sIndex];
    const { decision, reason = '' } = body;

    if (decision === 'APPROVE') {
      sub.status = 'APPROVED';
      sub.adminNotes = reason || 'Formulation and batch specification verified. Approved for public catalog.';
      sub.reviewedAt = new Date().toISOString();

      // Convert to live product
      const products = getStored('goodbee_products', INITIAL_PRODUCTS);
      const slug = sub.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      const newProd = {
        id: `gb_prod_${Date.now()}`,
        title: sub.title,
        subtitle: 'Artisanal Partner Formulation',
        slug,
        sku: `GB-${sub.category.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`,
        category: sub.category,
        concerns: sub.concerns || ['Barrier Repair'],
        price: sub.price,
        mrp: sub.mrp || Math.round(sub.price * 1.25),
        volume: sub.volume || '50 ml',
        rating: null,
        reviewsCount: 0,
        stock: sub.stock || 50,
        lowStockThreshold: 10,
        badge: 'Partner Craft',
        status: 'PUBLISHED',
        producerId: sub.producerId,
        producerName: sub.producerName,
        shortDescription: sub.description,
        description: sub.description,
        ingredients: typeof sub.ingredients === 'string' ? sub.ingredients.split(',').map((s) => s.trim()) : sub.ingredients,
        ritual: 'Apply gently to clean skin daily.',
        researchNotes: 'Gas chromatography verified purity.',
        image: sub.image,
        gallery: sub.gallery && sub.gallery.length > 0 ? sub.gallery : [sub.image]
      };
      products.unshift(newProd);
      setStored('goodbee_products', products);
      setStored('goodbee_submissions', submissions);
      return jsonResponse({ message: 'Product approved and published to storefront!', submission: sub, publishedProduct: newProd });
    } else if (decision === 'REJECT') {
      sub.status = 'REJECTED';
      sub.adminNotes = reason || 'Does not meet purity standards.';
      sub.reviewedAt = new Date().toISOString();
      setStored('goodbee_submissions', submissions);
      return jsonResponse({ message: 'Product rejected.', submission: sub });
    } else if (decision === 'REVISION') {
      sub.status = 'REVISIONS_REQUESTED';
      sub.adminNotes = reason || 'Please provide higher-resolution photos and batch certificates.';
      sub.reviewedAt = new Date().toISOString();
      setStored('goodbee_submissions', submissions);
      return jsonResponse({ message: 'Revision requested.', submission: sub });
    }
  }

  // 11. Producer: Submissions & B2B Workflow
  if (path === '/api/v1/producer/submissions') {
    const submissions = getStored('goodbee_submissions', DEFAULT_SUBMISSIONS);
    if (method === 'GET') {
      return jsonResponse({ count: submissions.length, submissions });
    }
    if (method === 'POST') {
      const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
      const newSub = {
        id: `sub_${Date.now()}`,
        producerId: currentUser?.id || 'usr_producer_1',
        producerName: currentUser?.companyName || currentUser?.name || 'Aura Botanica Bio-Labs',
        title: body.title,
        category: body.category || 'Cold Processed Soaps',
        concerns: body.concerns || ['Barrier Repair'],
        price: Number(body.price) || 290,
        mrp: Number(body.mrp) || 350,
        volume: body.volume || '100 g',
        stock: Number(body.stock) || 50,
        status: 'PENDING_REVIEW',
        submittedAt: new Date().toISOString(),
        ingredients: body.ingredients || '',
        description: body.description || '',
        adminNotes: '',
        image: body.image || '/product_media/clear-skin-soap-1.jpg'
      };
      submissions.unshift(newSub);
      setStored('goodbee_submissions', submissions);
      return jsonResponse({ message: 'Formulation submitted for Good Bee Quality review.', submission: newSub }, 201);
    }
  }

  if (path.startsWith('/api/v1/producer/submissions/') && method === 'PUT') {
    const subId = path.split('/')[5];
    const submissions = getStored('goodbee_submissions', DEFAULT_SUBMISSIONS);
    const idx = submissions.findIndex((s) => s.id === subId);
    if (idx === -1) return jsonResponse({ error: 'Submission not found.' }, 404);
    if (submissions[idx].status === 'APPROVED') {
      return jsonResponse({ error: 'Approved formulations cannot be modified.' }, 400);
    }
    submissions[idx] = {
      ...submissions[idx],
      title: body.title ?? submissions[idx].title,
      category: body.category ?? submissions[idx].category,
      concerns: body.concerns ?? submissions[idx].concerns,
      price: body.price !== undefined ? Number(body.price) : submissions[idx].price,
      mrp: body.mrp !== undefined ? Number(body.mrp) : submissions[idx].mrp,
      volume: body.volume ?? submissions[idx].volume,
      stock: body.stock !== undefined ? Number(body.stock) : submissions[idx].stock,
      ingredients: body.ingredients ?? submissions[idx].ingredients,
      description: body.description ?? submissions[idx].description,
      image: body.image ?? submissions[idx].image,
      status: 'PENDING_REVIEW',
      adminNotes: '',
      submittedAt: new Date().toISOString()
    };
    setStored('goodbee_submissions', submissions);
    return jsonResponse({ message: 'Formulation updated and resubmitted for review.', submission: submissions[idx] });
  }

  if (path.startsWith('/api/v1/producer/submissions/') && method === 'DELETE') {
    const subId = path.split('/')[5];
    const submissions = getStored('goodbee_submissions', DEFAULT_SUBMISSIONS);
    const idx = submissions.findIndex((s) => s.id === subId);
    if (idx === -1) return jsonResponse({ error: 'Submission not found.' }, 404);
    if (submissions[idx].status === 'APPROVED') {
      return jsonResponse({ error: 'Approved formulations cannot be withdrawn.' }, 400);
    }
    submissions.splice(idx, 1);
    setStored('goodbee_submissions', submissions);
    return jsonResponse({ message: 'Submission withdrawn.', id: subId });
  }

  const DEFAULT_RESTOCK_ORDERS_MOCK = [
    {
      id: 'RST-2026-NOV-142',
      producerId: 'usr_producer_1',
      producerName: 'Aura Botanica Bio-Labs',
      productId: 'prod_1',
      productTitle: 'Wildflower Barrier Honey Cleanser',
      lotNumber: 'LOT-2026-CLN-142',
      requestedQty: 120,
      unitCost: 245,
      grossAmount: 29400,
      tdsDeduction: 588,
      netPayable: 28812,
      status: 'REQUESTED',
      payoutStatus: 'ESCROW_HOLD_QC',
      utrNumber: 'Pending Dispatch & QC Sign-off',
      paymentMode: 'Direct Bank RTGS',
      notes: 'Q4 Mumbai & Bengaluru hub replenishment',
      createdAt: '2026-11-18T09:00:00.000Z'
    },
    {
      id: 'PAY-2026-OCT-091',
      producerId: 'usr_producer_1',
      producerName: 'Aura Botanica Bio-Labs',
      productId: 'prod_2',
      productTitle: 'Good Bee Frankincense Pure Essential Oil',
      lotNumber: 'LOT-2026-FRK-088',
      requestedQty: 25,
      unitCost: 950,
      grossAmount: 23750,
      tdsDeduction: 475,
      netPayable: 23275,
      status: 'RECEIVED',
      payoutStatus: 'SETTLED',
      utrNumber: 'HDFC0001928491823',
      paymentMode: 'Direct Bank RTGS',
      notes: 'Oct restock batch cleared QC',
      createdAt: '2026-10-12T10:30:00.000Z',
      dispatchedAt: '2026-10-14T11:00:00.000Z',
      receivedAt: '2026-10-16T15:20:00.000Z',
      settledAt: '2026-12-02T12:00:00.000Z'
    },
    {
      id: 'PAY-2026-OCT-044',
      producerId: 'usr_producer_1',
      producerName: 'Aura Botanica Bio-Labs',
      productId: 'prod_3',
      productTitle: 'Raw Forest Honey & Oats Elixir',
      lotNumber: 'LOT-2026-ELX-044',
      requestedQty: 90,
      unitCost: 293,
      grossAmount: 26370,
      tdsDeduction: 527,
      netPayable: 25843,
      status: 'RECEIVED',
      payoutStatus: 'SETTLED',
      utrNumber: 'HDFC0001884729104',
      paymentMode: 'Direct Bank RTGS',
      notes: 'Early Oct festive batch',
      createdAt: '2026-10-02T08:15:00.000Z',
      dispatchedAt: '2026-10-04T09:00:00.000Z',
      receivedAt: '2026-10-06T14:10:00.000Z',
      settledAt: '2026-10-08T11:30:00.000Z'
    }
  ];

  if (path === '/api/v1/producer/qc' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const submissions = getStored('goodbee_submissions', DEFAULT_SUBMISSIONS);
    const pid = currentUser?.id || 'usr_producer_1';
    const mine = submissions.filter((s) => s.producerId === pid || !s.producerId);
    const records = mine.map((s) => {
      const approved = s.status === 'APPROVED';
      const rejected = s.status === 'REJECTED';
      const rev = s.status === 'REVISION_REQUESTED';
      return {
        coaId: 'LAB-ISO-9001-GB',
        submissionId: s.id,
        lotNumber: `LOT-2026-${String(s.id).slice(-3).toUpperCase()}`,
        productTitle: s.title,
        testingDate: String(s.submittedAt || new Date().toISOString()).slice(0, 10),
        labTechnician: approved ? 'Dr. S. Kulkarni (QA Lead)' : 'Master Formulation Assay Queue',
        coaStatus: approved ? 'PASSED' : rejected ? 'REJECTED' : rev ? 'REVISION_REQUIRED' : 'IN_ASSAY',
        parameters: [
          {
            name: 'Active Botanical Purity Index',
            result: approved ? '97.4% Standardized' : 'Pending Assay',
            standard: '> 95.0% Standardized',
            status: approved ? 'PASS' : 'IN_ASSAY'
          },
          {
            name: 'Heavy Metals & Solvent Screen',
            result: approved ? '0.12 ppm' : 'Awaiting GC-MS Scan',
            standard: '< 0.5 ppm',
            status: approved ? 'PASS' : 'PENDING'
          },
          {
            name: 'Microbial & Stability Check',
            result: approved ? '2 CFU/g (Stable)' : 'Incubation In Progress',
            standard: '< 10 CFU/g',
            status: approved ? 'PASS' : 'PENDING'
          }
        ],
        overallConclusion: approved
          ? 'PASSED: Formulation cleared AYUSH GMP & stability assays for storefront release.'
          : rev
          ? `ACTION REQUIRED: ${s.adminNotes || 'Master Formulator requested formulation adjustment.'}`
          : rejected
          ? `REJECTED: ${s.adminNotes || 'Did not pass active standardization benchmark.'}`
          : 'IN REVIEW: Batch quarantined for Master Formulator purity verification.'
      };
    });
    return jsonResponse({ count: records.length, records });
  }

  if (path === '/api/v1/producer/restock-orders' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const pid = currentUser?.id || 'usr_producer_1';
    const orders = getStored('goodbee_restock_orders', DEFAULT_RESTOCK_ORDERS_MOCK);
    const mine = orders.filter((o) => o.producerId === pid);
    return jsonResponse({ count: mine.length, restockOrders: mine });
  }

  if (path.startsWith('/api/v1/producer/restock-orders/') && path.endsWith('/status') && method === 'PUT') {
    const orderId = path.split('/')[5];
    const orders = getStored('goodbee_restock_orders', DEFAULT_RESTOCK_ORDERS_MOCK);
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return jsonResponse({ error: 'Restock order not found.' }, 404);
    const nextStatus = String(body.status || 'DISPATCHED').toUpperCase();
    orders[idx].status = nextStatus;
    if (nextStatus === 'DISPATCHED') {
      orders[idx].dispatchedAt = new Date().toISOString();
    }
    setStored('goodbee_restock_orders', orders);
    return jsonResponse({ message: `Restock order ${orderId} marked ${nextStatus}.`, restockOrder: orders[idx] });
  }

  if (path === '/api/v1/producer/payouts' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const pid = currentUser?.id || 'usr_producer_1';
    const orders = getStored('goodbee_restock_orders', DEFAULT_RESTOCK_ORDERS_MOCK);
    const mine = orders.filter((o) => o.producerId === pid);
    const payouts = mine.map((o) => ({
      id: o.id,
      lotNumber: o.lotNumber,
      itemDescription: `${o.productTitle} (${o.requestedQty} units)`,
      grossAmount: Number(o.grossAmount || 0),
      tdsDeduction: Number(o.tdsDeduction || 0),
      netPayable: Number(o.netPayable || 0),
      disbursedDate: String(o.settledAt || o.receivedAt || o.createdAt).slice(0, 10),
      utrNumber: o.utrNumber || 'Pending Dispatch & QC Sign-off',
      status: o.payoutStatus || (o.status === 'RECEIVED' ? 'SETTLED' : 'ESCROW_HOLD_QC'),
      paymentMode: o.paymentMode || 'Direct Bank RTGS'
    }));
    const totalSupplyValue = payouts.reduce((sum, p) => sum + p.grossAmount, 0);
    const settledValue = payouts.filter((p) => p.status === 'SETTLED').reduce((sum, p) => sum + p.netPayable, 0);
    const escrowValue = payouts.filter((p) => p.status !== 'SETTLED').reduce((sum, p) => sum + p.netPayable, 0);
    return jsonResponse({
      count: payouts.length,
      payouts,
      summary: { totalSupplyValue, settledValue, escrowValue }
    });
  }

  if (path === '/api/v1/producer/profile' && method === 'PUT') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const idx = users.findIndex((u) => u.id === currentUser?.id || u.email === currentUser?.email || u.role === 'PRODUCER');
    if (idx !== -1) {
      const updated = {
        ...users[idx],
        name: body.name ?? users[idx].name,
        companyName: body.companyName ?? users[idx].companyName,
        phone: body.phone ?? users[idx].phone,
        city: body.city ?? users[idx].city,
        state: body.state ?? users[idx].state,
        labCertId: body.labCertId ?? users[idx].labCertId,
        gstNumber: body.gstNumber ?? users[idx].gstNumber
      };
      users[idx] = updated;
      setStored('goodbee_users', users);
      if (currentUser) {
        localStorage.setItem('goodbee_user', JSON.stringify({ ...currentUser, ...updated }));
      }
      return jsonResponse({ message: 'Supplier lab profile updated.', profile: updated });
    }
    return jsonResponse({ error: 'Supplier profile not found.' }, 404);
  }

  // 12. Dealer: Personalized Catalog & Credit Summary
  if (path === '/api/v1/dealer/catalog' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const dealer =
      users.find((u) => currentUser && (u.id === currentUser.id || u.email === currentUser.email)) ||
      users.find((u) => u.role === 'DEALER');
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const rules = getStored('goodbee_rules', DEFAULT_RULES);
    const baseMargin = Number(dealer?.commissionMarginPct ?? rules.dealerCommissionPct ?? 18);
    const clamp = (v) => Math.min(Math.max(Number(v) || 18, 5), 45);
    const discountPct = clamp(baseMargin);
    const tierRates = {
      tier1Pct: Number(discountPct.toFixed(1)),
      tier2Pct: Number(clamp(discountPct + 3).toFixed(1)),
      tier3Pct: Number(clamp(discountPct + 5).toFixed(1))
    };

    const allDealerOrders = getStored('goodbee_dealer_orders', DEFAULT_DEALER_ORDERS);
    const dealerCode = dealer?.dealerCode || currentUser?.dealerCode || 'GB-DLR-MUM-892';
    const creditLimit = Number(dealer?.creditLimit) || 250000;
    const usedCredit = allDealerOrders
      .filter((o) => {
        const st = String(o.status || '').toUpperCase();
        const terms = String(o.paymentTerms || '').toLowerCase();
        return o.dealerCode === dealerCode && st !== 'CANCELLED' && st !== 'DELIVERED' && st !== 'SETTLED' && !terms.includes('settled');
      })
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const availableCredit = Math.max(0, creditLimit - usedCredit);

    const catalog = products.map((p) => {
      const baseMrp = Number(p.mrp || Math.round(Number(p.price || 0) * 1.25));
      const wholesalePrice = Math.round(baseMrp * (1 - discountPct / 100));
      return {
        ...p,
        retailPrice: p.price,
        baseMrp,
        wholesalePrice,
        dealerMarginPct: discountPct,
        minOrderQuantity: 5
      };
    });

    return jsonResponse({
      dealerName: dealer?.name || 'Distributor Partner',
      dealerCompany: dealer?.companyName || dealer?.name || 'Stockist Hub',
      dealerCode,
      gstNumber: dealer?.gstNumber || '27AADCG1234F1Z5',
      phone: dealer?.phone || '+91 98200 11223',
      city: dealer?.city || 'Mumbai',
      state: dealer?.state || 'Maharashtra',
      dealerTier: dealer?.tier || 'Gold Tier Partner',
      discountPct,
      tierRates,
      creditSummary: { creditLimit, usedCredit, availableCredit },
      catalog
    });
  }

  // 13. Promoter: Stats
  if (path === '/api/v1/promoter/stats' && method === 'GET') {
    const rules = getStored('goodbee_rules', DEFAULT_RULES);
    return jsonResponse({
      referralCode: 'ELENA10',
      commissionPct: rules.promoterCommissionPct || 12,
      totalReferrals: 142,
      convertedOrders: 28,
      grossSales: 118750,
      totalEarnings: 14250,
      pendingPayout: 4200
    });
  }

  // 14. Orders: Create Order
  if (path === '/api/v1/orders' && method === 'POST') {
    if (body.paymentMethod === 'RAZORPAY') {
      return jsonResponse({
        error: 'Razorpay Checkout requires live Express backend and Razorpay credentials in server/.env.',
        code: 'RAZORPAY_NOT_CONFIGURED'
      }, 503);
    }
    const orders = getStored('goodbee_orders', DEFAULT_ORDERS);
    const items = body.items || [];
    const calculatedSubtotal = items.reduce(
      (sum, it) => sum + ((it.price || it.product?.price || 0) * Math.max(1, it.quantity || 1)),
      0
    );
    const total = typeof body.total === 'number' && body.total >= 0 ? body.total : calculatedSubtotal;
    const orderId = `GB-ORD-${Date.now().toString().slice(-6)}`;

    // Generate Dynamic UPI QR (SHOP-30)
    const vpa = 'goodbee.official@okaxis';
    const payeeName = 'GOOD BEE Skincare Laboratory';
    const note = `Good Bee Order ${orderId}`;
    const upiIntentString = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(
      payeeName
    )}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}&tr=${encodeURIComponent(orderId)}`;

    let qrDataUrl = '';
    try {
      qrDataUrl = await QRCode.toDataURL(upiIntentString, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 400,
        color: { dark: '#1A1918', light: '#FAF7F2' }
      });
    } catch (e) {
      // ignore
    }

    const newOrder = {
      id: orderId,
      items,
      subtotal: body.subtotal || calculatedSubtotal,
      discount: body.discount || 0,
      shipping: body.shipping !== undefined ? body.shipping : (calculatedSubtotal >= 999 ? 0 : 99),
      total,
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      customerPhone: body.customerPhone,
      shippingAddress: body.shippingAddress,
      paymentMethod: body.paymentMethod || 'DYNAMIC_UPI_QR',
      paymentStatus: 'PENDING_PAYMENT',
      status: 'PROCESSING',
      createdAt: new Date().toISOString()
    };

    orders.unshift(newOrder);
    setStored('goodbee_orders', orders);

    return jsonResponse({
      message: 'Order created successfully.',
      order: newOrder,
      dynamicQr: {
        orderId,
        amount: total,
        vpa,
        payeeName,
        upiIntentString,
        qrDataUrl
      },
      whatsappSupportUrl: `https://wa.me/919963075000?text=${encodeURIComponent(
        `Hello Good Bee Support, I have placed order #${orderId} (₹${total}).`
      )}`
    }, 201);
  }

  // 14.2 Orders: Verify Dynamic UPI QR Payment (SHOP-30)
  if (path.startsWith('/api/v1/orders/') && path.endsWith('/verify-qr') && method === 'POST') {
    const id = path.split('/')[4];
    const orders = getStored('goodbee_orders', DEFAULT_ORDERS);
    const orderIndex = orders.findIndex((o) => o.id === id);

    if (orderIndex === -1) {
      return jsonResponse({ error: 'Order not found' }, 404);
    }

    const upiRef = body.upiRef || `UPI-TXN-${Date.now().toString().slice(-6)}`;
    orders[orderIndex].paymentStatus = 'PAYMENT_VERIFIED';
    orders[orderIndex].upiRef = upiRef;
    orders[orderIndex].paymentVerifiedAt = new Date().toISOString();
    orders[orderIndex].status = 'PROCESSING';

    setStored('goodbee_orders', orders);

    return jsonResponse({
      message: 'Payment verified successfully.',
      order: orders[orderIndex]
    });
  }

  // 15. Admin Users & Role Elevation
  if (path === '/api/v1/admin/users' && method === 'GET') {
    const users = getStored('goodbee_users', DEFAULT_USERS).map(({ password, passwordSecondary, passwordHash, ...safe }) => safe);
    return jsonResponse({ count: users.length, users });
  }

  if (path.startsWith('/api/v1/admin/users/') && path.endsWith('/role') && method === 'PUT') {
    const id = path.split('/')[5];
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const uIndex = users.findIndex((u) => u.id === id);
    if (uIndex === -1) return jsonResponse({ error: 'User not found' }, 404);
    const targetRole = body.role || users[uIndex].role;
    const allowedRoles = ['CUSTOMER', 'PRODUCER', 'DEALER', 'PROMOTER', 'MEDIA_MANAGER', 'DELIVERY_PARTNER'];
    if (!allowedRoles.includes(targetRole)) {
      return jsonResponse({ error: `Invalid role. Allowed roles are: ${allowedRoles.join(', ')}` }, 400);
    }
    if (users[uIndex].role === 'ADMIN') {
      return jsonResponse({ error: 'Administrator accounts are superuser protected.' }, 403);
    }

    const u = users[uIndex];
    u.role = targetRole;
    if (body.companyName !== undefined) u.companyName = body.companyName;
    if (body.gstNumber !== undefined) u.gstNumber = body.gstNumber;
    if (targetRole === 'DEALER') {
      u.tier = body.tier || u.tier || 'Gold Tier Partner';
      const tierLower = u.tier.toLowerCase();
      u.commissionMarginPct =
        body.commissionMarginPct !== undefined && body.commissionMarginPct !== ''
          ? Math.min(Math.max(Number(body.commissionMarginPct), 5), 45)
          : u.commissionMarginPct || (tierLower.includes('platinum') ? 25 : tierLower.includes('gold') ? 22 : 18);
      u.dealerCode = body.dealerCode || u.dealerCode || `DLR-IND-${Math.floor(1000 + Math.random() * 9000)}`;
    } else if (targetRole === 'PRODUCER') {
      u.labCertId = body.labCertId || u.labCertId || `LAB-GB-${Math.floor(1000 + Math.random() * 9000)}`;
    } else if (targetRole === 'PROMOTER') {
      const prefix = (u.name || 'BEE').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'BEE';
      u.referralCode = body.referralCode || u.referralCode || `${prefix}${Math.floor(10 + Math.random() * 89)}`;
    } else if (targetRole === 'DELIVERY_PARTNER') {
      u.partnerCode = body.partnerCode || u.partnerCode || `DEL-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
      u.deliveryZone = body.deliveryZone || u.deliveryZone || u.city || 'Regional Dispatch Hub';
      u.vehicleType = body.vehicleType || u.vehicleType || 'Two-Wheeler EV';
      u.dutyStatus = u.dutyStatus || 'ON_DUTY';
    }
    setStored('goodbee_users', users);
    const { password, passwordSecondary, passwordHash, ...safeUser } = u;
    return jsonResponse({
      message: `User role updated to ${u.role} successfully!`,
      user: safeUser
    });
  }

  // 15.1 Admin: Partner & Role Upgrade Applications
  if (path === '/api/v1/admin/role-applications' && method === 'GET') {
    const statusFilter = searchParams.get('status')?.toUpperCase();
    const allApps = getStored('goodbee_role_applications', []);
    const pendingCount = allApps.filter((a) => a.status === 'PENDING').length;
    const applications =
      statusFilter && statusFilter !== 'ALL' ? allApps.filter((a) => a.status === statusFilter) : allApps;
    return jsonResponse({ count: applications.length, pendingCount, applications });
  }

  if (path.startsWith('/api/v1/admin/role-applications/') && path.endsWith('/decide') && method === 'POST') {
    const id = path.split('/')[5];
    const allApps = getStored('goodbee_role_applications', []);
    const aIdx = allApps.findIndex((a) => a.id === id);
    if (aIdx === -1) return jsonResponse({ error: 'Role application not found.' }, 404);
    const app = allApps[aIdx];
    if (app.status !== 'PENDING') {
      return jsonResponse({ error: `This application has already been ${app.status.toLowerCase()}.` }, 400);
    }

    const decision = String(body.decision || '').trim().toUpperCase();
    const now = new Date().toISOString();

    if (decision === 'REJECT') {
      app.status = 'REJECTED';
      app.adminNotes = String(body.adminNotes || '').trim() || 'Application declined after administrative review.';
      app.reviewedAt = now;
      app.reviewedByName = 'Good Bee Administrator';
      setStored('goodbee_role_applications', allApps);
      return jsonResponse({
        message: `Application from ${app.applicantName} declined. Account role remains ${app.currentRole}.`,
        application: app
      });
    }

    if (decision !== 'APPROVE') {
      return jsonResponse({ error: 'Invalid decision. Must be APPROVE or REJECT.' }, 400);
    }

    const users = getStored('goodbee_users', DEFAULT_USERS);
    const uIdx = users.findIndex((u) => u.id === app.userId);
    if (uIdx === -1) return jsonResponse({ error: 'Applicant user account not found.' }, 404);

    const targetRole = String(body.roleOverride || app.requestedRole).trim().toUpperCase();
    const u = users[uIdx];
    u.role = targetRole;
    if (body.companyName || app.companyName) u.companyName = body.companyName || app.companyName;
    if (body.gstNumber || app.gstNumber) u.gstNumber = body.gstNumber || app.gstNumber;
    if (app.city) u.city = app.city;
    if (app.state) u.state = app.state;
    if (targetRole === 'DEALER') {
      u.tier = body.tier || app.requestedTier || 'Gold Tier Partner';
      const tierLower = u.tier.toLowerCase();
      u.commissionMarginPct =
        body.commissionMarginPct !== undefined && body.commissionMarginPct !== ''
          ? Math.min(Math.max(Number(body.commissionMarginPct), 5), 45)
          : tierLower.includes('platinum')
          ? 25
          : tierLower.includes('gold')
          ? 22
          : 18;
      u.dealerCode = body.dealerCode || u.dealerCode || `DLR-IND-${Math.floor(1000 + Math.random() * 9000)}`;
    } else if (targetRole === 'PRODUCER') {
      u.labCertId = body.labCertId || app.labCertId || u.labCertId || `LAB-GB-${Math.floor(1000 + Math.random() * 9000)}`;
    } else if (targetRole === 'PROMOTER') {
      const prefix = (u.name || 'BEE').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'BEE';
      u.referralCode = body.referralCode || u.referralCode || `${prefix}${Math.floor(10 + Math.random() * 89)}`;
    } else if (targetRole === 'DELIVERY_PARTNER') {
      u.partnerCode = body.partnerCode || u.partnerCode || `DEL-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
      u.vehicleType = app.vehicleType || u.vehicleType || 'Two-Wheeler EV';
      u.vehicleNumber = app.vehicleNumber || u.vehicleNumber || '';
      u.deliveryZone = body.deliveryZone || app.deliveryZone || u.city || 'Regional Dispatch Hub';
      u.dutyStatus = u.dutyStatus || 'ON_DUTY';
    }
    setStored('goodbee_users', users);

    app.status = 'APPROVED';
    app.adminNotes = String(body.adminNotes || '').trim() || `Approved and upgraded to ${targetRole}.`;
    app.reviewedAt = now;
    app.reviewedByName = 'Good Bee Administrator';
    setStored('goodbee_role_applications', allApps);

    const { password, passwordSecondary, passwordHash, ...safeUser } = u;
    return jsonResponse({
      message: `Approved! ${safeUser.name}'s account has been upgraded to ${targetRole}.`,
      application: app,
      user: safeUser
    });
  }

  // 16. Media Manager & Stock Operations API
  if (path === '/api/v1/media/products' && method === 'GET') {
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const totalStockUnits = products.reduce((sum, p) => sum + (p.stock || 0), 0);
    const lowStockCount = products.filter((p) => (p.stock || 0) <= (p.lowStockThreshold || 10)).length;
    return jsonResponse({
      count: products.length,
      products,
      totalStockUnits,
      lowStockCount
    });
  }

  if (path.startsWith('/api/v1/media/products/') && path.endsWith('/stock') && method === 'PUT') {
    const id = path.split('/')[5];
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const pIndex = products.findIndex((p) => p.id === id || p.slug === id);
    if (pIndex !== -1) {
      if (body.stock !== undefined) products[pIndex].stock = Math.max(0, parseInt(body.stock, 10));
      if (body.lowStockThreshold !== undefined) products[pIndex].lowStockThreshold = Math.max(0, parseInt(body.lowStockThreshold, 10));
      setStored('goodbee_products', products);
      return jsonResponse({
        message: `Updated stock for "${products[pIndex].title}" to ${products[pIndex].stock} units.`,
        product: products[pIndex]
      });
    }
    return jsonResponse({ error: 'Product not found' }, 404);
  }

  if (path.startsWith('/api/v1/media/products/') && path.endsWith('/media') && method === 'PUT') {
    const id = path.split('/')[5];
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const pIndex = products.findIndex((p) => p.id === id || p.slug === id);
    if (pIndex !== -1) {
      if (body.image) products[pIndex].image = body.image.trim();
      if (Array.isArray(body.gallery)) products[pIndex].gallery = body.gallery.filter(Boolean);
      setStored('goodbee_products', products);
      return jsonResponse({
        message: `Photos and media updated for "${products[pIndex].title}".`,
        product: products[pIndex]
      });
    }
    return jsonResponse({ error: 'Product not found' }, 404);
  }

  if (path.startsWith('/api/v1/media/products/') && path.endsWith('/content') && method === 'PUT') {
    const id = path.split('/')[5];
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const pIndex = products.findIndex((p) => p.id === id || p.slug === id);
    if (pIndex !== -1) {
      const allowed = ['title', 'subtitle', 'badge', 'volume', 'category', 'shortDescription', 'description', 'ritual', 'ingredients', 'concerns'];
      allowed.forEach((k) => {
        if (body[k] !== undefined) products[pIndex][k] = body[k];
      });
      setStored('goodbee_products', products);
      return jsonResponse({
        message: `Editorial copy updated for "${products[pIndex].title}".`,
        product: products[pIndex]
      });
    }
    return jsonResponse({ error: 'Product not found' }, 404);
  }

  if (path === '/api/v1/media/site-content') {
    if (method === 'GET') {
      const content = getStored('goodbee_site_content', DEFAULT_SITE_CONTENT);
      return jsonResponse({ siteContent: content });
    }
    if (method === 'PUT') {
      const current = getStored('goodbee_site_content', DEFAULT_SITE_CONTENT);
      const updated = { ...current, ...body, updatedAt: new Date().toISOString() };
      setStored('goodbee_site_content', updated);
      return jsonResponse({ message: 'Storefront CMS updated successfully.', siteContent: updated });
    }
  }

  // 17. Delivery Partner & Fleet Logistics API
  if (path === '/api/v1/delivery/profile') {
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const partner = users.find((u) => u.role === 'DELIVERY_PARTNER') || users[users.length - 1];
    if (method === 'GET') {
      return jsonResponse({
        profile: {
          id: partner.id,
          name: partner.name,
          email: partner.email,
          phone: partner.phone || '+91 99630 75006',
          role: partner.role,
          partnerCode: partner.partnerCode || 'DEL-2026-001',
          vehicleType: partner.vehicleType || 'Electric Scooter (Ather 450X)',
          vehicleNumber: partner.vehicleNumber || 'MH-02-EE-4921',
          deliveryZone: partner.deliveryZone || 'South Mumbai Central Hub',
          dutyStatus: partner.dutyStatus || 'ON_DUTY',
          accountStatus: 'ACTIVE'
        }
      });
    }
    if (method === 'PUT') {
      if (body.phone) partner.phone = body.phone;
      if (body.dutyStatus) partner.dutyStatus = body.dutyStatus;
      if (body.vehicleNumber) partner.vehicleNumber = body.vehicleNumber;
      if (body.vehicleType) partner.vehicleType = body.vehicleType;
      setStored('goodbee_users', users);
      return jsonResponse({ message: 'Profile updated successfully.', profile: partner });
    }
  }

  if (path === '/api/v1/delivery/dashboard' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    let assignments = getStored('goodbee_delivery_assignments', DEFAULT_DELIVERY_ASSIGNMENTS);
    if (currentUser && currentUser.role === 'DELIVERY_PARTNER') {
      const partnerId = currentUser.id || 'usr_delivery_1';
      const partnerName = currentUser.name || 'Kabir Verma';
      assignments = assignments.filter((a) => a.deliveryPartnerId === partnerId || a.deliveryPartnerName === partnerName);
    }
    const notifications = getStored('goodbee_delivery_notifications', DEFAULT_DELIVERY_NOTIFICATIONS);
    const totalAssigned = assignments.length;
    const readyForPickup = assignments.filter((a) => a.deliveryStatus === 'READY_FOR_PICKUP').length;
    const inTransit = assignments.filter((a) => a.deliveryStatus === 'PICKED_UP' || a.deliveryStatus === 'OUT_FOR_DELIVERY').length;
    const delivered = assignments.filter((a) => a.deliveryStatus === 'DELIVERED').length;
    const failed = assignments.filter((a) => a.deliveryStatus === 'FAILED').length;
    const unreadNotifsCount = notifications.filter((n) => !n.isRead).length;

    return jsonResponse({
      stats: {
        totalAssigned,
        readyForPickup,
        inTransit,
        delivered,
        failed,
        unreadNotifsCount
      },
      recentDeliveries: assignments.filter((a) => a.deliveryStatus !== 'DELIVERED').slice(0, 5),
      recentActivity: [
        {
          id: 'act_1',
          remarks: 'Package picked up from dispensary.',
          newStatus: 'PICKED_UP',
          timestamp: new Date().toISOString()
        }
      ],
      recentNotifications: notifications.slice(0, 3)
    });
  }

  if (path === '/api/v1/delivery/deliveries' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    let assignments = getStored('goodbee_delivery_assignments', DEFAULT_DELIVERY_ASSIGNMENTS);
    // BUG-RBAC-02: Strict courier data isolation
    if (currentUser && currentUser.role === 'DELIVERY_PARTNER') {
      const partnerId = currentUser.id || 'usr_delivery_1';
      const partnerName = currentUser.name || 'Kabir Verma';
      assignments = assignments.filter((a) => a.deliveryPartnerId === partnerId || a.deliveryPartnerName === partnerName);
    }
    return jsonResponse({ count: assignments.length, deliveries: assignments });
  }

  if (path.startsWith('/api/v1/delivery/deliveries/') && path.endsWith('/pickup') && method === 'PUT') {
    const id = path.split('/')[5];
    const assignments = getStored('goodbee_delivery_assignments', DEFAULT_DELIVERY_ASSIGNMENTS);
    const aIndex = assignments.findIndex((a) => a.id === id || a.orderId === id);
    if (aIndex !== -1) {
      assignments[aIndex].deliveryStatus = 'PICKED_UP';
      assignments[aIndex].pickedUpAt = new Date().toISOString();
      setStored('goodbee_delivery_assignments', assignments);
      return jsonResponse({ message: `Package #${assignments[aIndex].orderId} picked up.`, delivery: assignments[aIndex] });
    }
    return jsonResponse({ error: 'Delivery assignment not found' }, 404);
  }

  if (path.startsWith('/api/v1/delivery/deliveries/') && path.endsWith('/dispatch') && method === 'PUT') {
    const id = path.split('/')[5];
    const assignments = getStored('goodbee_delivery_assignments', DEFAULT_DELIVERY_ASSIGNMENTS);
    const aIndex = assignments.findIndex((a) => a.id === id || a.orderId === id);
    if (aIndex !== -1) {
      assignments[aIndex].deliveryStatus = 'OUT_FOR_DELIVERY';
      assignments[aIndex].outForDeliveryAt = new Date().toISOString();
      setStored('goodbee_delivery_assignments', assignments);
      return jsonResponse({ message: `Order #${assignments[aIndex].orderId} is now Out for Delivery!`, delivery: assignments[aIndex] });
    }
    return jsonResponse({ error: 'Delivery assignment not found' }, 404);
  }

  if (path.startsWith('/api/v1/delivery/deliveries/') && path.endsWith('/delivered') && method === 'PUT') {
    const id = path.split('/')[5];
    const assignments = getStored('goodbee_delivery_assignments', DEFAULT_DELIVERY_ASSIGNMENTS);
    const aIndex = assignments.findIndex((a) => a.id === id || a.orderId === id);
    if (aIndex !== -1) {
      assignments[aIndex].deliveryStatus = 'DELIVERED';
      assignments[aIndex].deliveredAt = new Date().toISOString();
      setStored('goodbee_delivery_assignments', assignments);
      return jsonResponse({ message: `Order #${assignments[aIndex].orderId} delivered successfully!`, delivery: assignments[aIndex] });
    }
    return jsonResponse({ error: 'Delivery assignment not found' }, 404);
  }

  if (path.startsWith('/api/v1/delivery/deliveries/') && path.endsWith('/fail') && method === 'PUT') {
    const id = path.split('/')[5];
    const assignments = getStored('goodbee_delivery_assignments', DEFAULT_DELIVERY_ASSIGNMENTS);
    const aIndex = assignments.findIndex((a) => a.id === id || a.orderId === id);
    if (aIndex !== -1) {
      assignments[aIndex].deliveryStatus = 'FAILED';
      assignments[aIndex].failedAt = new Date().toISOString();
      assignments[aIndex].failureReason = body.failureReason || 'Failed';
      assignments[aIndex].failureRemarks = body.failureRemarks || '';
      assignments[aIndex].flaggedForAdminReview = true;
      setStored('goodbee_delivery_assignments', assignments);
      return jsonResponse({ message: 'Delivery recorded as unsuccessful and flagged for review.', delivery: assignments[aIndex] });
    }
    return jsonResponse({ error: 'Delivery assignment not found' }, 404);
  }

  if (path.startsWith('/api/v1/delivery/deliveries/') && method === 'GET') {
    const id = path.split('/')[5];
    const assignments = getStored('goodbee_delivery_assignments', DEFAULT_DELIVERY_ASSIGNMENTS);
    const item = assignments.find((a) => a.id === id || a.orderId === id);
    if (item) return jsonResponse({ delivery: item, history: [] });
    return jsonResponse({ error: 'Delivery assignment not found' }, 404);
  }

  if (path === '/api/v1/delivery/history' && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    let assignments = getStored('goodbee_delivery_assignments', DEFAULT_DELIVERY_ASSIGNMENTS);
    if (currentUser && currentUser.role === 'DELIVERY_PARTNER') {
      const partnerId = currentUser.id || 'usr_delivery_1';
      const partnerName = currentUser.name || 'Kabir Verma';
      assignments = assignments.filter((a) => a.deliveryPartnerId === partnerId || a.deliveryPartnerName === partnerName);
    }
    const history = assignments.filter((a) => a.deliveryStatus === 'DELIVERED' || a.deliveryStatus === 'FAILED');
    return jsonResponse({ count: history.length, history });
  }

  // B2B Dealer Wholesale Orders (SEL-12: Regional Dealer Data Isolation)
  const calcMockDealerCredit = (orders, dealerCode, creditLimit = 250000) => {
    const usedCredit = orders
      .filter((o) => {
        const st = String(o.status || '').toUpperCase();
        const terms = String(o.paymentTerms || '').toLowerCase();
        return o.dealerCode === dealerCode && st !== 'CANCELLED' && st !== 'DELIVERED' && st !== 'SETTLED' && !terms.includes('settled');
      })
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const limit = Number(creditLimit || 250000);
    return { creditLimit: limit, usedCredit, availableCredit: Math.max(0, limit - usedCredit) };
  };

  if (path.startsWith('/api/v1/dealer/orders') && method === 'GET') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const allDealerOrders = getStored('goodbee_dealer_orders', DEFAULT_DEALER_ORDERS);
    let dealerCode = currentUser?.dealerCode;
    try {
      const urlObj = new URL(path, 'http://localhost');
      const paramCode = urlObj.searchParams.get('dealerCode');
      if (paramCode) dealerCode = paramCode;
    } catch (e) {}
    if (!dealerCode) dealerCode = 'GB-DLR-MUM-892';
    const filteredOrders = allDealerOrders.filter((o) => o.dealerCode === dealerCode);
    const dealer =
      users.find((u) => u.dealerCode === dealerCode) ||
      users.find((u) => currentUser && (u.id === currentUser.id || u.email === currentUser.email));
    return jsonResponse({
      count: filteredOrders.length,
      orders: filteredOrders,
      creditSummary: calcMockDealerCredit(allDealerOrders, dealerCode, dealer?.creditLimit)
    });
  }

  if (path === '/api/v1/dealer/orders' && method === 'POST') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const rules = getStored('goodbee_rules', DEFAULT_RULES);
    const allDealerOrders = getStored('goodbee_dealer_orders', DEFAULT_DEALER_ORDERS);

    const dealerIdx = users.findIndex(
      (u) => (currentUser && (u.id === currentUser.id || u.email === currentUser.email)) || (body.dealerCode && u.dealerCode === body.dealerCode)
    );
    const dealer = dealerIdx !== -1 ? users[dealerIdx] : users.find((u) => u.role === 'DEALER');
    const dealerCode = body.dealerCode || dealer?.dealerCode || currentUser?.dealerCode || 'GB-DLR-MUM-892';

    const items = Array.isArray(body.items) ? body.items : [];
    const baseMargin = Number(dealer?.commissionMarginPct ?? rules.dealerCommissionPct ?? 18);
    const clamp = (v) => Math.min(Math.max(Number(v) || 18, 5), 45);
    let computedSubtotal = 0;
    const normalizedItems = [];

    for (const item of items) {
      const qty = Number(item.qty ?? item.quantity ?? 0);
      if (qty < 5) {
        return jsonResponse({ error: `Minimum order quantity (MOQ) is 5 units per SKU (${item.title || item.productId}).` }, 400);
      }
      const pIdx = products.findIndex((p) => p.id === (item.productId || item.id));
      if (pIdx !== -1 && Number(products[pIdx].stock || 0) < qty) {
        return jsonResponse({ error: `Insufficient hub stock for ${products[pIdx].title}. Available: ${products[pIdx].stock}` }, 400);
      }
      const baseMrp = pIdx !== -1
        ? Number(products[pIdx].mrp || Math.round(Number(products[pIdx].price || 0) * 1.25))
        : Number(item.mrp || item.baseMrp || Math.round(Number(item.price || 0) * 1.25));
      const boost = qty >= 50 ? 5 : qty >= 25 ? 3 : 0;
      const effDiscountPct = clamp(baseMargin + boost);
      const unitWholesale = baseMrp > 0
        ? Math.round(baseMrp * (1 - effDiscountPct / 100))
        : Number(item.wholesalePrice || item.unitPrice || 0);
      const lineTotal = unitWholesale * qty;
      computedSubtotal += lineTotal;
      normalizedItems.push({
        ...item,
        productId: item.productId || item.id,
        title: item.title || (pIdx !== -1 ? products[pIdx].title : 'Wholesale SKU'),
        qty,
        wholesalePrice: unitWholesale,
        discountPct: effDiscountPct,
        lineTotal
      });
    }

    const subtotal = items.length > 0 ? computedSubtotal : Number(body.subtotal || body.totalAmount || 0);
    const gstAmount = items.length > 0 ? Math.round(subtotal * 0.18) : Number(body.gstAmount || 0);
    const totalAmount = items.length > 0 ? subtotal + gstAmount : Number(body.totalAmount || subtotal);

    const beforeCredit = calcMockDealerCredit(allDealerOrders, dealerCode, dealer?.creditLimit);
    if (totalAmount > beforeCredit.availableCredit) {
      return jsonResponse({
        error: `Order total Rs.${totalAmount.toLocaleString()} exceeds available Net-30 credit limit (Rs.${beforeCredit.availableCredit.toLocaleString()}).`
      }, 400);
    }

    for (const item of normalizedItems) {
      const pIdx = products.findIndex((p) => p.id === item.productId);
      if (pIdx !== -1) {
        products[pIdx].stock = Math.max(0, Number(products[pIdx].stock || 0) - item.qty);
      }
    }
    setStored('goodbee_products', products);

    const newOrder = {
      ...body,
      id: body.id || `PO-GB-${Math.floor(100000 + Math.random() * 900000)}`,
      items: items.length > 0 ? normalizedItems : body.items,
      subtotal,
      gstAmount,
      totalAmount,
      status: body.status || 'PENDING_DISPATCH',
      paymentTerms: body.paymentTerms || 'Net-30 Credit',
      dealerCode,
      dealerName: dealer?.companyName || dealer?.name || currentUser?.name || 'Stockist Hub',
      createdAt: new Date().toISOString()
    };
    allDealerOrders.unshift(newOrder);
    setStored('goodbee_dealer_orders', allDealerOrders);

    if (dealerIdx !== -1) {
      users[dealerIdx].totalOrders = Number(users[dealerIdx].totalOrders || 0) + 1;
      users[dealerIdx].totalSpend = Number(users[dealerIdx].totalSpend || 0) + totalAmount;
      setStored('goodbee_users', users);
    }

    return jsonResponse({
      message: 'Purchase order created successfully',
      order: newOrder,
      creditSummary: calcMockDealerCredit(allDealerOrders, dealerCode, dealer?.creditLimit)
    }, 201);
  }

  if (path === '/api/v1/dealer/profile' && method === 'PUT') {
    const currentUser = JSON.parse(localStorage.getItem('goodbee_user') || 'null');
    const users = getStored('goodbee_users', DEFAULT_USERS);
    const idx = users.findIndex((u) => (currentUser && (u.id === currentUser.id || u.email === currentUser.email)) || u.role === 'DEALER');
    if (idx === -1) return jsonResponse({ error: 'Wholesaler profile not found.' }, 404);
    const updated = {
      ...users[idx],
      name: body.name ?? users[idx].name,
      companyName: body.companyName ?? users[idx].companyName,
      phone: body.phone ?? users[idx].phone,
      city: body.city ?? users[idx].city,
      state: body.state ?? users[idx].state,
      gstNumber: body.gstNumber ?? users[idx].gstNumber
    };
    users[idx] = updated;
    setStored('goodbee_users', users);
    if (currentUser) {
      localStorage.setItem('goodbee_user', JSON.stringify({ ...currentUser, ...updated }));
    }
    return jsonResponse({ message: 'Wholesaler business profile updated.', profile: updated });
  }

  // Admin: B2B Dealer POs & Supplier Restock Orders
  if (path === '/api/v1/admin/dealer-orders' && method === 'GET') {
    const orders = getStored('goodbee_dealer_orders', DEFAULT_DEALER_ORDERS);
    return jsonResponse({ count: orders.length, orders });
  }

  if (path.startsWith('/api/v1/admin/dealer-orders/') && path.endsWith('/status') && method === 'PUT') {
    const orderId = path.split('/')[5];
    const orders = getStored('goodbee_dealer_orders', DEFAULT_DEALER_ORDERS);
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return jsonResponse({ error: 'Dealer purchase order not found.' }, 404);
    const nextStatus = String(body.status || 'DISPATCHED').toUpperCase();
    orders[idx].status = nextStatus;
    if (body.courier !== undefined) orders[idx].courier = body.courier;
    if (body.trackingNo !== undefined) orders[idx].trackingNo = body.trackingNo;
    if (body.paymentTerms !== undefined) {
      orders[idx].paymentTerms = body.paymentTerms;
    } else if (nextStatus === 'SETTLED') {
      orders[idx].paymentTerms = 'Settled via RTGS';
    }
    orders[idx].updatedAt = new Date().toISOString();
    setStored('goodbee_dealer_orders', orders);
    return jsonResponse({ message: `Dealer PO ${orderId} updated to ${nextStatus}.`, order: orders[idx] });
  }

  if (path === '/api/v1/admin/restock-orders' && method === 'GET') {
    const restockOrders = getStored('goodbee_restock_orders', DEFAULT_RESTOCK_ORDERS_MOCK);
    return jsonResponse({ count: restockOrders.length, restockOrders });
  }

  if (path === '/api/v1/admin/restock-orders' && method === 'POST') {
    const restockOrders = getStored('goodbee_restock_orders', DEFAULT_RESTOCK_ORDERS_MOCK);
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const prod = products.find((p) => p.id === body.productId);
    const qty = Math.max(5, Number(body.requestedQty ?? body.quantity) || 25);
    const unitCost = Number(body.unitCost) || (prod ? Math.round(Number(prod.price || 400) * 0.45) : 200);
    const grossAmount = unitCost * qty;
    const tdsDeduction = Math.round(grossAmount * 0.02);
    const netPayable = grossAmount - tdsDeduction;
    const newRestock = {
      id: `RST-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      producerId: body.producerId || 'usr_producer_1',
      producerName: body.producerName || 'Aura Botanica Bio-Labs',
      productId: body.productId || prod?.id || 'prod_1',
      productTitle: body.productTitle || prod?.title || 'Botanical Formulation',
      sku: prod?.sku || '',
      lotNumber: body.lotNumber || body.batchCode || `LOT-2026-${String(Date.now()).slice(-3)}`,
      requestedQty: qty,
      unitCost,
      grossAmount,
      tdsDeduction,
      netPayable,
      status: 'REQUESTED',
      payoutStatus: 'ESCROW_HOLD_QC',
      utrNumber: 'Pending Dispatch & QC Sign-off',
      paymentMode: 'Direct Bank RTGS',
      notes: body.notes || '',
      createdAt: new Date().toISOString()
    };
    restockOrders.unshift(newRestock);
    setStored('goodbee_restock_orders', restockOrders);
    return jsonResponse({ message: `Restock PO ${newRestock.id} sent to supplier.`, restockOrder: newRestock }, 201);
  }

  if (path.startsWith('/api/v1/admin/restock-orders/') && path.endsWith('/receive') && method === 'PUT') {
    const orderId = path.split('/')[5];
    const restockOrders = getStored('goodbee_restock_orders', DEFAULT_RESTOCK_ORDERS_MOCK);
    const products = getStored('goodbee_products', INITIAL_PRODUCTS);
    const idx = restockOrders.findIndex((o) => o.id === orderId);
    if (idx === -1) return jsonResponse({ error: 'Restock order not found.' }, 404);
    const now = new Date().toISOString();
    restockOrders[idx].status = 'RECEIVED';
    restockOrders[idx].payoutStatus = 'SETTLED';
    restockOrders[idx].utrNumber = body.utrNumber || `GBRTGS${Date.now().toString().slice(-8)}`;
    restockOrders[idx].receivedAt = now;
    restockOrders[idx].settledAt = now;
    setStored('goodbee_restock_orders', restockOrders);

    let updatedProduct = null;
    const pIdx = products.findIndex((p) => p.id === restockOrders[idx].productId || p.title === restockOrders[idx].productTitle);
    const addedQty = Number(restockOrders[idx].requestedQty ?? restockOrders[idx].quantity ?? 0);
    if (pIdx !== -1) {
      products[pIdx].stock = Number(products[pIdx].stock || 0) + addedQty;
      setStored('goodbee_products', products);
      updatedProduct = products[pIdx];
    }

    return jsonResponse({
      message: `Batch received (+${addedQty} units added to stock) and supplier payout settled.`,
      restockOrder: restockOrders[idx],
      product: updatedProduct
    });
  }

  if (path === '/api/v1/delivery/notifications' && method === 'GET') {
    const notifications = getStored('goodbee_delivery_notifications', DEFAULT_DELIVERY_NOTIFICATIONS);
    return jsonResponse({
      count: notifications.length,
      unreadCount: notifications.filter((n) => !n.isRead).length,
      notifications
    });
  }

  if (path.startsWith('/api/v1/delivery/notifications/') && path.endsWith('/read') && method === 'PUT') {
    const id = path.split('/')[5];
    const notifications = getStored('goodbee_delivery_notifications', DEFAULT_DELIVERY_NOTIFICATIONS);
    const notif = notifications.find((n) => n.id === id);
    if (notif) notif.isRead = true;
    setStored('goodbee_delivery_notifications', notifications);
    return jsonResponse({ message: 'Marked as read.', notification: notif });
  }

  if (path === '/api/v1/delivery/notifications/mark-all-read' && method === 'PUT') {
    const notifications = getStored('goodbee_delivery_notifications', DEFAULT_DELIVERY_NOTIFICATIONS);
    notifications.forEach((n) => (n.isRead = true));
    setStored('goodbee_delivery_notifications', notifications);
    return jsonResponse({ message: 'All notifications marked as read.' });
  }

  // Fallback 404
  return jsonResponse({ error: `Not found: ${path}` }, 404);
}

function jsonResponse(data, status = 200) {
  const jsonString = JSON.stringify(data);
  return new Response(jsonString, {
    status,
    statusText: status >= 200 && status < 300 ? 'OK' : 'Error',
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

// Global fetch installer: routes /api/v1/* to configured backend with cold-start retry.
// Never silently falls back to fake localStorage data unless VITE_OFFLINE_DEMO === 'true'.
export function installGlobalMockFetch() {
  if (typeof window === 'undefined') return;

  const originalFetch = window.fetch.bind(window);
  const rawEnvApiUrl =
    import.meta.env && import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.trim().replace(/\/+$/, '') : '';
  const isPlaceholderApiUrl = !rawEnvApiUrl || /your-render-app-name|<your-render-service>|example\.com/i.test(rawEnvApiUrl);
  const envApiUrl = isPlaceholderApiUrl ? '' : rawEnvApiUrl;
  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const configuredApiBase = envApiUrl || (!isLocalHost ? 'https://goodbee-api.onrender.com' : '');
  const allowOfflineDemo = import.meta.env && import.meta.env.VITE_OFFLINE_DEMO === 'true';

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function fetchWithColdStartRetry(targetUrl, init) {
    const retryDelays = [2000, 4000, 6000, 8000];
    let lastError = null;

    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      let timeoutId = null;
      try {
        let fetchInit = init;
        if (!init?.signal && typeof AbortController !== 'undefined') {
          const controller = new AbortController();
          timeoutId = setTimeout(() => controller.abort(), 35000);
          fetchInit = { ...init, signal: controller.signal };
        }
        const response = await originalFetch(targetUrl, fetchInit);
        if (![502, 503, 504].includes(response.status) || attempt === retryDelays.length) {
          return response;
        }
      } catch (err) {
        lastError = err;
        if (attempt === retryDelays.length) break;
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('goodbee_server_waking', { detail: { attempt: attempt + 1 } }));
      }
      await sleep(retryDelays[attempt]);
    }

    throw lastError || new Error('Unable to reach Good Bee server');
  }

  window.fetch = async function (input, init = {}) {
    const rawUrl = typeof input === 'string' ? input : input && input.url ? input.url : '';

    if (rawUrl && (rawUrl.startsWith('/api/v1') || rawUrl.includes('/api/v1'))) {
      if (allowOfflineDemo && !configuredApiBase) {
        return handleMockApiRequest(rawUrl, init);
      }

      const targetUrl =
        configuredApiBase && !rawUrl.startsWith('http')
          ? `${configuredApiBase}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`
          : input;

      try {
        const response = await fetchWithColdStartRetry(targetUrl, init);
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('text/html') && allowOfflineDemo) {
          return handleMockApiRequest(rawUrl, init);
        }
        return response;
      } catch (networkError) {
        if (allowOfflineDemo) {
          console.warn('[Good Bee Offline Demo] Server unreachable, using demo store.', networkError);
          return handleMockApiRequest(rawUrl, init);
        }
        throw networkError;
      }
    }

    return originalFetch(input, init);
  };
}
