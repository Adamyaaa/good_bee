import fs from 'fs';
import path from 'path';
import { ROLES, PRODUCT_STATUS, ORDER_STATUS, DEFAULT_CONFIG } from '../config/constants.js';
import { CATALOG_PRODUCTS } from './catalogProducts.js';

class DataStore {
  constructor() {
    this.users = [];
    this.products = [];
    this.submissions = [];
    this.orders = [];
    this.commissions = [];
    this.webhookEvents = new Map();
    this.config = { ...DEFAULT_CONFIG };
    this.siteContent = {
      announcement: 'Complimentary Delivery Across India on Orders Above ₹999',
      announcementSub: '100% Natural Active Ingredients',
      freeDeliveryThreshold: 999,
      heroBadge: '100% Natural Skincare • Research-Driven Formulation',
      heroHeadline: 'Nature, Refined Through Research.',
      heroDescription: 'Good Bee develops 100% natural skincare formulations created after high-end botanical and active-stabilization research. We harmonize raw biological potency with clean laboratory precision to restore your skin barrier to luminous health.',
      heroCtaPrimary: 'Explore Pure Formulations',
      heroCtaSecondary: 'Daily Regimen Guide',
      philosophyBadge: 'Formulation Philosophy',
      philosophyTitle: 'Where 100% Natural Meets High-End Research.',
      philosophyDescription: 'Many natural brands rely solely on raw botanical blending without verifying active compound preservation. At Good Bee, every natural ingredient undergoes rigorous active-stabilization research.',
      philosophyCard1Title: 'Active Stabilization Research',
      philosophyCard1Text: 'Ensures raw botanical enzymes, flavonoids, and phytosterols do not degrade under atmospheric exposure.',
      philosophyCard2Title: 'Zero Synthetic Compromises',
      philosophyCard2Text: 'No synthetic parabens, artificial fragrances, silicones, sulfates, or petroleum by-products.',
      sourcingBadge: 'Traceable Origin & Sourcing',
      sourcingTitle: 'Ethical Apiaries & Artisanal Extraction Laboratories',
      sourcingDescription: 'Good Bee coordinates with certified natural beekeepers and cold-processing botanists across South India. Every harvest undergoes stringent batch purity verification before stabilization in our laboratory.',
      sourcingCtaText: 'Explore Pure Formulations',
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
      coupons: [
        { code: 'BOTANICAL10', discountPct: 10, minOrder: 500, active: true, description: '10% off on all natural formulations' },
        { code: 'PUREBEE15', discountPct: 15, minOrder: 1500, active: true, description: '15% off on orders above ₹1500' }
      ],
      whatsappNumber: '+91-9963075000',
      whatsappGreeting: 'Hello Good Bee Concierge, I would like guidance on natural skincare formulations.',
      supportEmail: 'care@goodbee.in',
      websiteUrl: 'https://good-bee.vercel.app',
      upiVpa: 'goodbee.official@okaxis',
      payeeName: 'GOOD BEE Skincare Laboratory',
      storeAddress: 'Good Bee Skincare Studio, Bengaluru, Karnataka, India',
      operatingHours: 'Mon – Sat: 9:30 AM – 7:00 PM IST'
    };
    this.dealerOrders = [
      {
        id: 'GB-PO-2026-9402',
        dealerCode: 'DLR-MUM-01',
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
          { title: 'Good Bee Donkey Milk Cold Processed Soap', qty: 30, wholesalePrice: 380 },
          { title: 'Good Bee Frankincense Pure Essential Oil', qty: 15, wholesalePrice: 1087 },
          { title: 'Good Bee Damask Rose Hydrosol Mist', qty: 30, wholesalePrice: 629 }
        ]
      }
    ];
    this.initialized = false;
    this.init();
  }

  init() {
    if (this.initialized) return;

    const isProdRuntime = String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';

    // Seed Initial Users only in non-production environments (never expose default demo logins in prod)
    this.users = isProdRuntime
      ? []
      : [
      {
        id: 'usr_admin',
        name: 'Good Bee Administrator',
        email: 'admin@goodbee.com',
        password: 'admin',
        role: ROLES.ADMIN,
        phone: '+919876543200',
        createdAt: new Date().toISOString()
      },
      {
        id: 'usr_producer_1',
        name: 'Aura Botanica Bio-Labs',
        email: 'producer@goodbee.com',
        password: 'producer',
        role: ROLES.PRODUCER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.DEALER,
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
        role: ROLES.PRODUCER ? ROLES.PROMOTER : 'PROMOTER',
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
        role: ROLES.CUSTOMER,
        phone: '+919876543204',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400050',
        loyaltyPoints: 340,
        wishlist: [],
        addresses: [
          {
            id: 'addr_1',
            street: '402, Lotus Greens, Bandra West',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400050',
            isDefault: true
          }
        ],
        createdAt: new Date().toISOString()
      },
      {
        id: 'usr_media_1',
        name: 'Aanya Sen (Media & Creative Lead)',
        email: 'media@goodbee.com',
        password: 'MediaGoodBee#2026',
        passwordSecondary: 'media',
        role: ROLES.MEDIA_MANAGER,
        phone: '+919963075005',
        title: 'Media Manager & Visual Operations',
        createdAt: new Date().toISOString()
      },
      {
        id: 'usr_delivery_1',
        name: 'Kabir Verma (Fleet Partner)',
        email: 'delivery@goodbee.com',
        password: 'DeliveryGoodBee#2026',
        passwordSecondary: 'delivery',
        role: ROLES.DELIVERY_PARTNER,
        phone: '+919963075006',
        partnerCode: 'DEL-2026-001',
        vehicleType: 'Electric Scooter (Ather 450X)',
        vehicleNumber: 'MH-02-EE-4921',
        deliveryZone: 'South Mumbai Central Hub',
        dutyStatus: 'ON_DUTY',
        title: 'Delivery Partner & Fleet Logistics',
        createdAt: new Date().toISOString()
      }
    ];

    this.products = CATALOG_PRODUCTS.map((p) => ({ ...p }));

    // Seed Pending Product Submissions (Producer Workflow Sandbox with Quarantined State)
    this.submissions = [
      {
        id: 'sub_001',
        producerId: 'usr_producer_1',
        producerName: 'Aura Botanica Bio-Labs',
        labCertId: 'LAB-ISO-9001-GB',
        title: 'Bio-Peptide Sea Kelp Tightening Essence',
        category: 'Concentrated Serums',
        concerns: ['Youth & Radiance', 'Barrier Repair'],
        price: 1290,
        mrp: 1590,
        volume: '50 ml / 1.7 fl. oz.',
        stock: 65,
        status: PRODUCT_STATUS.PENDING_REVIEW,
        submittedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
        ingredients: 'Brown Sea Kelp Bioferment (Laminaria), Copper Tripeptide-1 Botanical Analogue, Steam-Distilled Witch Hazel, Sodium Hyaluronate Multi-Molecular Matrix',
        description: 'Cold-fermented marine micro-algae extract combined with bio-identical plant copper tripeptides. Formulated specifically to lift dermal slackening and firm fine expression lines.',
        adminNotes: '',
        image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
        gallery: [
          'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1608248597359-009f0a2d24bd?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80'
        ],
        batchDoc: 'GC-MS Purity Report #KELP-2026-B1',
        manufacturingProcess: 'Slow cold bio-fermentation for 21 days at 18°C under nitrogen cover.'
      },
      {
        id: 'sub_002',
        producerId: 'usr_producer_1',
        producerName: 'Aura Botanica Bio-Labs',
        labCertId: 'LAB-ISO-9001-GB',
        title: 'Artisanal Vetiver & White Clay Bath Bar',
        category: 'Cold Processed Soaps',
        concerns: ['Acne & Blemishes', 'Barrier Repair'],
        price: 390,
        mrp: 490,
        volume: '125 g / 4.4 oz.',
        stock: 80,
        status: PRODUCT_STATUS.PENDING_REVIEW,
        submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        ingredients: 'Salem Khus Roots (Vetiveria zizanioides), Kaolin White Clay, Forest Honey, Cold-Pressed Coconut Oil, Raw Beeswax',
        description: 'Clay-cured soap loaf infused with wild Salem vetiver roots. Clarifies congested pores and cools heat rashes while replenishing essential lipids.',
        adminNotes: '',
        image: 'https://images.unsplash.com/photo-1607006314644-8e100e737df9?auto=format&fit=crop&w=800&q=80',
        gallery: [
          'https://images.unsplash.com/photo-1607006314644-8e100e737df9?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1512290900672-1f0230f878f4?auto=format&fit=crop&w=800&q=80'
        ],
        batchDoc: 'Microbial & Heavy Metal Clearance #VET-902',
        manufacturingProcess: '6-week room temperature curing with artisanal wooden molds.'
      },
      {
        id: 'sub_003',
        producerId: 'usr_producer_1',
        producerName: 'Aura Botanica Bio-Labs',
        labCertId: 'LAB-ISO-9001-GB',
        title: 'Cold-Pressed Marula Nutrient Body Butter',
        category: 'Body Care',
        concerns: ['Dryness & Moisture Deficit'],
        price: 1450,
        mrp: 1750,
        volume: '200 g / 7 oz.',
        stock: 40,
        status: PRODUCT_STATUS.APPROVED,
        submittedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        reviewedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        ingredients: 'Organic Marula Seed Oil, Shea Butter, Sweet Almond Oil, Vanilla Pod Infusion, Raw Beeswax',
        description: 'Velvety whipped body butter for intensive dermal lipid restoration and winter nourishment.',
        adminNotes: 'Batch testing reports verified. Approved for catalog integration.',
        image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
        gallery: [
          'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80'
        ],
        batchDoc: 'Batch #MAR-108 Purity Verified',
        manufacturingProcess: 'Zero-heat whipping process preserving oleic and linoleic essential fatty acids.'
      }
    ];

    // Seed Sample Orders
    this.orders = [
      {
        id: 'GB-ORD-90821',
        customerId: 'usr_customer_1',
        customerName: 'Customer',
        customerEmail: 'customer@goodbee.com',
        customerPhone: '+919876543204',
        items: [
          {
            productId: 'gb_prod_01',
            title: 'Golden Royal Propolis Restorative Nectar',
            price: 1890,
            quantity: 1,
            subtotal: 1890
          }
        ],
        subtotal: 1890,
        discount: 0,
        shipping: 0,
        total: 1890,
        paymentMethod: 'DYNAMIC_UPI_QR',
        paymentStatus: 'PAID',
        upiRef: 'UPI-REF-9921448',
        orderStatus: ORDER_STATUS.PROCESSING,
        shippingAddress: {
          street: '402, Lotus Greens, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400050'
        },
        createdAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];

    this.reviews = {};

    // Seed In-House Delivery Assignments (Assigned to usr_delivery_1)
    this.deliveryAssignments = isProdRuntime ? [] : [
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
      }
    ];

    this.deliveryStatusHistory = [
      {
        id: 'hist_101',
        assignmentId: 'DEL-ASG-102',
        previousStatus: 'PICKED_UP',
        newStatus: 'OUT_FOR_DELIVERY',
        changedByUserId: 'usr_delivery_1',
        changedByName: 'Kabir Verma',
        timestamp: new Date(Date.now() - 3600000 * 1).toISOString(),
        remarks: 'Package securely loaded onto electric vehicle; in transit toward Worli.'
      }
    ];

    this.deliveryNotifications = [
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

    this.restockOrders = [
      {
        id: 'PAY-2026-OCT-091',
        producerId: 'usr_producer_1',
        producerName: 'Aura Botanica Bio-Labs',
        productId: 'gb_prod_frankincense',
        productTitle: 'Good Bee Frankincense Pure Essential Oil',
        sku: 'GB-OIL-001',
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
        notes: 'Steam-distilled boswellia batch cleared GC-MS purity.',
        dispatchedAt: new Date(Date.now() - 86400000 * 8).toISOString(),
        receivedAt: new Date(Date.now() - 86400000 * 6).toISOString(),
        settledAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 10).toISOString()
      },
      {
        id: 'PAY-2026-OCT-044',
        producerId: 'usr_producer_1',
        producerName: 'Aura Botanica Bio-Labs',
        productId: 'gb_prod_donkey_milk_soap',
        productTitle: 'Good Bee Donkey Milk Cold Processed Soap',
        sku: 'GB-SOAP-001',
        lotNumber: 'LOT-2026-DNK-401',
        requestedQty: 120,
        unitCost: 220,
        grossAmount: 26400,
        tdsDeduction: 528,
        netPayable: 25872,
        status: 'RECEIVED',
        payoutStatus: 'SETTLED',
        utrNumber: 'ICIC0009182746192',
        paymentMode: 'Direct Bank RTGS',
        notes: '6-week cured donkey milk soap batch inspected.',
        dispatchedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        receivedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
        settledAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString()
      },
      {
        id: 'RST-2026-NOV-142',
        producerId: 'usr_producer_1',
        producerName: 'Aura Botanica Bio-Labs',
        productId: 'gb_prod_almond_oil',
        productTitle: 'Good Bee Sweet Almond Cold-Pressed Oil',
        sku: 'GB-CAR-001',
        lotNumber: 'LOT-2026-ALM-142',
        requestedQty: 45,
        unitCost: 420,
        grossAmount: 18900,
        tdsDeduction: 378,
        netPayable: 18522,
        status: 'REQUESTED',
        payoutStatus: 'ESCROW_HOLD_QC',
        utrNumber: 'Pending Dispatch & QC Sign-off',
        paymentMode: 'Scheduled NEFT',
        notes: 'Warehouse restock request: dispatch fresh cold-pressed lot.',
        dispatchedAt: null,
        receivedAt: null,
        settledAt: null,
        createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
      }
    ];

    this.roleApplications = [];
    this.mediaAssets = [];
    this.visitorLeads = [];

    this.initialized = true;
  }
}

export const store = new DataStore();
