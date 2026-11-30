export const CONCERNS_DATA = [
  // 1. Flash Deals
  {
    id: 'flash-deals',
    label: 'Flash Deals',
    title: 'Flash Deals & Limited Botanical Editions',
    tagline: 'Up to 40% OFF on Clinically Proven Pure Formulations',
    badge: '40% OFF',
    isPromo: true,
    image: '/product_media/donkey-milk-soap.jpg',
    editorialBanner: {
      whisperTopic: "Season's Whisper:",
      whisperSubtitle: 'Dry Winter Skin, High Prices & Compromised Care',
      replyTopic: 'Fresh Botanical Replies:',
      replySubtitle: 'Flat 40% OFF on 100% Pure Plant Formulations',
      image: '/product_media/lavender-apricot-body-butter-1.jpg'
    },
    ritualHeadline: 'Flash Deals: Handpicked Bestsellers at Unbeatable Value',
    productIds: [
      'gb_prod_frankincense',
      'gb_prod_geranium',
      'gb_prod_rosemary_oil',
      'gb_prod_donkey_milk_soap',
      'gb_prod_pink_lip_balm',
      'gb_prod_rose_mist',
      'gb_prod_clear_skin_soap',
      'gb_prod_hair_oil',
      'gb_prod_lavender_apricot_body_butter',
      'gb_prod_happy_feet_cream',
      'gb_prod_almond_oil',
      'gb_prod_abc_powder'
    ],
    subPills: [
      { id: 'all', label: 'All Deals (12)' },
      { id: 'under-500', label: 'Under ₹500', productIds: ['gb_prod_clear_skin_soap', 'gb_prod_pink_lip_balm', 'gb_prod_donkey_milk_soap', 'gb_prod_happy_feet_cream', 'gb_prod_abc_powder'] },
      { id: 'essential-oils', label: 'Pure Oils', productIds: ['gb_prod_frankincense', 'gb_prod_geranium', 'gb_prod_rosemary_oil', 'gb_prod_almond_oil'] },
      { id: 'hair-face', label: 'Body, Hair & Mists', productIds: ['gb_prod_hair_oil', 'gb_prod_rose_mist', 'gb_prod_lavender_apricot_body_butter'] }
    ],
    ritual: {
      headline: 'Flash Deal Pairing Guide',
      step1: 'Select cold-cured botanical bar for active cellular cleansing.',
      step2: 'Mist steam-distilled hydrosol to replenish water reserves.',
      step3: 'Seal with 2 drops of unadulterated plant oil or body butter for all-day barrier defense.'
    }
  },

  // 2. Hair Care
  {
    id: 'hair-care',
    label: 'Hair Care',
    title: 'Botanical Hair & Scalp Therapy',
    tagline: 'Targeted Follicle Stimulation, Root Strengthening & Pure Scalp Tonics',
    image: '/product_media/brahmi-neem-hair-oil.jpg',
    editorialBanner: {
      whisperTopic: "Hair's Whisper:",
      whisperSubtitle: 'Excessive Hairfall, Weak Roots & Scalp Flaking',
      replyTopic: 'Pure Plant Replies:',
      replySubtitle: 'Nilgiri Rosemary, Slow-Cooked Brahmi, Kalonji & Reetha Strength',
      image: '/product_media/rosemary-essential-oil.jpg'
    },
    ritualHeadline: 'Your Routine for Strong Roots & Zero Hair Fall',
    productIds: [
      'gb_prod_hair_oil',
      'gb_prod_rosemary_mist',
      'gb_prod_rosemary_oil',
      'gb_prod_lice_guard_spray',
      'gb_prod_kalonji_oil',
      'gb_prod_castor_oil',
      'gb_prod_amla_powder',
      'gb_prod_henna_powder',
      'gb_prod_soapnut_powder'
    ],
    subPills: [
      { id: 'all', label: 'All Hair Care (9)' },
      { id: 'hair-oils', label: 'Hair & Carrier Oils', productIds: ['gb_prod_hair_oil', 'gb_prod_kalonji_oil', 'gb_prod_castor_oil', 'gb_prod_rosemary_oil'] },
      { id: 'mists-sprays', label: 'Mists & Lice Guard', productIds: ['gb_prod_rosemary_mist', 'gb_prod_lice_guard_spray'] },
      { id: 'hair-powders', label: 'Amla, Henna & Reetha', productIds: ['gb_prod_amla_powder', 'gb_prod_henna_powder', 'gb_prod_soapnut_powder'] }
    ],
    ritual: {
      headline: 'Hair & Scalp Density Ritual',
      step1: 'Warm 2 tablespoons of Brahmi & Neem Hair Oil or Kalonji Oil between palms.',
      step2: 'Part hair and massage deeply into roots for 10 minutes; cleanse naturally with Soapnut (Reetha) Powder.',
      step3: 'Post-wash, spritz Rosemary Hydrosol directly onto scalp roots to stimulate micro-circulation.'
    }
  },

  // 3. Face Care
  {
    id: 'face-care',
    label: 'Face Care',
    title: 'Pure Botanical Facial Care & Ubtan Bars',
    tagline: 'Steam Distillates, Micro-Exfoliating Herbal Bars & Cold-Pressed Facial Oils',
    image: '/product_media/clear-skin-soap-1.jpg',
    editorialBanner: {
      whisperTopic: "Skin's Whisper:",
      whisperSubtitle: 'Acne Breakouts, Red Flare-Ups & Clogged Pores',
      replyTopic: 'Fresh Botanicals Reply:',
      replySubtitle: 'Cold Neem Leaves, Damask Rose Water & Pure Herbal Clarity',
      image: '/product_media/rose-mist.jpg'
    },
    ritualHeadline: 'Your Daily Botanical Facial Routine for Luminous Clarity',
    productIds: [
      'gb_prod_clear_skin_soap',
      'gb_prod_turmeric_soap',
      'gb_prod_rose_mist',
      'gb_prod_geranium',
      'gb_prod_lemongrass',
      'gb_prod_turmeric_oil',
      'gb_prod_sunnipindi_soap',
      'gb_prod_charcoal_soap',
      'gb_prod_jojoba_oil',
      'gb_prod_almond_oil',
      'gb_prod_apricot_oil'
    ],
    subPills: [
      { id: 'all', label: 'All Face Care (11)' },
      { id: 'cleansers', label: 'Clarifying Face Bars', productIds: ['gb_prod_clear_skin_soap', 'gb_prod_turmeric_soap', 'gb_prod_charcoal_soap', 'gb_prod_sunnipindi_soap'] },
      { id: 'hydrosol', label: 'Damask Rose Facial Mist', productIds: ['gb_prod_rose_mist'] },
      { id: 'pure-oils', label: 'Facial & Essential Oils', productIds: ['gb_prod_geranium', 'gb_prod_lemongrass', 'gb_prod_turmeric_oil', 'gb_prod_jojoba_oil', 'gb_prod_almond_oil', 'gb_prod_apricot_oil'] }
    ],
    ritual: {
      headline: 'Radiant Facial Clarifying Ritual',
      step1: 'Cleanse with Clear Skin Neem & Eucalyptus Bar for 60 seconds with lukewarm water.',
      step2: 'Hold Damask Rose Hydrosol 6 inches away; mist liberally across face and neck.',
      step3: 'Press 2 drops of Jojoba, Apricot, or Geranium floral oil into damp dermal pores.'
    }
  },

  // 4. Lip Care
  {
    id: 'lip-care',
    label: 'Lip Care',
    title: 'Natural Beeswax Lip Care & Dewy Tints',
    tagline: 'Soothe AC Dehydration, Dry Chapped Skin & Uneven Lip Tone',
    image: '/product_media/tinted-pink-lip-balm-1.jpg',
    editorialBanner: {
      whisperTopic: "Lip's Whisper:",
      whisperSubtitle: 'Chapped, Peeling & Matte-Lipstick Dehydration',
      replyTopic: 'Pure Beeswax Replies:',
      replySubtitle: 'Raw Beeswax, Vitamin E, Pink & Coral Tints & Moisture Seal',
      image: '/product_media/tinted-orange-lip-balm.jpeg'
    },
    ritualHeadline: 'Your 24-Hour Regimen for Soft, Naturally Rosy Lips',
    productIds: [
      'gb_prod_pink_lip_balm',
      'gb_prod_clear_lip_balm',
      'gb_prod_orange_lip_balm',
      'gb_prod_rose_mist',
      'gb_prod_bilona_ghee'
    ],
    subPills: [
      { id: 'all', label: 'All Lip Care (5)' },
      { id: 'tinted-pink', label: 'Tinted Pink Balm', productIds: ['gb_prod_pink_lip_balm'] },
      { id: 'tinted-orange', label: 'Tinted Orange Balm', productIds: ['gb_prod_orange_lip_balm'] },
      { id: 'clear', label: 'No-Tint Balm', productIds: ['gb_prod_clear_lip_balm', 'gb_prod_bilona_ghee'] },
      { id: 'hydrating-mist', label: 'Damask Rose Refresh Mist', productIds: ['gb_prod_rose_mist'] }
    ],
    ritual: {
      headline: 'Lip Nourishment & Barrier Ritual',
      step1: 'Buff lips gently with a warm damp cloth after morning shower.',
      step2: 'Glide Tinted Pink or Tinted Orange Balm for a breathable moisture seal with natural flush.',
      step3: 'Apply a generous coat of No-Tint Balm before sleep for intensive overnight conditioning.'
    }
  },

  // 5. Body & Foot Care
  {
    id: 'body-soaps',
    label: 'Body & Soaps',
    title: 'Cold Processed Soaps, Body Butter & Foot Repair',
    tagline: '6-Week Cold-Cured Bars, 48H Whipped Body Butter & Anti-Crack Heel Cream',
    image: '/product_media/coffee-soap.jpg',
    editorialBanner: {
      whisperTopic: "Body's Whisper:",
      whisperSubtitle: 'Chemical Stripping, Cracked Heels & Compromised Barrier',
      replyTopic: 'Cold-Cured Replies:',
      replySubtitle: 'Donkey & Goat Milk Bars, Lavender Body Butter & Happy Feet Cream',
      image: '/product_media/happy-feet-cream-1.jpg'
    },
    ritualHeadline: 'Heritage Bathing Bars & Intensive Body Repair',
    productIds: [
      'gb_prod_donkey_milk_soap',
      'gb_prod_goat_milk_soap',
      'gb_prod_clear_skin_soap',
      'gb_prod_coffee_soap',
      'gb_prod_baby_soap',
      'gb_prod_turmeric_soap',
      'gb_prod_charcoal_soap',
      'gb_prod_sunnipindi_soap',
      'gb_prod_lavender_apricot_body_butter',
      'gb_prod_happy_feet_cream',
      'gb_prod_pain_relief_rollon',
      'gb_prod_nirgundi_oil'
    ],
    subPills: [
      { id: 'all', label: 'All Body & Soaps (12)' },
      { id: 'milk-bars', label: 'Donkey, Goat & Baby Milk', productIds: ['gb_prod_donkey_milk_soap', 'gb_prod_goat_milk_soap', 'gb_prod_baby_soap'] },
      { id: 'herbal-detox', label: 'Neem, Charcoal & Turmeric', productIds: ['gb_prod_clear_skin_soap', 'gb_prod_charcoal_soap', 'gb_prod_turmeric_soap'] },
      { id: 'exfoliating', label: 'Coffee & Sunnipindi', productIds: ['gb_prod_coffee_soap', 'gb_prod_sunnipindi_soap'] },
      { id: 'creams-relief', label: 'Butters, Foot & Pain Relief', productIds: ['gb_prod_lavender_apricot_body_butter', 'gb_prod_happy_feet_cream', 'gb_prod_pain_relief_rollon', 'gb_prod_nirgundi_oil'] }
    ],
    ritual: {
      headline: 'Artisanal Cold-Process Bath & Moisture Ritual',
      step1: 'Lather any cold-processed bar gently across wet skin to nourish with natural glycerin.',
      step2: 'Seal damp skin with whipped Lavender & Apricot Body Butter for 48-hour softness.',
      step3: 'Massage Happy Feet Anti-Crack Cream into heels before bed.'
    }
  },

  // 6. Winter Care
  {
    id: 'winter-care',
    label: 'Winter Care',
    title: 'Winter Care & Deep Moisture Shield',
    tagline: 'Intense Lipid Reconstruction for Parched Winter Skin, Heels & Chapped Lips',
    image: '/product_media/no-tint-lip-balm-1.jpg',
    editorialBanner: {
      whisperTopic: "Winter's Whisper:",
      whisperSubtitle: 'Dryness, Cracked Heels & Flaky Skin',
      replyTopic: 'Fresh Botanicals Reply:',
      replySubtitle: '48H Body Butter, Milk Bars, Cold-Pressed Oils & Lip Seal',
      image: '/product_media/lavender-apricot-body-butter-2.jpg'
    },
    ritualHeadline: 'Your Morning & Night Ritual for Soft, Winter-Proof Skin',
    productIds: [
      'gb_prod_donkey_milk_soap',
      'gb_prod_goat_milk_soap',
      'gb_prod_baby_soap',
      'gb_prod_lavender_apricot_body_butter',
      'gb_prod_happy_feet_cream',
      'gb_prod_pink_lip_balm',
      'gb_prod_clear_lip_balm',
      'gb_prod_orange_lip_balm',
      'gb_prod_almond_oil',
      'gb_prod_apricot_oil',
      'gb_prod_ippa_puvvu_oil',
      'gb_prod_walnut_oil',
      'gb_prod_frankincense'
    ],
    subPills: [
      { id: 'all', label: 'All Winter Care (13)' },
      { id: 'butters-creams', label: 'Body Butter & Foot Cream', productIds: ['gb_prod_lavender_apricot_body_butter', 'gb_prod_happy_feet_cream'] },
      { id: 'rich-milks', label: 'Milk & Shea Soap Bars', productIds: ['gb_prod_donkey_milk_soap', 'gb_prod_goat_milk_soap', 'gb_prod_baby_soap'] },
      { id: 'lip-balms', label: 'Beeswax Lip Barriers', productIds: ['gb_prod_pink_lip_balm', 'gb_prod_clear_lip_balm', 'gb_prod_orange_lip_balm'] },
      { id: 'winter-oils', label: 'Nourishing Plant Oils', productIds: ['gb_prod_almond_oil', 'gb_prod_apricot_oil', 'gb_prod_ippa_puvvu_oil', 'gb_prod_walnut_oil', 'gb_prod_frankincense'] }
    ],
    ritual: {
      headline: 'Cold Weather Barrier Shield',
      step1: 'Cleanse with Donkey Milk or Goat Milk bar to prevent post-bath tightness.',
      step2: 'Apply Lavender & Apricot Body Butter and cold-pressed Almond or Apricot oil onto damp skin.',
      step3: 'Seal heels with Happy Feet Cream and lips with Beeswax Lip Balm.'
    }
  },

  // 7. Pure Essential & Cold-Pressed Oils
  {
    id: 'pure-oils',
    label: 'Pure Oils',
    title: 'Steam-Distilled Essential & Cold-Pressed Botanical Oils',
    tagline: 'Single-Origin Botanical Extractions & Wooden-Ghani Unrefined Oils',
    image: '/product_media/frankincense-essential-oil.jpg',
    editorialBanner: {
      whisperTopic: 'Aromatic Whisper:',
      whisperSubtitle: 'Stress Fatigue, Dry Skin & Unbalanced Sebum',
      replyTopic: 'Pure Distillates & Cold Press Reply:',
      replySubtitle: 'Hydro-Distilled Plant Terpenes & Unrefined Cold-Pressed Oils',
      image: '/product_media/almond-oil.jpg'
    },
    ritualHeadline: 'Therapeutic Essential Drops & Cold-Pressed Carrier Oils',
    productIds: [
      'gb_prod_frankincense',
      'gb_prod_geranium',
      'gb_prod_lemongrass',
      'gb_prod_rosemary_oil',
      'gb_prod_lavender_oil',
      'gb_prod_turmeric_oil',
      'gb_prod_almond_oil',
      'gb_prod_apricot_oil',
      'gb_prod_castor_oil',
      'gb_prod_ippa_puvvu_oil',
      'gb_prod_jojoba_oil',
      'gb_prod_neem_oil',
      'gb_prod_nirgundi_oil',
      'gb_prod_walnut_oil',
      'gb_prod_kalonji_oil'
    ],
    subPills: [
      { id: 'all', label: 'All Pure Oils (15)' },
      { id: 'essential-oils', label: 'Essential Oils (6)', productIds: ['gb_prod_frankincense', 'gb_prod_geranium', 'gb_prod_lemongrass', 'gb_prod_rosemary_oil', 'gb_prod_lavender_oil', 'gb_prod_turmeric_oil'] },
      { id: 'skin-carriers', label: 'Face & Skin Oils (5)', productIds: ['gb_prod_almond_oil', 'gb_prod_apricot_oil', 'gb_prod_jojoba_oil', 'gb_prod_walnut_oil', 'gb_prod_ippa_puvvu_oil'] },
      { id: 'therapeutic-carriers', label: 'Scalp & Therapeutic (4)', productIds: ['gb_prod_castor_oil', 'gb_prod_kalonji_oil', 'gb_prod_neem_oil', 'gb_prod_nirgundi_oil'] }
    ],
    ritual: {
      headline: 'Aromatherapeutic Facial & Scalp Ritual',
      step1: 'Blend 2–3 drops of Essential Oil into a cold-pressed carrier oil (Jojoba, Almond, or Apricot).',
      step2: 'Warm between palms and inhale aromatic terpenes deeply for sensory grounding.',
      step3: 'Press gently onto target skin or scalp roots before evening rest.'
    }
  },

  // 8. Baby Care
  {
    id: 'baby-care',
    label: 'Baby Care',
    title: 'Soft Baby & Ultra-Sensitive Newborn Care',
    tagline: 'Crafted with Pure Desi A2 Cow Milk, Goat Milk, Raw Shea & Sweet Almond Oil',
    image: '/product_media/soft-baby-soap-1.jpg',
    editorialBanner: {
      whisperTopic: "Baby's Whisper:",
      whisperSubtitle: 'Delicate Newborn Skin, Dryness & Harsh Detergents',
      replyTopic: 'Desi A2 Milk Replies:',
      replySubtitle: 'Ultra-Gentle Saponification, Raw Shea & Zero Toxins',
      image: '/product_media/soft-baby-soap-2.jpg'
    },
    ritualHeadline: 'Gentle, Tear-Free Bathing & Massage Regimen for Sensitive Skin',
    productIds: [
      'gb_prod_baby_soap',
      'gb_prod_donkey_milk_soap',
      'gb_prod_goat_milk_soap',
      'gb_prod_almond_oil',
      'gb_prod_lice_guard_spray'
    ],
    subPills: [
      { id: 'all', label: 'All Gentle & Kids Care (5)' },
      { id: 'a2-milk', label: 'Soft Baby A2 Milk Bar', productIds: ['gb_prod_baby_soap'] },
      { id: 'milk-bars', label: 'Donkey & Goat Milk Bars', productIds: ['gb_prod_donkey_milk_soap', 'gb_prod_goat_milk_soap'] },
      { id: 'massage-hair', label: 'Almond Oil & Lice Guard', productIds: ['gb_prod_almond_oil', 'gb_prod_lice_guard_spray'] }
    ],
    ritual: {
      headline: 'Gentle Baby Bathing & Massage Ritual',
      step1: 'Massage gently with cold-pressed Sweet Almond Oil before bathing.',
      step2: 'Lather Soft Baby Soap between warm hands until a velvety milk foam appears.',
      step3: 'Rinse with lukewarm water and pat dry with a soft organic cotton towel.'
    }
  },

  // 9. Herbal Powders
  {
    id: 'herbal-powders',
    label: 'Herbal Powders',
    title: '100% Pure Dehydrated Fruit, Leaf & Herbal Powders',
    tagline: 'Farmers-Sourced, Shade-Dried 100g Pouches for Inner Wellness & DIY Ubtans',
    image: '/product_media/abc-powder.jpg',
    editorialBanner: {
      whisperTopic: "Nutrition's Whisper:",
      whisperSubtitle: 'Synthetic Supplements, Artificial Dyes & Chemical Hair Washes',
      replyTopic: 'Farmers-Sourced Replies:',
      replySubtitle: 'Single-Origin Dehydrated Superfoods, Amla, Moringa, Reetha & ABC',
      image: '/product_media/moringa-powder.jpg'
    },
    ritualHeadline: 'Pure 100g Botanical Powders for Glow, Hair & Daily Vitality',
    productIds: [
      'gb_prod_abc_powder',
      'gb_prod_amla_powder',
      'gb_prod_apple_powder',
      'gb_prod_beetroot_powder',
      'gb_prod_carrot_powder',
      'gb_prod_henna_powder',
      'gb_prod_mango_powder',
      'gb_prod_moringa_powder',
      'gb_prod_soapnut_powder',
      'gb_prod_wheat_grass_powder',
      'gb_prod_ginger_garlic_powder'
    ],
    subPills: [
      { id: 'all', label: 'All Powders (11)' },
      { id: 'glow-smoothie', label: 'ABC, Beetroot, Carrot & Fruits', productIds: ['gb_prod_abc_powder', 'gb_prod_apple_powder', 'gb_prod_beetroot_powder', 'gb_prod_carrot_powder', 'gb_prod_mango_powder'] },
      { id: 'greens-wellness', label: 'Moringa, Wheat Grass & Ginger', productIds: ['gb_prod_moringa_powder', 'gb_prod_wheat_grass_powder', 'gb_prod_ginger_garlic_powder'] },
      { id: 'hair-care-pwds', label: 'Amla, Henna & Soapnut', productIds: ['gb_prod_amla_powder', 'gb_prod_henna_powder', 'gb_prod_soapnut_powder'] }
    ],
    ritual: {
      headline: 'Daily Pure Powder Wellness Ritual',
      step1: 'Stir 1 teaspoon of ABC, Moringa, or Wheat Grass powder into morning water or smoothies.',
      step2: 'Blend Beetroot, Carrot, or Mango powder with Damask Rose Mist for a fresh face pack.',
      step3: 'Pair Amla, Henna, and Soapnut powders for 100% chemical-free hair washing and conditioning.'
    }
  },

  // 10. Herbal Drinks & Nutrition
  {
    id: 'herbal-nutrition',
    label: 'Drinks & Nutrition',
    title: 'Herbal Cooling Syrups, Bilona A2 Ghee & Spirulina',
    tagline: 'Traditional Root Concentrates, Artisanal Bilona Ghee & 100% Organic Microalgae',
    image: '/product_media/seethala-amrutham-1.jpg',
    editorialBanner: {
      whisperTopic: "Vitality's Whisper:",
      whisperSubtitle: 'Sugary Sodas, Heat Fatigue & Depleted Immunity',
      replyTopic: 'Heritage Botanical Replies:',
      replySubtitle: 'Seethala Amrutham, Wood Apple Syrups, Bilona Ghee & Spirulina',
      image: '/product_media/pure-bilona-ghee.jpg'
    },
    ritualHeadline: 'Cooling Botanical Concentrates & Holistic Daily Nutrition',
    productIds: [
      'gb_prod_seetal_dhara',
      'gb_prod_seethala_amrutham',
      'gb_prod_seethala_sudha_cumin',
      'gb_prod_bilona_ghee',
      'gb_prod_spirulina_capsules'
    ],
    subPills: [
      { id: 'all', label: 'All Drinks & Nutrition (5)' },
      { id: 'herbal-syrups', label: 'Cooling Herbal Syrups (3)', productIds: ['gb_prod_seetal_dhara', 'gb_prod_seethala_amrutham', 'gb_prod_seethala_sudha_cumin'] },
      { id: 'ghee-supplements', label: 'Bilona Ghee & Spirulina (2)', productIds: ['gb_prod_bilona_ghee', 'gb_prod_spirulina_capsules'] }
    ],
    ritual: {
      headline: 'Inner Radiance & Cooling Ritual',
      step1: 'Dilute 1 part Seetal Dhara, Seethala Amrutham, or Seethala Sudha in 4 parts chilled water or soda.',
      step2: 'Take 1–2 Organic Spirulina vegan capsules daily after meals for sustained cellular energy.',
      step3: 'Include 1 teaspoon of Pure Bilona A2 Cow Ghee in daily meals for fat-soluble nutrition.'
    }
  }
];

export function getConcernById(id) {
  if (!id) return CONCERNS_DATA[0];
  const normalized = id.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return (
    CONCERNS_DATA.find(
      (c) =>
        c.id === id ||
        c.id === normalized ||
        c.label.toLowerCase().includes(id.toLowerCase()) ||
        id.toLowerCase().includes(c.id)
    ) || CONCERNS_DATA[0]
  );
}
