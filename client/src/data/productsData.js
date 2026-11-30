// Master Good Bee Catalog Seed & Media Library (49 unique formulations, 63 verified studio media assets)
export const INITIAL_PRODUCTS = [
  // =====================================================================
  // 1. PURE ESSENTIAL OILS (6)
  // =====================================================================
  {
    id: 'gb_prod_frankincense',
    title: 'Good Bee Frankincense Pure Essential Oil',
    subtitle: '100% Natural Steam-Distilled Resin Extract',
    slug: 'good-bee-frankincense-pure-essential-oil',
    sku: 'GB-OIL-FRK-15',
    category: 'Pure Essential Oils',
    concerns: ['Youth & Radiance', 'Barrier Repair', 'Dryness & Moisture Deficit', 'Under-Eye & Fatigue'],
    price: 1450,
    mrp: 1750,
    volume: '10 ml / 0.34 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 40,
    lowStockThreshold: 10,
    badge: '100% Natural',
    shortDescription: 'Pure hydro-distilled frankincense resin oil known for profound cellular renewal, soothing inflammation, and toning mature skin.',
    description: 'Extracted from pure wild-harvested Boswellia carterii resin through low-temperature steam distillation to preserve active aromatic boswellic terpenes. A grounding natural elixir that restores cellular radiance and calms stressed skin barriers.',
    ingredients: [
      '100% Pure Boswellia Carterii (Frankincense) Steam-Distilled Resin Oil'
    ],
    ritual: 'Blend 2 drops into your night cream or carrier oil (such as jojoba or almond oil) and gently press over clean face and neck.',
    researchNotes: 'Gas chromatography verified 100% pure single-origin harvest with zero synthetic adulterants or carrier dilutions.',
    image: '/product_media/frankincense-essential-oil.jpg',
    gallery: [
      '/product_media/frankincense-essential-oil.jpg'
    ],
    fieldPhotos: [
      'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1592417817098-8f3d69102353?auto=format&fit=crop&w=800&q=80'
    ],
    fieldVideos: [
      {
        title: 'Wild Resin Foraging at Dawn (Boswellia Groves)',
        url: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80',
        duration: '1:45 min',
        type: 'video_embed'
      }
    ],
    processingUnitPhotos: [
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80'
    ],
    accreditations: [
      { name: 'India Organic (NPOP)', certNumber: 'NPOP/NAB/0014-ORG', issuer: 'Agricultural & Processed Food Products Export Development Authority', year: '2025-2027', badge: 'Certified Organic' },
      { name: 'Ayush GMP Certified', certNumber: 'GMP-AYUSH-TN-8821', issuer: 'Ministry of Ayush, Govt. of India', year: 'Valid thru 2027', badge: 'Good Manufacturing Practice' },
      { name: 'ISO 22716 Cosmetics GMP', certNumber: 'ISO-22716-GB-QC', issuer: 'Bureau Veritas Quality International', year: 'Audited 2026', badge: 'ISO Verified' }
    ],
    farmerStory: {
      farmerName: 'Ramanathan G. & Nilgiri Tribal Cooperative',
      farmLocation: 'Kotagiri Highlands, Nilgiri Biosphere (2,100m ASL)',
      cultivationMethod: '100% Wild Crafted, Zero Pesticides or Synthetic Nitrogen Fertilizers',
      farmerQuote: 'We tap the frankincense weeping resin only on waning moon cycles to honor the trees natural vitality, never over-harvesting a single grove.'
    }
  },
  {
    id: 'gb_prod_geranium',
    title: 'Good Bee Geranium Pure Essential Oil',
    subtitle: '100% Natural Steam-Distilled Floral Extract',
    slug: 'good-bee-geranium-pure-essential-oil',
    sku: 'GB-OIL-GER-15',
    category: 'Pure Essential Oils',
    concerns: ['Pigmentation & Tone', 'Acne & Blemishes', 'Dryness & Moisture Deficit'],
    price: 1250,
    mrp: 1500,
    volume: '10 ml / 0.34 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 35,
    lowStockThreshold: 8,
    badge: 'Bestseller',
    shortDescription: 'Balancing floral essential oil renowned for sebum harmonization, complexion clarity, and botanical antioxidant defense.',
    description: 'Distilled from lush Pelargonium graveolens leaves and blossoms. Delivers natural geraniol and citronellol compounds to gently balance sebum production and encourage an even, luminous complexion.',
    ingredients: [
      '100% Pure Pelargonium Graveolens (Geranium) Steam-Distilled Flower & Leaf Oil'
    ],
    ritual: 'Add 1–2 drops to daily moisturizer or cold-pressed carrier oil to restore equilibrium to combination or dry skin.',
    researchNotes: 'Bio-fractionally tested to confirm therapeutic geraniol ester retention and full batch transparency.',
    image: '/product_media/geranium-essential-oil.jpg',
    gallery: [
      '/product_media/geranium-essential-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_lemongrass',
    title: 'Good Bee Lemongrass Pure Essential Oil',
    subtitle: '100% Natural Steam-Distilled Herbal Extract',
    slug: 'good-bee-lemongrass-pure-essential-oil',
    sku: 'GB-OIL-LMG-15',
    category: 'Pure Essential Oils',
    concerns: ['Acne & Blemishes', 'Pigmentation & Tone'],
    price: 850,
    mrp: 1050,
    volume: '10 ml / 0.34 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 50,
    lowStockThreshold: 12,
    badge: 'Purifying Ritual',
    shortDescription: 'Zesty purifying botanical essence targeting pore congestion, microbial balance, and radiant skin invigoration.',
    description: 'Steam distilled from fresh organic Cymbopogon flexuosus grasses. Packed with natural citral isomers that deeply clarify clogged pores, balance oily T-zones, and refresh dull cutaneous texture.',
    ingredients: [
      '100% Pure Cymbopogon Flexuosus (Lemongrass) Steam-Distilled Herbal Oil'
    ],
    ritual: 'Dilute 1 drop into 15 ml carrier oil or clay mask. Also ideal for evening steam facial purification.',
    researchNotes: 'High citral fraction verified for natural antimicrobial and tone-clarifying action.',
    image: '/product_media/lemongrass-essential-oil-1.jpg',
    gallery: [
      '/product_media/lemongrass-essential-oil-1.jpg',
      '/product_media/lemongrass-essential-oil-2.jpg'
    ]
  },
  {
    id: 'gb_prod_rosemary_oil',
    title: 'Good Bee Rosemary Pure Essential Oil',
    subtitle: '100% Natural Steam-Distilled Botanical Oil',
    slug: 'good-bee-rosemary-pure-essential-oil',
    sku: 'GB-OIL-RSM-15',
    category: 'Pure Essential Oils',
    concerns: ['Hair Fall & Scalp', 'Acne & Blemishes', 'Youth & Radiance'],
    price: 950,
    mrp: 1150,
    volume: '10 ml / 0.34 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 45,
    lowStockThreshold: 10,
    badge: 'Hair & Scalp Ritual',
    shortDescription: 'Potent steam-distilled rosemary leaf oil activating hair follicles, scalp micro-circulation, and skin vitality.',
    description: 'Extracted from pure Rosmarinus officinalis leaves. Known for natural 1,8-cineole and camphor compounds that invigorate dormant hair follicles and balance cutaneous sebum.',
    ingredients: [
      '100% Pure Rosmarinus Officinalis (Rosemary) Steam-Distilled Leaf Oil'
    ],
    ritual: 'Dilute 3–4 drops into cold-pressed Brahmi, castor, or almond carrier oil and gently massage into scalp and hairline.',
    researchNotes: 'Steam extracted at low atmospheric pressure to protect volatile monoterpenes.',
    image: '/product_media/rosemary-essential-oil.jpg',
    gallery: [
      '/product_media/rosemary-essential-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_lavender_oil',
    title: 'Good Bee Lavender Pure Essential Oil',
    subtitle: '100% Natural Steam-Distilled Floral Calm Essence',
    slug: 'good-bee-lavender-pure-essential-oil',
    sku: 'GB-OIL-LAV-10',
    category: 'Pure Essential Oils',
    concerns: ['Barrier Repair', 'Dryness & Moisture Deficit', 'Youth & Radiance'],
    price: 990,
    mrp: 1190,
    volume: '10 ml / 0.34 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 42,
    lowStockThreshold: 10,
    badge: 'Calming Night Ritual',
    shortDescription: 'Soothing steam-distilled lavender oil rich in linalool to calm skin redness, support overnight repair, and promote restful sleep.',
    description: 'Single-origin Lavandula angustifolia blossom distillate harvested at peak bloom. Naturally rich in linalool and linalyl acetate to comfort reactive skin barriers, soothe minor irritation, and anchor evening self-care.',
    ingredients: [
      '100% Pure Lavandula Angustifolia (Lavender) Steam-Distilled Floral Oil'
    ],
    ritual: 'Dilute 2 drops in almond or jojoba carrier oil for evening facial massage, or diffuse before bedtime.',
    researchNotes: 'Linalool ester profile verified for calmative dermal soothing without synthetic perfumes.',
    image: '/product_media/lavender-essential-oil.jpg',
    gallery: [
      '/product_media/lavender-essential-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_turmeric_oil',
    title: 'Good Bee Turmeric Pure Essential Oil',
    subtitle: '100% Natural Rhizome Distillate • 1000 P.P.M Active',
    slug: 'good-bee-turmeric-pure-essential-oil',
    sku: 'GB-OIL-TRM-10',
    category: 'Pure Essential Oils',
    concerns: ['Pigmentation & Tone', 'Acne & Blemishes', 'Youth & Radiance'],
    price: 890,
    mrp: 1090,
    volume: '10 ml / 0.34 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 38,
    lowStockThreshold: 10,
    badge: 'Radiance Concentrate',
    shortDescription: 'Potent 1000 P.P.M curcuminoid-rich turmeric essential oil for fading blemish marks, brightening uneven tone, and antioxidant defense.',
    description: 'Steam-distilled from heirloom Curcuma longa rhizomes standardized to preserve active turmerones and natural aromatic antioxidants. Helps calm breakout redness and illuminate dull, sun-stressed skin.',
    ingredients: [
      '100% Pure Curcuma Longa (Turmeric) Steam-Distilled Rhizome Essential Oil (1000 P.P.M)'
    ],
    ritual: 'Blend 1–2 drops into 15 ml sweet almond oil or face pack and massage over target areas.',
    researchNotes: 'Standardized ar-turmerone fraction verified for antioxidant and tone-correcting potency.',
    image: '/product_media/turmeric-essential-oil.jpg',
    gallery: [
      '/product_media/turmeric-essential-oil.jpg'
    ]
  },

  // =====================================================================
  // 2. COLD PROCESSED SOAPS (8)
  // =====================================================================
  {
    id: 'gb_prod_clear_skin_soap',
    title: 'Good Bee Clear Skin Cold Processed Soap',
    subtitle: 'Neem + Eucalyptus & Pure Himalayan Deodar Blend',
    slug: 'good-bee-clear-skin-cold-processed-soap',
    sku: 'GB-SOP-CLR-100',
    category: 'Cold Processed Soaps',
    concerns: ['Acne & Blemishes', 'Barrier Repair', 'Acne & Pimples'],
    price: 275,
    mrp: 325,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 65,
    lowStockThreshold: 15,
    badge: 'Bestseller',
    shortDescription: 'Source Identified Cold Processed Soap saying NO to chemical soap bathing. Cold-pressed neem and eucalyptus with pure beeswax.',
    description: 'Handcrafted through traditional cold process method without harsh surfactants or synthetic detergents. Cold-pressed Neem, Safflower, Sesame, Sunflower, Coconut, and Castor oils are cured for 6 weeks with pure Beeswax, Himalayan Deodar, and Eucalyptus essential oils for clear, tranquil skin.',
    ingredients: [
      'Cold-Pressed Neem Oil',
      'Safflower Oil',
      'Sesame Oil',
      'Sunflower Oil',
      'Pure Coconut Oil',
      'Castor Oil',
      'Natural Bee Wax',
      'Pure Himalayan Deodar Essential Oil',
      'Eucalyptus Essential Oil Blend'
    ],
    ritual: 'Lather between wet palms or with a natural sisal loofah. Gently massage rich botanical foam over body and face, then rinse thoroughly.',
    researchNotes: 'Source Identified cold-cure saponification maintains 100% natural glycerin and botanical unsaponifiables.',
    image: '/product_media/clear-skin-soap-1.jpg',
    gallery: [
      '/product_media/clear-skin-soap-1.jpg',
      '/product_media/clear-skin-soap-2.png'
    ]
  },
  {
    id: 'gb_prod_donkey_milk_soap',
    title: 'Good Bee Donkey Milk Cold Processed Soap',
    subtitle: 'Almond Oil, Donkey Milk & Pure Bee Wax Bar',
    slug: 'good-bee-donkey-milk-cold-processed-soap',
    sku: 'GB-SOP-DNK-100',
    category: 'Cold Processed Soaps',
    concerns: ['Barrier Repair', 'Dryness & Moisture Deficit', 'Youth & Radiance', 'Body Roughness & Compromised Barrier'],
    price: 380,
    mrp: 450,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 45,
    lowStockThreshold: 10,
    badge: 'Ultra-Luxury Milk',
    shortDescription: 'Source Identified Cold Processed Soap combining nutrient-dense Donkey Milk, sweet almond oil, and pure beeswax.',
    description: 'Renowned for biological similarity to human skin lipids. Rich in natural vitamins A, B1, B2, C, D, and E, plus retinol-analogous ceramides. Gently scented with Himalayan Deodar, French Lavender, and Palma Rosa essential oils.',
    ingredients: [
      'Pure Natural Donkey Milk',
      'Sweet Almond Oil',
      'Sesame Oil',
      'Safflower Oil',
      'Sunflower Oil',
      'Coconut Oil',
      'Castor Oil',
      'Canola & Palm Fruit Lipids',
      'Natural Bee Wax',
      'Himalayan Deodar Oil',
      'Lavender Oil',
      'Palma Rosa Oil'
    ],
    ritual: 'Work into a silky, cushioning lather. Ideal for daily bathing of dry, sensitive, or delicate skin barriers.',
    researchNotes: 'Natural lysozyme and immunoglobulins in fresh donkey milk gently shield against cutaneous bacteria.',
    image: '/product_media/donkey-milk-soap.jpg',
    gallery: [
      '/product_media/donkey-milk-soap.jpg'
    ]
  },
  {
    id: 'gb_prod_goat_milk_soap',
    title: 'Good Bee Goat Milk Cold Processed Soap',
    subtitle: 'Goat Milk + A2 Cow Milk, Almond Oil & Bee Wax',
    slug: 'good-bee-goat-milk-cold-processed-soap',
    sku: 'GB-SOP-GOT-100',
    category: 'Cold Processed Soaps',
    concerns: ['Dryness & Moisture Deficit', 'Barrier Repair', 'Youth & Radiance', 'Baby & Gentle Care'],
    price: 340,
    mrp: 399,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 48,
    lowStockThreshold: 12,
    badge: 'Creamy Lipid Care',
    shortDescription: 'Source Identified Cold Processed Soap blending fresh goat milk, A2 cow milk, almond oil, and natural beeswax for dry sensitive skin.',
    description: 'Naturally rich in gentle lactic acid alpha-hydroxy lipids, fatty acids, and vitamin A to soften flaky skin without stripping moisture. Balanced with Himalayan Deodar, Lavender, and Palma Rosa essential oils.',
    ingredients: [
      'Pure Fresh Goat Milk',
      'Indigenous A2 Cow Milk',
      'Sweet Almond Oil',
      'Sesame Oil',
      'Safflower Oil',
      'Sunflower Oil',
      'Coconut Oil',
      'Castor Oil',
      'Canola & Palm Lipids',
      'Natural Bee Wax',
      'Himalayan Deodar Oil',
      'Lavender Oil',
      'Palma Rosa Oil'
    ],
    ritual: 'Lather gently between damp hands and massage creamy foam onto face and body before rinsing with lukewarm water.',
    researchNotes: 'Naturally occurring caprylic triglycerides and lactic proteins nourish compromised skin barriers.',
    image: '/product_media/goat-milk-soap.jpg',
    gallery: [
      '/product_media/goat-milk-soap.jpg'
    ]
  },
  {
    id: 'gb_prod_coffee_soap',
    title: 'Good Bee Coffee Cold Processed Soap',
    subtitle: 'Finely Ground Coffee Dust, Deodar & Citronella',
    slug: 'good-bee-coffee-cold-processed-soap',
    sku: 'GB-SOP-COF-100',
    category: 'Cold Processed Soaps',
    concerns: ['Acne & Blemishes', 'Pigmentation & Tone'],
    price: 260,
    mrp: 310,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 50,
    lowStockThreshold: 12,
    badge: 'Exfoliating Bar',
    shortDescription: 'Source Identified Cold Processed Soap with micro-milled robusta coffee dust for gentle micro-circulation and skin polishing.',
    description: 'Combines roasted botanical coffee dust with nourishing cold-pressed oils and pure beeswax. Exfoliates dead skin cells, stimulates cutaneous lymphatic drainage, and refreshes with Himalayan Deodar and Citronella essential oils.',
    ingredients: [
      'Robusta Roasted Coffee Dust',
      'Safflower Oil',
      'Sesame Oil',
      'Sunflower Oil',
      'Coconut Oil',
      'Castor & Canola Oils',
      'Natural Bee Wax',
      'Himalayan Deodar Oil',
      'Citronella Essential Oil'
    ],
    ritual: 'Gently glide the textured bar in circular motions over damp arms, shoulders, and legs. Rinse with warm water.',
    researchNotes: 'Polyphenol caffeic acid provides antioxidant defense while physical granules gently remove keratolytic build-up.',
    image: '/product_media/coffee-soap.jpg',
    gallery: [
      '/product_media/coffee-soap.jpg'
    ]
  },
  {
    id: 'gb_prod_baby_soap',
    title: 'Good Bee Soft Baby Cold Processed Soap',
    subtitle: 'A2 Cow Milk + Pure Shea Butter & Lavender Aroma',
    slug: 'good-bee-soft-baby-cold-processed-soap',
    sku: 'GB-SOP-BBY-100',
    category: 'Cold Processed Soaps',
    concerns: ['Barrier Repair', 'Dryness & Moisture Deficit', 'Baby & Gentle Care', 'Baby Care'],
    price: 340,
    mrp: 395,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 40,
    lowStockThreshold: 10,
    badge: 'Gentle Baby Care',
    shortDescription: 'Source Identified Cold Processed Soap crafted specifically for ultra-delicate newborn and infant skin.',
    description: 'Formulated with organic A2 Cow Milk and unrefined Shea Butter. Free from artificial foaming agents, artificial perfumes, and harsh chemicals. Naturally soothing lavender aroma eases bedtime rituals.',
    ingredients: [
      'Pure Indigenous A2 Cow Milk',
      'Raw Shea Butter',
      'Safflower Oil',
      'Sesame Oil',
      'Sunflower Oil',
      'Coconut Oil',
      'Castor Oil',
      'Natural Bee Wax',
      'Pure Natural Lavender Aroma'
    ],
    ritual: 'Create a mild, creamy foam in lukewarm water. Gently wash baby head-to-toe and rinse gently.',
    researchNotes: 'pH cushioned with natural A2 milk proteins to protect infant acid mantle.',
    image: '/product_media/soft-baby-soap-1.jpg',
    gallery: [
      '/product_media/soft-baby-soap-1.jpg',
      '/product_media/soft-baby-soap-2.jpg'
    ]
  },
  {
    id: 'gb_prod_turmeric_soap',
    title: 'Good Bee Turmeric Oil Cold Processed Soap',
    subtitle: 'Turmeric Oil Infused Bee Wax & Himalayan Deodar',
    slug: 'good-bee-turmeric-oil-cold-processed-soap',
    sku: 'GB-SOP-TRM-100',
    category: 'Cold Processed Soaps',
    concerns: ['Pigmentation & Tone', 'Acne & Blemishes'],
    price: 295,
    mrp: 345,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 55,
    lowStockThreshold: 15,
    badge: 'Radiance Bar',
    shortDescription: 'Source Identified Cold Processed Soap infused with pure turmeric rhizome and leaf oils for radiant, blemish-free skin.',
    description: 'Blends wild turmeric extract directly infused into pure beeswax. Synergized with Himalayan Deodar and Palma Rosa essential oils to clarify hyperpigmentation, fade sun tan, and protect against environmental bacteria.',
    ingredients: [
      'Turmeric Oil Infused Bee Wax',
      'Turmeric Leaf Essential Oil',
      'Pure Coconut Oil',
      'Sesame Oil',
      'Safflower Oil',
      'Castor Oil',
      'Sunflower Oil',
      'Canola Oil',
      'Himalayan Deodar Oil',
      'Palma Rosa Oil'
    ],
    ritual: 'Massage lather into face and body. Leave on for 60 seconds before rinsing to let turmeric curcuminoids nourish.',
    researchNotes: 'Curcumin-rich natural oil infusion maintains natural lipid barrier while evening out tone.',
    image: '/product_media/turmeric-oil-soap.jpg',
    gallery: [
      '/product_media/turmeric-oil-soap.jpg'
    ]
  },
  {
    id: 'gb_prod_charcoal_soap',
    title: 'Good Bee Activated Charcoal Cold Processed Soap',
    subtitle: 'Microporous Charcoal, Shea Butter & Citronella',
    slug: 'good-bee-activated-charcoal-cold-processed-soap',
    sku: 'GB-SOP-CHR-100',
    category: 'Cold Processed Soaps',
    concerns: ['Acne & Blemishes', 'Pigmentation & Tone'],
    price: 285,
    mrp: 340,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 48,
    lowStockThreshold: 12,
    badge: 'Deep Detox',
    shortDescription: 'Source Identified Cold Processed Soap with activated charcoal to draw out city pollution and pore impurities.',
    description: 'Combines steam-activated porous charcoal with moisturizing Shea Butter and Beeswax. Deodorizes naturally with pure Himalayan Deodar, Citronella, and Lavender essential oils without over-drying the epidermis.',
    ingredients: [
      'Activated Charcoal',
      'Shea Butter',
      'Safflower Oil',
      'Castor Oil',
      'Sunflower Oil',
      'Coconut Oil',
      'Natural Bee Wax',
      'Himalayan Deodar Oil',
      'Citronella Oil',
      'Lavender Oil'
    ],
    ritual: 'Lather over congested areas (T-zone, chest, back). Rinse with cool water.',
    researchNotes: 'High surface-area charcoal acts like a microscopic sponge to lift heavy metals and micro-particulates.',
    image: '/product_media/activated-charcoal-soap.jpg',
    gallery: [
      '/product_media/activated-charcoal-soap.jpg'
    ]
  },
  {
    id: 'gb_prod_sunnipindi_soap',
    title: 'Good Bee Sunnipindi Cold Processed Soap',
    subtitle: 'Pumpkin + Multi-Dal Heritage Bath Formula',
    slug: 'good-bee-sunnipindi-cold-processed-soap',
    sku: 'GB-SOP-SUN-100',
    category: 'Cold Processed Soaps',
    concerns: ['Pigmentation & Tone', 'Dryness & Moisture Deficit'],
    price: 290,
    mrp: 350,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 52,
    lowStockThreshold: 12,
    badge: 'Traditional Heritage',
    shortDescription: 'Source Identified Cold Processed Soap recreating ancient Ayurvedic herbal bath powder into a gentle cleansing bar.',
    description: 'Combines pumpkin extract with stone-ground multi-dal pulses (green gram, chickpea) and pure Beeswax. Provides natural gentle micro-buffing without scratching delicate dermal layers.',
    ingredients: [
      'Pumpkin Extract',
      'Multi-Dal Herbal Infusion',
      'Safflower Oil',
      'Sesame Oil',
      'Sunflower Oil',
      'Coconut Oil',
      'Castor Oil',
      'Canola Oil',
      'Natural Bee Wax',
      'Himalayan Deodar Oil',
      'Lavender Oil',
      'Palma Rosa Oil'
    ],
    ritual: 'Glide over wet skin to experience the gentle pulse texture. Rinse thoroughly.',
    researchNotes: 'Natural saponins in multi-pulses cleanse gently while retaining moisture.',
    image: '/product_media/sunnipindi-soap-1.jpg',
    gallery: [
      '/product_media/sunnipindi-soap-1.jpg',
      '/product_media/sunnipindi-soap-2.jpg'
    ]
  },

  // =====================================================================
  // 3. COLD-PRESSED OILS (9)
  // =====================================================================
  {
    id: 'gb_prod_almond_oil',
    title: 'Good Bee Cold Pressed Almond Oil',
    subtitle: '100% Pure Sweet Almond Oil • Cold-Pressed Nutrient Carrier',
    slug: 'good-bee-cold-pressed-almond-oil',
    sku: 'GB-CPO-ALM-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Dryness & Moisture Deficit', 'Barrier Repair', 'Youth & Radiance'],
    price: 649,
    mrp: 780,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 50,
    lowStockThreshold: 12,
    badge: 'Cold Pressed',
    shortDescription: 'Pure wooden-ghani cold-pressed sweet almond oil packed with Vitamin E for luminous skin, under-eye care, and baby massage.',
    description: 'Single-press unrefined Sweet Almond (Prunus amygdalus) oil extracted without heat or hexane solvents. Rich in oleic fatty acids and natural tocopherols to deeply soften dry skin, condition brittle hair, and dilute essential oils.',
    ingredients: [
      '100% Pure Cold-Pressed Sweet Almond Oil'
    ],
    ritual: 'Warm 4–5 drops between palms and massage gently over damp face, under-eyes, body, or scalp.',
    researchNotes: 'Cold mechanical pressing preserves heat-sensitive Vitamin E and natural phytosterols.',
    image: '/product_media/almond-oil.jpg',
    gallery: [
      '/product_media/almond-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_apricot_oil',
    title: 'Good Bee Cold Pressed Apricot Oil',
    subtitle: '100% Pure Apricot Kernel Oil • Lightweight Velvet Emollient',
    slug: 'good-bee-cold-pressed-apricot-oil',
    sku: 'GB-CPO-APR-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Dryness & Moisture Deficit', 'Youth & Radiance', 'Barrier Repair'],
    price: 599,
    mrp: 720,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 42,
    lowStockThreshold: 10,
    badge: 'Lightweight Glow',
    shortDescription: 'Featherlight cold-pressed apricot kernel oil rich in linoleic acid and Vitamins A & E for supple, radiant facial nourishment.',
    description: 'Cold-pressed from Himalayan apricot kernels to yield a fast-absorbing, non-greasy facial and body oil. Closely mimics natural skin sebum to soothe dry, mature, or sensitive complexions.',
    ingredients: [
      '100% Pure Cold-Pressed Apricot Kernel Oil'
    ],
    ritual: 'Press 3–4 drops onto misted skin morning or night as a breathable facial lipid seal.',
    researchNotes: 'Balanced oleic-linoleic fatty acid ratio absorbs quickly without comedogenic heaviness.',
    image: '/product_media/apricot-oil.jpg',
    gallery: [
      '/product_media/apricot-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_castor_oil',
    title: 'Good Bee Cold Pressed Castor Oil',
    subtitle: '100% Pure Ricinoleic Acid Thickening & Conditioning Oil',
    slug: 'good-bee-cold-pressed-castor-oil',
    sku: 'GB-CPO-CST-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Hair Fall & Scalp', 'Dryness & Moisture Deficit', 'Barrier Repair'],
    price: 399,
    mrp: 480,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 60,
    lowStockThreshold: 15,
    badge: 'Root & Brow Care',
    shortDescription: 'Dense, unrefined cold-pressed castor seed oil rich in ricinoleic acid to nourish hair roots, brows, lashes, and cracked heels.',
    description: 'Traditional cold-pressed Ricinus communis seed oil with zero bleaching or solvent extraction. Known for strengthening thinning hairlines, sealing moisture into parched cuticles, and comforting stiff joints.',
    ingredients: [
      '100% Pure Cold-Pressed Castor Seed Oil'
    ],
    ritual: 'Blend equal parts with almond or coconut oil and massage into scalp weekly, or dab lightly onto eyebrows and lashes at night.',
    researchNotes: 'High ricinoleic fatty acid content retains potent natural humectant properties.',
    image: '/product_media/castor-oil.jpg',
    gallery: [
      '/product_media/castor-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_ippa_puvvu_oil',
    title: 'Good Bee Cold Pressed Ippa Puvvu Oil',
    subtitle: '100% Pure Traditional Madhuca (Mahua) Botanical Oil',
    slug: 'good-bee-cold-pressed-ippa-puvvu-oil',
    sku: 'GB-CPO-IPP-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Barrier Repair', 'Dryness & Moisture Deficit'],
    price: 549,
    mrp: 660,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 35,
    lowStockThreshold: 8,
    badge: 'Regional Heritage',
    shortDescription: 'Traditional South Indian cold-pressed Ippa Puvvu (Mahua) oil prized for deep skin conditioning and restorative massage.',
    description: 'Slow-extracted from forest-sourced Madhuca longifolia seeds and blossoms. Naturally rich in palmitic, stearic, and oleic lipids that soothe parched winter skin, stiff muscles, and dry rough patches.',
    ingredients: [
      '100% Pure Cold-Pressed Ippa Puvvu (Madhuca Longifolia) Oil'
    ],
    ritual: 'Warm slightly between palms and massage into dry elbows, heels, or joints before a warm bath.',
    researchNotes: 'Unrefined forest-sourced botanical lipid profile verified for purity and zero mineral oil.',
    image: '/product_media/ippa-puvvu-oil.jpg',
    gallery: [
      '/product_media/ippa-puvvu-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_jojoba_oil',
    title: 'Good Bee Cold Pressed Jojoba Oil',
    subtitle: '100% Pure Golden Liquid Wax Ester • Sebum Mimetic',
    slug: 'good-bee-cold-pressed-jojoba-oil',
    sku: 'GB-CPO-JJB-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Acne & Blemishes', 'Barrier Repair', 'Dryness & Moisture Deficit'],
    price: 799,
    mrp: 950,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 44,
    lowStockThreshold: 10,
    badge: 'Non-Comedogenic',
    shortDescription: 'Golden cold-pressed jojoba oil structurally identical to human skin sebum for balanced hydration without clogging pores.',
    description: 'First-press golden Simmondsia chinensis wax ester oil. Universally compatible with acne-prone, combination, and sensitive skin—calming excess oil production while doubling as a silky essential oil carrier.',
    ingredients: [
      '100% Pure Cold-Pressed Golden Jojoba Oil'
    ],
    ritual: 'Apply 2–3 drops directly to damp skin, or mix with 1 drop of frankincense or geranium essential oil.',
    researchNotes: 'Long-chain liquid wax esters resist oxidation and closely match natural dermal sebum.',
    image: '/product_media/jojoba-oil.jpg',
    gallery: [
      '/product_media/jojoba-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_neem_oil',
    title: 'Good Bee Cold Pressed Neem Oil',
    subtitle: '100% Pure Azadirachta Indica Botanical Defense Oil',
    slug: 'good-bee-cold-pressed-neem-oil',
    sku: 'GB-CPO-NEM-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Acne & Blemishes', 'Hair Fall & Scalp', 'Barrier Repair'],
    price: 375,
    mrp: 450,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 58,
    lowStockThreshold: 14,
    badge: 'Clarifying Active',
    shortDescription: 'Unrefined cold-pressed neem kernel oil rich in azadirachtin for stubborn scalp flaking, blemishes, and antimicrobial skin care.',
    description: 'Cold-pressed from sun-dried Azadirachta indica kernels without heat degradation. A traditional Ayurvedic powerhouse for soothing itchy scalps, calming fungal skin irritation, and clarifying blemish-prone skin.',
    ingredients: [
      '100% Pure Cold-Pressed Neem Seed Oil'
    ],
    ritual: 'Dilute 1 part neem oil with 3 parts sesame, coconut, or almond oil and massage into scalp or target skin.',
    researchNotes: 'Low-temperature pressing keeps active azadirachtin and nimbin triterpenoids intact.',
    image: '/product_media/neem-oil.jpg',
    gallery: [
      '/product_media/neem-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_nirgundi_oil',
    title: 'Good Bee Cold Pressed Nirgundi (Vayili) Oil',
    subtitle: '100% Pure Vitex Negundo Herbal Joint & Muscle Oil',
    slug: 'good-bee-cold-pressed-nirgundi-oil',
    sku: 'GB-CPO-NIR-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Barrier Repair', 'Body & Muscle Tension', 'Body Care'],
    price: 499,
    mrp: 599,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 40,
    lowStockThreshold: 10,
    badge: 'Joint Comfort',
    shortDescription: 'Traditional cold-pressed Nirgundi (Vayili / Vitex negundo) oil revered in Ayurveda for soothing joint stiffness and body aches.',
    description: 'Prepared from fresh Nirgundi (Vayili) leaves and cold-pressed botanical carrier lipids. Deeply warming and calming when massaged into knees, lower back, and fatigued muscles.',
    ingredients: [
      '100% Pure Cold-Pressed Nirgundi (Vitex Negundo / Vayili) Oil'
    ],
    ritual: 'Warm a small quantity in palms and massage gently over stiff joints or sore muscles; follow with a warm compress.',
    researchNotes: 'Preserves natural vitexin flavonoids for targeted topical comfort.',
    image: '/product_media/nirgundi-oil.jpg',
    gallery: [
      '/product_media/nirgundi-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_walnut_oil',
    title: 'Good Bee Cold Pressed Walnut Oil',
    subtitle: '100% Pure Omega-3 Rich Brain & Skin Barrier Oil',
    slug: 'good-bee-cold-pressed-walnut-oil',
    sku: 'GB-CPO-WLN-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Youth & Radiance', 'Dryness & Moisture Deficit', 'Hair Fall & Scalp'],
    price: 699,
    mrp: 840,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 36,
    lowStockThreshold: 10,
    badge: 'Omega-Rich',
    shortDescription: 'Unrefined cold-pressed walnut kernel oil abundant in Omega-3 fatty acids and antioxidants for glowing skin and strong hair.',
    description: 'Extracted from sweet Juglans regia kernels at ambient temperature. Deeply replenishes depleted skin elasticity, softens fine dryness lines, and restores sheen to dry, brittle hair strands.',
    ingredients: [
      '100% Pure Cold-Pressed Walnut Kernel Oil'
    ],
    ritual: 'Apply a few drops onto damp skin at night or smooth sparingly through hair ends to tame frizz.',
    researchNotes: 'High alpha-linolenic acid (ALA) content supports natural dermal elasticity.',
    image: '/product_media/walnut-oil.jpg',
    gallery: [
      '/product_media/walnut-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_kalonji_oil',
    title: 'Good Bee Cold Pressed Kalonji Oil',
    subtitle: '100% Pure Nigella Sativa Black Seed Oil • Hair & Immunity',
    slug: 'good-bee-cold-pressed-kalonji-oil',
    sku: 'GB-CPO-KLN-100',
    category: 'Cold-Pressed Oils',
    concerns: ['Hair Fall & Scalp', 'Acne & Blemishes', 'Barrier Repair'],
    price: 599,
    mrp: 720,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 52,
    lowStockThreshold: 12,
    badge: 'Follicle Strength',
    shortDescription: 'Virgin cold-pressed black cumin (Kalonji / Nigella sativa) seed oil rich in thymoquinone to nourish thinning hair and calm scalp stress.',
    description: 'Single-press black seed oil obtained without heat or chemical refining. Naturally dense in thymoquinone, nigellone, and essential fatty acids that strengthen hair roots and soothe dry, irritated skin.',
    ingredients: [
      '100% Pure Cold-Pressed Kalonji (Nigella Sativa) Black Seed Oil'
    ],
    ritual: 'Massage gently into hair roots twice a week or blend with coconut/almond oil before washing.',
    researchNotes: 'First cold pressing preserves volatile thymoquinone actives.',
    image: '/product_media/kalonji-oil.jpg',
    gallery: [
      '/product_media/kalonji-oil.jpg'
    ]
  },

  // =====================================================================
  // 4. LIP & FACIAL CARE (3)
  // =====================================================================
  {
    id: 'gb_prod_pink_lip_balm',
    title: 'Good Bee Tinted Pink Moisturizing Lip Balm',
    subtitle: 'Enriched with Vitamin E, Almond & Virgin Coconut Oils',
    slug: 'good-bee-tinted-pink-moisturizing-lip-balm',
    sku: 'GB-LIP-TNK-5',
    category: 'Lip & Facial Care',
    concerns: ['Dryness & Moisture Deficit', 'Youth & Radiance', 'Lip Care', 'Dry & Chapped Lips'],
    price: 349,
    mrp: 425,
    volume: '5 g / 0.18 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 75,
    lowStockThreshold: 20,
    badge: 'Bestseller',
    shortDescription: '100% Natural origin moisturizing lip balm providing an effortless rosy pink tint, enriched with Vitamin E, almond, coconut, and sunflower oils.',
    description: 'Infused with cold-pressed sweet almond oil, virgin coconut oil, sunflower seed oil, natural Vitamin E, and unrefined beeswax. Deeply seals in moisture, prevents cracked lips, and gives a healthy dewy pink tint without synthetic dyes.',
    ingredients: [
      'Ethically Sourced Natural Beeswax',
      'Sweet Almond Oil',
      'Virgin Coconut Oil',
      'Cold-Pressed Sunflower Oil',
      'Natural Vitamin E (Tocopherol)',
      'Botanical Pink Tint Pigments'
    ],
    ritual: 'Glide evenly across lips throughout the day or layer before sleep for intensive overnight conditioning.',
    researchNotes: 'Natural beeswax creates a flexible, breathable moisture seal without petroleum occlusives.',
    image: '/product_media/tinted-pink-lip-balm-1.jpg',
    gallery: [
      '/product_media/tinted-pink-lip-balm-1.jpg',
      '/product_media/tinted-pink-lip-balm-2.jpeg'
    ]
  },
  {
    id: 'gb_prod_clear_lip_balm',
    title: 'Good Bee No-Tint Moisturizing Lip Balm',
    subtitle: 'Enriched with Vitamin E, Shea Butter & Pure Beeswax',
    slug: 'good-bee-no-tint-moisturizing-lip-balm',
    sku: 'GB-LIP-CLR-5',
    category: 'Lip & Facial Care',
    concerns: ['Dryness & Moisture Deficit', 'Barrier Repair', 'Lip Care', 'Dry & Chapped Lips'],
    price: 299,
    mrp: 375,
    volume: '5 g / 0.18 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 60,
    lowStockThreshold: 15,
    badge: 'Essential Care',
    shortDescription: 'Uncolored natural barrier conditioning balm for chapped, sensitive lips. Enriched with Vitamin E, almond oil, shea butter, and pure beeswax.',
    description: 'A pure, restorative balm with zero tint or synthetic fragrance. Repairs dry flaking lips using sweet almond oil, raw shea butter, virgin coconut oil, unrefined beeswax, and natural Vitamin E.',
    ingredients: [
      'Natural Bee Wax',
      'Raw Shea Butter',
      'Sweet Almond Oil',
      'Virgin Coconut Oil',
      'Tocopherol (Pure Vitamin E)'
    ],
    ritual: 'Apply liberally whenever lips feel dry or exposed to wind, sun, or air conditioning.',
    researchNotes: 'Hypoallergenic barrier formulation suitable for adults and children.',
    image: '/product_media/no-tint-lip-balm-1.jpg',
    gallery: [
      '/product_media/no-tint-lip-balm-1.jpg',
      '/product_media/no-tint-lip-balm-2.jpg'
    ]
  },
  {
    id: 'gb_prod_orange_lip_balm',
    title: 'Good Bee Tinted Orange Moisturizing Lip Balm',
    subtitle: 'Enriched with Vitamin E, Citrus Oil & Pure Beeswax',
    slug: 'good-bee-tinted-orange-moisturizing-lip-balm',
    sku: 'GB-LIP-ORG-5',
    category: 'Lip & Facial Care',
    concerns: ['Dryness & Moisture Deficit', 'Youth & Radiance', 'Lip Care', 'Dry & Chapped Lips'],
    price: 349,
    mrp: 425,
    volume: '5 g / 0.18 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 55,
    lowStockThreshold: 15,
    badge: 'Citrus Coral Tint',
    shortDescription: '100% Natural origin moisturizing lip balm imparting a warm sunlit coral-orange sheen with Vitamin E, almond oil, and raw beeswax.',
    description: 'Formulated with natural beeswax, cold-pressed sweet almond oil, virgin coconut oil, natural citrus essence, and Vitamin E. Softens dry lips while delivering a fresh, sheer sunlit coral-orange glow.',
    ingredients: [
      'Ethically Sourced Natural Beeswax',
      'Sweet Almond Oil',
      'Virgin Coconut Oil',
      'Cold-Pressed Sunflower Oil',
      'Natural Vitamin E',
      'Natural Plant & Mineral Coral Pigment'
    ],
    ritual: 'Swipe directly onto bare lips for a sheer sunlit tint and lasting moisture barrier.',
    researchNotes: 'Zero synthetic FD&C dyes, parabens, or petroleum waxes.',
    image: '/product_media/tinted-orange-lip-balm.jpeg',
    gallery: [
      '/product_media/tinted-orange-lip-balm.jpeg'
    ]
  },

  // =====================================================================
  // 5. BODY & FOOT CARE (2)
  // =====================================================================
  {
    id: 'gb_prod_lavender_apricot_body_butter',
    title: 'Good Bee Lavender & Apricot Body Butter',
    subtitle: 'Moisturizes 48 Hours • 100% Natural Intensive Skin Cream',
    slug: 'good-bee-lavender-apricot-body-butter',
    sku: 'GB-BDY-LAB-100',
    category: 'Body & Foot Care',
    concerns: ['Dryness & Moisture Deficit', 'Barrier Repair', 'Youth & Radiance', 'Body Care'],
    price: 699,
    mrp: 850,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 46,
    lowStockThreshold: 12,
    badge: '48H Moisture',
    shortDescription: 'Rich, whipped 100% natural body butter blending French lavender and cold-pressed apricot oil for 48-hour deep dermal moisture.',
    description: 'Crafted from unrefined shea butter, cold-pressed apricot kernel oil, sweet almond oil, natural beeswax, and steam-distilled lavender essential oil. Melts effortlessly into parched arms, elbows, and legs for velvety, non-sticky 48-hour comfort.',
    ingredients: [
      'Raw Unrefined Shea Butter',
      'Cold-Pressed Apricot Kernel Oil',
      'Sweet Almond Oil',
      'Natural Bee Wax',
      'Pure Steam-Distilled Lavender Essential Oil',
      'Natural Vitamin E'
    ],
    ritual: 'Warm a coin-sized dollop between palms after bathing and massage generously over damp skin.',
    researchNotes: 'Zero-heat whipping preserves natural phytosterols and skin-softening triglycerides.',
    image: '/product_media/lavender-apricot-body-butter-1.jpg',
    gallery: [
      '/product_media/lavender-apricot-body-butter-1.jpg',
      '/product_media/lavender-apricot-body-butter-2.jpg',
      '/product_media/lavender-apricot-body-butter-3.jpg'
    ]
  },
  {
    id: 'gb_prod_happy_feet_cream',
    title: 'Good Bee Happy Feet Anti-Crack Cream',
    subtitle: 'Turmeric Oil & Vitamin E Intensive Heel Repair Balm',
    slug: 'good-bee-happy-feet-anti-crack-cream',
    sku: 'GB-BDY-HFC-50',
    category: 'Body & Foot Care',
    concerns: ['Barrier Repair', 'Dryness & Moisture Deficit', 'Body Care'],
    price: 449,
    mrp: 549,
    volume: '50 g / 1.76 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 54,
    lowStockThreshold: 12,
    badge: 'Heel Repair',
    shortDescription: 'Restorative anti-crack foot balm enriched with Turmeric Oil, Vitamin E, Shea Butter, Bee Wax, Coconut, Castor, Almond, and Sunflower oils.',
    description: 'Intensive barrier-repair foot cream designed for dry, split, and rough heels. Combines antimicrobial turmeric oil with deeply emollient shea butter, castor oil, sweet almond oil, and natural beeswax to heal cracks overnight.',
    ingredients: [
      'Coconut Oil',
      'Castor Oil',
      'Shea Butter',
      'Vitamin E',
      'Almond Oil',
      'Bee Wax',
      'Sunflower Oil',
      'Turmeric Oil'
    ],
    ritual: 'Wash and dry feet before bed. Massage generously into heels and soles, then slip on cotton socks overnight.',
    researchNotes: 'Natural beeswax and castor ricinoleic acid form a breathable protective seal over dry fissures.',
    image: '/product_media/happy-feet-cream-1.jpg',
    gallery: [
      '/product_media/happy-feet-cream-1.jpg',
      '/product_media/happy-feet-cream-2.jpg',
      '/product_media/happy-feet-cream-3.jpg'
    ]
  },

  // =====================================================================
  // 6. BOTANICAL MISTS (2)
  // =====================================================================
  {
    id: 'gb_prod_rosemary_mist',
    title: 'Good Bee Rosemary Hydrosol Mist',
    subtitle: '100% Natural • No Added Chemicals (100 ml)',
    slug: 'good-bee-rosemary-hydrosol-mist',
    sku: 'GB-MST-RSM-100',
    category: 'Botanical Mists',
    concerns: ['Hair Fall & Scalp', 'Acne & Blemishes', 'Pigmentation & Tone'],
    price: 499,
    mrp: 599,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 45,
    lowStockThreshold: 12,
    badge: 'Pore Clarifying',
    shortDescription: 'Pure steam-distilled rosemary hydrosol with zero added chemicals. Clarifies dilated pores, refreshes scalp roots, and balances sebum.',
    description: '100% pure plant water captured during the hydro-distillation of fresh rosemary leaves. Naturally astringent, antimicrobial, and soothing for combination, acne-prone skin and dull scalp roots.',
    ingredients: [
      '100% Pure Steam-Distilled Rosmarinus Officinalis (Rosemary) Floral Water',
      'Zero Added Chemicals or Fragrances'
    ],
    ritual: 'Spritz directly onto clean face post-wash or spray onto scalp roots after shampooing.',
    researchNotes: 'Contains water-soluble plant flavonoids and rosmarinic compounds that absorb immediately.',
    image: '/product_media/rosemary-mist.jpg',
    gallery: [
      '/product_media/rosemary-mist.jpg'
    ]
  },
  {
    id: 'gb_prod_rose_mist',
    title: 'Good Bee Damask Rose Hydrosol Mist',
    subtitle: '100% Natural • No Added Chemicals (100 ml)',
    slug: 'good-bee-damask-rose-hydrosol-mist',
    sku: 'GB-MST-ROS-100',
    category: 'Botanical Mists',
    concerns: ['Dryness & Moisture Deficit', 'Barrier Repair', 'Youth & Radiance', 'Under-Eye & Screen Strain'],
    price: 549,
    mrp: 650,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 55,
    lowStockThreshold: 15,
    badge: 'Signature Dew',
    shortDescription: '100% Natural hydro-distilled indigenous Rose Mist with zero added chemicals. Instantly cools, hydrates, and tones skin.',
    description: 'Made from fresh desi Damask rose petals collected at dawn. Captures delicate water-soluble volatile rose essence to balance cutaneous pH, soothe sun sensitivity, and leave a petal-soft glow.',
    ingredients: [
      '100% Pure Steam-Distilled Rosa Damascena (Damask Rose) Petal Hydrosol',
      'Zero Preservatives or Artificial Fragrance'
    ],
    ritual: 'Close eyes and mist liberally across face and neck. Gently press with warm palms.',
    researchNotes: 'Single-distillate batch preserving natural geraniol molecules and cellular hydration index.',
    image: '/product_media/rose-mist.jpg',
    gallery: [
      '/product_media/rose-mist.jpg'
    ]
  },

  // =====================================================================
  // 7. HAIR & WELLNESS (3)
  // =====================================================================
  {
    id: 'gb_prod_hair_oil',
    title: 'Good Bee Brahmi & Neem Hair Oil',
    subtitle: '100% Natural with Rosemary Essential Oil (100 ml)',
    slug: 'good-bee-brahmi-neem-hair-oil',
    sku: 'GB-HAR-BRH-100',
    category: 'Hair & Wellness',
    concerns: ['Hair Fall & Scalp', 'Youth & Radiance', 'Acne & Blemishes'],
    price: 750,
    mrp: 890,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 50,
    lowStockThreshold: 12,
    badge: 'Scalp Vitality',
    shortDescription: '100% Natural intensive hair oil combining slow-infused Brahmi, Neem leaves, Hibiscus, and Rosemary essential oil.',
    description: 'Traditional slow-infusion oil formulated after herbal research. Nourishes scalp micro-circulation, reduces flaking and itchiness, strengthens roots, and supports thicker hair growth without mineral oils or silicones.',
    ingredients: [
      'Pure Cold-Pressed Sesame & Coconut Oil',
      'Brahmi (Bacopa Monnieri) Whole Herb',
      'Neem (Azadirachta Indica) Fresh Leaves',
      'Hibiscus Petals',
      'Amla & Fenugreek Infusion',
      'Rosemary (Rosmarinus Officinalis) Pure Essential Oil'
    ],
    ritual: 'Warm 1–2 tablespoons between palms. Part hair and massage deeply into roots for 10 minutes. Leave on for 1 hour or overnight before washing.',
    researchNotes: 'Slow botanical extraction retains heat-sensitive saponins and rosmarinic acid.',
    image: '/product_media/brahmi-neem-hair-oil.jpg',
    gallery: [
      '/product_media/brahmi-neem-hair-oil.jpg'
    ]
  },
  {
    id: 'gb_prod_pain_relief_rollon',
    title: 'Good Bee Pain Relief Active Roll-On Oil',
    subtitle: 'Herbal Roll-On for Headache, Back, Joint & Muscle Pain',
    slug: 'good-bee-pain-relief-active-roll-on-oil',
    sku: 'GB-ROL-PAN-10',
    category: 'Hair & Wellness',
    concerns: ['Barrier Repair', 'Body & Muscle Tension', 'Body Care'],
    price: 220,
    mrp: 260,
    volume: '10 ml / 0.34 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 60,
    lowStockThreshold: 15,
    badge: 'Targeted Relief',
    shortDescription: 'Fast-acting botanical roll-on oil for headaches, body pains, back, shoulder, muscle, joint, and knee pain. Portable and non-sticky.',
    description: 'Crafted with wintergreen, eucalyptus, camphor, ajwain, lemongrass, clove, and mint herbal extracts. The precision steel roll-on delivers targeted cooling-warming relief to temples, neck, back, and sore joints.',
    ingredients: [
      'Gandhapura (Wintergreen) Oil',
      'Nilgiri (Eucalyptus) Oil',
      'Pudina (Mint) Terpenes',
      'Kapoor (Camphor)',
      'Clove & Lemongrass Herbal Extracts',
      'Pure Sesame Carrier Base'
    ],
    ritual: 'Gently roll over temples, back of neck, shoulders, or stiff joints. Massage lightly with fingertips.',
    researchNotes: 'Natural methyl salicylate and menthol terpenes penetrate swiftly to ease muscular tension.',
    image: '/product_media/pain-relief-roll-on-1.jpg',
    gallery: [
      '/product_media/pain-relief-roll-on-1.jpg',
      '/product_media/pain-relief-roll-on-2.jpg',
      '/product_media/pain-relief-roll-on-3.jpg',
      '/product_media/pain-relief-roll-on-4.jpg'
    ]
  },
  {
    id: 'gb_prod_lice_guard_spray',
    title: 'Good Bee Natural Lice Guard Spray',
    subtitle: 'Non-Toxic Herbal Formula • Kills Lice & Eggs, Repels & Prevents',
    slug: 'good-bee-natural-lice-guard-spray',
    sku: 'GB-HAR-LCE-100',
    category: 'Hair & Wellness',
    concerns: ['Hair Fall & Scalp', 'Barrier Repair'],
    price: 399,
    mrp: 480,
    volume: '100 ml / 3.4 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 45,
    lowStockThreshold: 12,
    badge: 'Non-Toxic Kids Safe',
    shortDescription: 'Gentle, pesticide-free herbal spray with neem and botanical actives that kills lice and eggs while repelling re-infestation naturally.',
    description: 'Formulated without synthetic permethrin or harsh pesticides. Uses concentrated botanical neem, custard apple seed, and essential oil extracts to safely suffocate lice and loosen nits while keeping children’s scalps calm and protected.',
    ingredients: [
      'Cold-Pressed Neem Seed Extract',
      'Botanical Herbal Repellent Distillate',
      'Pure Tea Tree & Eucalyptus Oils',
      'Gentle Plant Hydrosol Base'
    ],
    ritual: 'Mist thoroughly onto dry hair and scalp, leave for 20–30 minutes, comb carefully with a fine nit comb, and rinse.',
    researchNotes: 'Zero neurotoxic synthetic insecticides; safe for family & school-going children.',
    image: '/product_media/natural-lice-guard-spray.jpg',
    gallery: [
      '/product_media/natural-lice-guard-spray.jpg'
    ]
  },

  // =====================================================================
  // 8. HERBAL POWDERS (11)
  // =====================================================================
  {
    id: 'gb_prod_abc_powder',
    title: 'Good Bee ABC Powder (Apple • Beetroot • Carrot)',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-abc-powder',
    sku: 'GB-PWD-ABC-100',
    category: 'Herbal Powders',
    concerns: ['Youth & Radiance', 'Pigmentation & Tone'],
    price: 349,
    mrp: 425,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 60,
    lowStockThreshold: 15,
    badge: 'Daily Glow Blend',
    shortDescription: '100% pure dehydrated Apple, Beetroot, and Carrot blend packed with beta-carotene, iron, and natural skin-brightening phytonutrients.',
    description: 'Low-temperature air-dried and stone-milled Apple, Beetroot, and Carrot powder preserving vibrant natural pigments, dietary fiber, and antioxidants. Ideal for morning wellness smoothies or brightening DIY herbal face masks.',
    ingredients: [
      'Dehydrated Whole Apple Powder',
      'Dehydrated Beetroot Powder',
      'Dehydrated Carrot Powder'
    ],
    ritual: 'Stir 1 teaspoon into warm water, buttermilk, or smoothies daily, or mix with rose mist as a glowing facial pack.',
    researchNotes: 'Shade & low-heat dehydration preserves betalains, polyphenols, and provitamin A.',
    image: '/product_media/abc-powder.jpg',
    gallery: [
      '/product_media/abc-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_amla_powder',
    title: 'Good Bee Amla Powder',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-amla-powder',
    sku: 'GB-PWD-AML-100',
    category: 'Herbal Powders',
    concerns: ['Hair Fall & Scalp', 'Youth & Radiance', 'Pigmentation & Tone'],
    price: 249,
    mrp: 299,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 70,
    lowStockThreshold: 15,
    badge: 'Vitamin C Rich',
    shortDescription: '100% natural sun-cured Indian Gooseberry (Amla) powder rich in Vitamin C for hair root density, skin brightening, and immunity.',
    description: 'Micro-milled deseeded Phyllanthus emblica fruit harvested from sustainable orchards. Delivers natural tannins and ascorbic acid to strengthen hair follicles, prevent premature greying, and revitalize dull skin.',
    ingredients: [
      '100% Pure Sun-Dried Indian Gooseberry (Amla) Fruit Powder'
    ],
    ritual: 'Mix 1–2 tablespoons with warm water or henna for a hair-strengthening scalp mask, or take ½ teaspoon in warm water.',
    researchNotes: 'Low-temperature milling retains natural ellagitannins and bioavailable Vitamin C.',
    image: '/product_media/amla-powder.jpg',
    gallery: [
      '/product_media/amla-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_apple_powder',
    title: 'Good Bee Apple Powder',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-apple-powder',
    sku: 'GB-PWD-APL-100',
    category: 'Herbal Powders',
    concerns: ['Youth & Radiance', 'Dryness & Moisture Deficit'],
    price: 299,
    mrp: 360,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 48,
    lowStockThreshold: 12,
    badge: 'Polyphenol Rich',
    shortDescription: 'Pure dehydrated orchard apple powder abundant in malic acid, pectin, and antioxidants for wellness drinks and gentle fruit masks.',
    description: 'Crafted from crisp orchard apples gently dehydrated at low temperatures with zero added sugar or maltodextrin fillers. Supports gentle cellular exfoliation in skincare packs and wholesome daily nutrition.',
    ingredients: [
      '100% Pure Dehydrated Apple Fruit Powder'
    ],
    ritual: 'Blend 1 teaspoon into milk, porridge, or smoothies, or combine with honey for a soothing fruit mask.',
    researchNotes: 'Zero anti-caking chemicals, artificial sweeteners, or sulfites.',
    image: '/product_media/apple-powder.jpg',
    gallery: [
      '/product_media/apple-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_beetroot_powder',
    title: 'Good Bee Beetroot Powder',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-beetroot-powder',
    sku: 'GB-PWD-BTR-100',
    category: 'Herbal Powders',
    concerns: ['Pigmentation & Tone', 'Youth & Radiance'],
    price: 275,
    mrp: 330,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 65,
    lowStockThreshold: 15,
    badge: 'Rosy Glow',
    shortDescription: 'Vibrant 100% pure dehydrated beetroot powder loaded with natural nitrates and betalains for rosy skin glow and stamina.',
    description: 'Finely milled from fresh farm-harvested Beta vulgaris roots. Adds a natural rosy tint to DIY ubtan masks, lip scrubs, and pre-workout hydration drinks without synthetic food coloring.',
    ingredients: [
      '100% Pure Dehydrated Beetroot Powder'
    ],
    ritual: 'Mix 1 teaspoon in water or juice daily, or blend with rose mist and curd for a 10-minute radiance face pack.',
    researchNotes: 'Low-heat dehydration locks in ruby betalain antioxidants.',
    image: '/product_media/beetroot-powder.jpg',
    gallery: [
      '/product_media/beetroot-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_carrot_powder',
    title: 'Good Bee Carrot Powder',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-carrot-powder',
    sku: 'GB-PWD-CRT-100',
    category: 'Herbal Powders',
    concerns: ['Youth & Radiance', 'Pigmentation & Tone', 'Dryness & Moisture Deficit'],
    price: 275,
    mrp: 330,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 52,
    lowStockThreshold: 12,
    badge: 'Beta-Carotene',
    shortDescription: 'Pure farm-sourced dehydrated carrot powder rich in beta-carotene and Vitamin A precursors for skin vitality and clear tone.',
    description: 'Gently dried Daucus carota root powder preserving bright natural carotenoids and sweet earthy flavor. Ideal for nourishing soups, juices, or brightening botanical skincare packs.',
    ingredients: [
      '100% Pure Dehydrated Carrot Root Powder'
    ],
    ritual: 'Stir 1 teaspoon into warm milk, smoothies, or herbal face masks.',
    researchNotes: 'Protected from UV bleaching during drying to retain carotenoid potency.',
    image: '/product_media/carrot-powder.jpg',
    gallery: [
      '/product_media/carrot-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_henna_powder',
    title: 'Good Bee Henna Powder',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-henna-powder',
    sku: 'GB-PWD-HNA-100',
    category: 'Herbal Powders',
    concerns: ['Hair Fall & Scalp'],
    price: 225,
    mrp: 275,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 75,
    lowStockThreshold: 15,
    badge: 'Triple-Sifted Leaf',
    shortDescription: 'Triple-sifted 100% pure Rajasthani Lawsonia inermis henna leaf powder for natural conditioning, cooling scalp comfort, and rich color.',
    description: 'Finely ground pure green henna leaves free from PPD, ammonia, metallic salts, or synthetic dyes. Naturally coats hair shafts to boost shine, tame scalp heat, and impart rich copper-burgundy tones.',
    ingredients: [
      '100% Pure Triple-Sifted Lawsonia Inermis (Henna) Leaf Powder'
    ],
    ritual: 'Soak in warm tea or amla water in an iron/ceramic bowl for 4–6 hours. Apply evenly to hair, leave 1–2 hours, and rinse.',
    researchNotes: '100% chemical-free botanical leaf powder with zero PPD.',
    image: '/product_media/henna-powder.jpg',
    gallery: [
      '/product_media/henna-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_mango_powder',
    title: 'Good Bee Mango Powder',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-mango-powder',
    sku: 'GB-PWD-MNG-100',
    category: 'Herbal Powders',
    concerns: ['Youth & Radiance', 'Pigmentation & Tone'],
    price: 299,
    mrp: 360,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 46,
    lowStockThreshold: 12,
    badge: 'Enzyme Brightening',
    shortDescription: 'Pure dehydrated tropical mango powder rich in natural fruit enzymes, Vitamin C, and golden polyphenols.',
    description: 'Made from ripe orchard-picked mangoes gently dehydrated into a fragrant golden powder without preservatives or sugar. Adds natural tropical nutrition to smoothies and gentle brightening power to fruit masks.',
    ingredients: [
      '100% Pure Dehydrated Mango Fruit Powder'
    ],
    ritual: 'Blend 1–2 teaspoons into chilled milk, yogurt, or smoothies, or combine with honey as a fruit glow pack.',
    researchNotes: 'Preserves natural mangiferin antioxidants and fruit enzymes.',
    image: '/product_media/mango-powder.jpg',
    gallery: [
      '/product_media/mango-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_moringa_powder',
    title: 'Good Bee Moringa Powder',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-moringa-powder',
    sku: 'GB-PWD-MRG-100',
    category: 'Herbal Powders',
    concerns: ['Youth & Radiance', 'Acne & Blemishes', 'Hair Fall & Scalp'],
    price: 260,
    mrp: 320,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 68,
    lowStockThreshold: 15,
    badge: 'Superfood Leaf',
    shortDescription: 'Shade-dried 100% pure Moringa oleifera leaf powder bursting with chlorophyll, plant protein, and detoxifying antioxidants.',
    description: 'Harvested from fresh organic drumstick (Moringa) leaves and shade-dried to preserve vivid emerald chlorophyll, iron, calcium, and zeatin. Supports daily cellular energy or purifying detox face packs.',
    ingredients: [
      '100% Pure Shade-Dried Moringa Oleifera Leaf Powder'
    ],
    ritual: 'Stir ½–1 teaspoon into warm lemon water, herbal tea, or smoothies each morning.',
    researchNotes: 'Shade drying protects heat-labile chlorophyll and amino acids.',
    image: '/product_media/moringa-powder.jpg',
    gallery: [
      '/product_media/moringa-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_soapnut_powder',
    title: 'Good Bee Soapnut Powder',
    subtitle: 'Pure • Natural • Herbal • Reetha Hair Cleanser (100 g)',
    slug: 'good-bee-soapnut-powder',
    sku: 'GB-PWD-SPN-100',
    category: 'Herbal Powders',
    concerns: ['Hair Fall & Scalp', 'Barrier Repair'],
    price: 240,
    mrp: 290,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 62,
    lowStockThreshold: 15,
    badge: 'SLS-Free Wash',
    shortDescription: '100% pure deseeded Reetha (Soapnut) shell powder with natural saponins for chemical-free hair cleansing and voluminous shine.',
    description: 'Traditional Ayurvedic hair wash milled from sun-dried Sapindus mukorossi shells. Produces a mild natural lather that removes excess scalp oil and dandruff without harsh sulfates or stripping natural hair lipids.',
    ingredients: [
      '100% Pure Deseeded Sapindus Mukorossi (Reetha / Soapnut) Powder'
    ],
    ritual: 'Boil or soak 2 tablespoons in water (optionally with Amla powder), strain or massage paste gently into wet scalp, and rinse.',
    researchNotes: 'Natural botanical saponins cleanse softly at skin-friendly pH.',
    image: '/product_media/soapnut-powder.jpg',
    gallery: [
      '/product_media/soapnut-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_wheat_grass_powder',
    title: 'Good Bee Wheat Grass Powder',
    subtitle: 'Pure • Natural • Herbal • Young Shoot Chlorophyll (100 g)',
    slug: 'good-bee-wheat-grass-powder',
    sku: 'GB-PWD-WGR-100',
    category: 'Herbal Powders',
    concerns: ['Youth & Radiance', 'Acne & Blemishes'],
    price: 325,
    mrp: 390,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 50,
    lowStockThreshold: 12,
    badge: 'Chlorophyll Detox',
    shortDescription: '100% pure young-harvested Triticum aestivum wheat grass powder rich in natural chlorophyll, enzymes, and alkaline minerals.',
    description: 'Harvested at the peak jointing stage for maximum phytonutrient density and gently cold-dehydrated. Helps purify the system from within and clarify skin radiance naturally.',
    ingredients: [
      '100% Pure Cold-Dehydrated Young Wheat Grass Powder'
    ],
    ritual: 'Whisk 1 teaspoon into a glass of room-temperature water on an empty stomach each morning.',
    researchNotes: 'Cold dehydration preserves active superoxide dismutase (SOD) enzymes and chlorophyll.',
    image: '/product_media/wheat-grass-powder.jpg',
    gallery: [
      '/product_media/wheat-grass-powder.jpg'
    ]
  },
  {
    id: 'gb_prod_ginger_garlic_powder',
    title: 'Good Bee Ginger & Garlic Powder',
    subtitle: 'Pure • Natural • Herbal • Farmers Sourced (100 g)',
    slug: 'good-bee-ginger-garlic-powder',
    sku: 'GB-PWD-GGR-100',
    category: 'Herbal Powders',
    concerns: ['Barrier Repair'],
    price: 285,
    mrp: 340,
    volume: '100 g / 3.5 oz.',
    rating: null,
    reviewsCount: 0,
    stock: 55,
    lowStockThreshold: 12,
    badge: 'Pure Culinary & Wellness',
    shortDescription: '100% pure dehydrated farm-sourced ginger and garlic powder with zero fillers, preservatives, or artificial flavor.',
    description: 'Aromatic blend of sun-dried heirloom ginger rhizomes and crisp garlic cloves finely milled to preserve natural gingerols and allicin warmth. Ideal for daily immunity broths, teas, and wholesome home cooking.',
    ingredients: [
      'Pure Dehydrated Ginger Rhizome Powder',
      'Pure Dehydrated Garlic Clove Powder'
    ],
    ritual: 'Add ½ teaspoon to warm herbal infusions, soups, or daily culinary preparations.',
    researchNotes: '100% single-origin botanical roots with zero anti-caking agents.',
    image: '/product_media/ginger-garlic-powder.jpg',
    gallery: [
      '/product_media/ginger-garlic-powder.jpg'
    ]
  },

  // =====================================================================
  // 9. HERBAL DRINKS & NUTRITION (5)
  // =====================================================================
  {
    id: 'gb_prod_seetal_dhara',
    title: 'Good Bee Seetal Dhara Wood Apple Syrup',
    subtitle: 'Natural Wood Apple Fruit Extract & Herbs Concentrate (750 ml)',
    slug: 'good-bee-seetal-dhara-wood-apple-syrup',
    sku: 'GB-DRK-STD-750',
    category: 'Herbal Drinks & Nutrition',
    concerns: ['Dryness & Moisture Deficit', 'Youth & Radiance'],
    price: 349,
    mrp: 420,
    volume: '750 ml / 25.3 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 45,
    lowStockThreshold: 10,
    badge: 'Cooling Concentrate',
    shortDescription: 'Traditional Seetal Dhara natural wood apple (Bael) fruit extract and cooling herbs concentrated syrup. Dilute 1:4 with water or soda.',
    description: 'Slow-brewed botanical cooling concentrate made from ripe wood apple (Bael) pulp, tulsi, ginger, and traditional digestive herbs. Naturally cools body heat, soothes digestion, and restores summer hydration.',
    ingredients: [
      'Natural Wood Apple (Bael) Fruit Extract',
      'Tulsi & Cooling Botanical Herbs',
      'Natural Ginger Infusion',
      'Unrefined Cane Concentrate'
    ],
    ritual: 'Mix 1 part Seetal Dhara concentrate with 4 parts chilled water or sparkling soda. Stir and serve over ice.',
    researchNotes: 'Prepared from whole fruit botanical decoction with zero artificial colors.',
    image: '/product_media/seetal-dhara-syrup.jpg',
    gallery: [
      '/product_media/seetal-dhara-syrup.jpg'
    ]
  },
  {
    id: 'gb_prod_seethala_amrutham',
    title: 'Good Bee Seethala Amrutham 7 Herbs Drink',
    subtitle: 'Natural 7 Herbs Concentrated Syrup • Add 1:4 Water or Soda',
    slug: 'good-bee-seethala-amrutham-7-herbs-drink',
    sku: 'GB-DRK-STA-750',
    category: 'Herbal Drinks & Nutrition',
    concerns: ['Youth & Radiance', 'Barrier Repair'],
    price: 349,
    mrp: 420,
    volume: '750 ml / 25.3 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 48,
    lowStockThreshold: 10,
    badge: '7-Herb Elixir',
    shortDescription: 'Authentic Telugu heritage Seethala Amrutham concentrated drink crafted from 7 cooling roots and botanicals including Nannari & Vetiver.',
    description: 'A traditional 7-herb botanical concentrate combining cooling Nannari (Sarsaparilla) roots, Vetiver (Khus), licorice, coriander, cardamom, and soothing herbs. Purifies internal heat and refreshes naturally when diluted 1:4.',
    ingredients: [
      'Nannari (Sarsaparilla) Root Extract',
      'Vetiver (Khus) Cooling Roots',
      'Licorice & Coriander Botanicals',
      '7-Herb Traditional Decoction'
    ],
    ritual: 'Dilute 1 part concentrate with 4 parts chilled water or soda and a squeeze of fresh lime.',
    researchNotes: 'Slow root decoction preserves aromatic root glycosides and cooling properties.',
    image: '/product_media/seethala-amrutham-1.jpg',
    gallery: [
      '/product_media/seethala-amrutham-1.jpg',
      '/product_media/seethala-amrutham-2.jpg'
    ]
  },
  {
    id: 'gb_prod_seethala_sudha_cumin',
    title: 'Good Bee Seethala Sudha Spiced Cumin Syrup',
    subtitle: 'Traditional Jeera Botanical Concentrate • Add 1:4 Water or Soda',
    slug: 'good-bee-seethala-sudha-spiced-cumin-syrup',
    sku: 'GB-DRK-STC-750',
    category: 'Herbal Drinks & Nutrition',
    concerns: ['Dryness & Moisture Deficit'],
    price: 329,
    mrp: 399,
    volume: '750 ml / 25.3 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 44,
    lowStockThreshold: 10,
    badge: 'Digestive Cooler',
    shortDescription: 'Refreshing Seethala Sudha spiced cumin (Jeelakarra) herbal concentrate for post-meal digestion, cooling, and electrolyte balance.',
    description: 'Crafted from slow-roasted aromatic cumin seeds, lemon zest, and cooling botanical herbs. Delivers crisp, savory-sweet refreshment that settles digestion and restores vitality in warm weather.',
    ingredients: [
      'Roasted Cumin (Jeelakarra) Seed Extract',
      'Natural Lemon & Mint Botanicals',
      'Digestive Herbal Blend'
    ],
    ritual: 'Mix 1 part concentrate with 4 parts chilled water or soda; garnish with fresh mint leaves.',
    researchNotes: 'Preserves volatile cuminaldehyde digestive terpenes naturally.',
    image: '/product_media/seethala-sudha-cumin-syrup.jpg',
    gallery: [
      '/product_media/seethala-sudha-cumin-syrup.jpg'
    ]
  },
  {
    id: 'gb_prod_bilona_ghee',
    title: 'Good Bee Pure Bilona A2 Cow Ghee',
    subtitle: 'Traditional Hand-Churned Golden Clarified Butter (500 ml)',
    slug: 'good-bee-pure-bilona-a2-cow-ghee',
    sku: 'GB-NUT-GHE-500',
    category: 'Herbal Drinks & Nutrition',
    concerns: ['Dryness & Moisture Deficit', 'Barrier Repair', 'Youth & Radiance'],
    price: 1150,
    mrp: 1350,
    volume: '500 ml / 16.9 fl. oz.',
    rating: null,
    reviewsCount: 0,
    stock: 30,
    lowStockThreshold: 8,
    badge: 'Artisanal Bilona',
    shortDescription: 'Pure golden Bilona ghee churned from cultured A2 curd in small earthen-pot batches for inner cellular nourishment and lip/skin rituals.',
    description: 'Prepared strictly via the ancient wooden-churn Bilona method from cultured curd rather than industrial cream. Rich in conjugated linoleic acid (CLA), butyrate, and fat-soluble Vitamins A, D, E, and K for holistic vitality.',
    ingredients: [
      '100% Pure Cultured A2 Cow Milk Bilona Ghee'
    ],
    ritual: 'Enjoy 1 teaspoon with warm meals or morning milk, or apply a tiny drop as an ancestral lip and under-eye salve.',
    researchNotes: 'Slow clay-pot simmering preserves granular aroma and omega lipid integrity.',
    image: '/product_media/pure-bilona-ghee.jpg',
    gallery: [
      '/product_media/pure-bilona-ghee.jpg'
    ]
  },
  {
    id: 'gb_prod_spirulina_capsules',
    title: 'Good Bee Organic Spirulina Capsules',
    subtitle: 'Premium Grade • 60 Vegan Capsules (1000 mg/capsule)',
    slug: 'good-bee-organic-spirulina-capsules',
    sku: 'GB-NUT-SPR-60',
    category: 'Herbal Drinks & Nutrition',
    concerns: ['Youth & Radiance', 'Hair Fall & Scalp'],
    price: 699,
    mrp: 850,
    volume: '60 Vegan Capsules (1000 mg)',
    rating: null,
    reviewsCount: 0,
    stock: 48,
    lowStockThreshold: 12,
    badge: '100% Organic',
    shortDescription: 'Spray-dried 100% organic Spirulina vegan capsules (1000 mg) rich in phycocyanin antioxidants, iron, and plant protein for energy & glow.',
    description: 'Premium-grade 100% organic Spirulina microalgae gently spray-dried with 0% anti-caking agents or synthetic stabilizers. Delivers 60 vegan capsules (1000 mg each) to support daily immunity, hair nourishment, and cellular vitality.',
    ingredients: [
      '100% Organic Spray-Dried Arthrospira Platensis (Spirulina) 1000 mg',
      '100% Plant-Derived Vegan Capsule Shell',
      '0% Anti-Caking Agents & Stabilizers'
    ],
    ritual: 'Take 1–2 vegan capsules daily with water after meals, or as advised by your wellness practitioner.',
    researchNotes: 'Tested free of microcystins and heavy metals; zero synthetic binders.',
    image: '/product_media/spirulina-capsules.jpg',
    gallery: [
      '/product_media/spirulina-capsules.jpg'
    ]
  }
];

export const PRODUCT_CATEGORIES = [
  'All',
  'Cold Processed Soaps',
  'Pure Essential Oils',
  'Cold-Pressed Oils',
  'Lip & Facial Care',
  'Body & Foot Care',
  'Botanical Mists',
  'Hair & Wellness',
  'Herbal Powders',
  'Herbal Drinks & Nutrition'
];

export const CRAFT_TAG_BY_CATEGORY = {
  'Cold Processed Soaps': '6-Week Cold Cured • Beeswax',
  'Pure Essential Oils': 'Steam-Distilled • Single Origin',
  'Cold-Pressed Oils': 'Wooden-Ghani Cold Pressed • Unrefined',
  'Botanical Mists': 'Pure Hydro-Distillate • Zero Alcohol',
  'Lip & Facial Care': 'Raw Beeswax • Cold-Pressed Oils',
  'Body & Foot Care': 'Raw Shea & Beeswax • Deep Barrier Care',
  'Hair & Wellness': 'Slow Botanical Infusion',
  'Herbal Powders': 'Farmers Sourced • Shade Dried',
  'Herbal Drinks & Nutrition': 'Small-Batch Botanical Concentrate'
};

export const PRESET_MEDIA_LIBRARY = INITIAL_PRODUCTS.flatMap((p) =>
  (p.gallery && p.gallery.length > 0 ? p.gallery : [p.image]).map((url, idx) => ({
    label: p.gallery && p.gallery.length > 1 ? `${p.title} (${idx + 1})` : p.title,
    url,
    category: p.category
  }))
);
