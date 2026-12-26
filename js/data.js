/* ============================================================
   Noor-e-Kannauj — Seed Catalog, Blend Notes, Currencies & Data
   Classic global script for seamless file:// and HTTP execution
   ============================================================ */

(function () {
  const CURRENCIES = {
    INR: { code: 'INR', symbol: '₹', rate: 1, locale: 'en-IN', decimals: 0 },
    USD: { code: 'USD', symbol: '$', rate: 0.012, locale: 'en-US', decimals: 2 },
    AED: { code: 'AED', symbol: 'AED ', rate: 0.044, locale: 'en-AE', decimals: 2 },
    GBP: { code: 'GBP', symbol: '£', rate: 0.0095, locale: 'en-GB', decimals: 2 }
  };

  const VOLUME_MULTIPLIERS = {
    '3': { label: '3 ml', sub: 'Travel Vial', factor: 0.58 },
    '6': { label: '6 ml', sub: 'Signature', factor: 1.0 },
    '12': { label: '12 ml', sub: 'Collector', factor: 1.78 },
    '24': { label: '24 ml', sub: 'Royal Reserve', factor: 3.18 }
  };

  const BOTTLE_STYLES = [
    { id: 'dipstick', name: 'Brass Dipstick', extraINR: 0, note: 'Traditional hand-cut glass applicator' },
    { id: 'rollon', name: 'Crystal Roll-On', extraINR: 150, note: 'Precision steel-gem rollerball' },
    { id: 'attardaan', name: 'Carved Attar-Daan', extraINR: 650, note: 'Filigree heirloom presentation vessel' }
  ];

  const FAMILIES = [
    { id: 'all', name: 'All Ittars', desc: 'Complete seasonal vault', countHint: '9 creations' },
    { id: 'Oud', name: 'Royal Oudh', desc: 'Smoky agarwood & resins', accent: '#9E6230' },
    { id: 'Floral', name: 'Floral & Rose', desc: 'Damask rose & mogra', accent: '#B85566' },
    { id: 'Musk', name: 'Musk & Pure', desc: 'Skin-soft & luminous', accent: '#D9D2C8' },
    { id: 'Amber', name: 'Amber & Spice', desc: 'Saffron, resin & warmth', accent: '#D68B38' },
    { id: 'Earth', name: 'Wood & Earth', desc: 'Chandan & monsoon mitti', accent: '#A68352' },
    { id: 'Set', name: 'Discovery Sets', desc: 'Curated velvet gift boxes', accent: '#C9A25B' }
  ];

  const DEFAULT_PRODUCTS = [
    {
      id: 'noor-royal-oudh',
      name: 'Royal Oudh Al-Maliki',
      subtitle: 'Aged Assam Agarwood & Dark Resin',
      family: 'Oud',
      basePriceINR: 3450,
      concentration: 'Pure Ruh · 100%',
      intensity: 'Bold',
      occasion: ['Evening', 'Festive', 'Wedding'],
      season: ['Winter', 'Autumn', 'All-Season'],
      origin: 'Hojai, Assam → Aged in Kannauj',
      distillation: '18-Day Hydro-Distillation · Aged 5 Years',
      stock: 18,
      sku: 'NEK-OUD-001',
      image: 'assets/images/royal-oudh.jpg',
      accentHex: '#6E3219',
      badge: 'Bestseller',
      featured: true,
      description: 'Wild-harvested Assam agarwood hydro-distilled in heirloom copper degs and rested in camel-skin flasks for five winters. Opens with balsamic smoke and dried plum before unfolding into velvety leather, warm ambergris, and a lingering regal sweetness.',
      notes: {
        top: ['Smoked Bergamot', 'Black Cardamom', 'Saffron Dust'],
        heart: ['Assam Agarwood', 'Dried Fig', 'Labdanum'],
        base: ['Aged Leather', 'Amber Resin', 'Mysore Sandalwood']
      },
      metrics: { longevity: 98, sillage: 92, projection: 86, hoursLabel: '24–48 hrs' },
      isDiscoverySet: false
    },
    {
      id: 'noor-kannauj-gulab',
      name: 'Ruh-e-Gulab Kannauj',
      subtitle: '40,000 Sunrise Damask Roses',
      family: 'Floral',
      basePriceINR: 2850,
      concentration: 'Pure Ruh · 100%',
      intensity: 'Medium',
      occasion: ['Daily', 'Wedding', 'Gifting'],
      season: ['Spring', 'All-Season'],
      origin: 'Hasayan Valleys & Kannauj',
      distillation: 'Traditional Deg-Bhapka in Sandalwood Base',
      stock: 24,
      sku: 'NEK-FLR-002',
      image: 'assets/images/kannauj-gulab.svg',
      accentHex: '#A13A4C',
      badge: 'Heritage Icon',
      featured: true,
      description: 'Hand-picked before dawn in dew-drenched rose fields, distilled slowly over wood-fired copper stills into aged sandalwood oil. True living rose—honeyed, dewy, velvety, and impossibly luminous without a whisper of synthetic sweetness.',
      notes: {
        top: ['Morning Dew', 'Pink Pepper', 'Green Stem'],
        heart: ['Damask Rose Otto', 'Rosewater Honey', 'Geranium'],
        base: ['Warm Sandalwood', 'Soft White Musk', 'Amber Nectar']
      },
      metrics: { longevity: 88, sillage: 78, projection: 74, hoursLabel: '14–20 hrs' },
      isDiscoverySet: false
    },
    {
      id: 'noor-misk-tahara',
      name: 'Misk Tahara Silk',
      subtitle: 'Creamy Botanical White Musk',
      family: 'Musk',
      basePriceINR: 1650,
      concentration: 'Velvet Extrait · 85%',
      intensity: 'Soft',
      occasion: ['Daily', 'Prayer', 'Office'],
      season: ['Summer', 'All-Season'],
      origin: 'Blended in Kannauj Atelier',
      distillation: 'Cold-Macerated Botanical Musk Accord',
      stock: 42,
      sku: 'NEK-MSK-003',
      image: 'assets/images/misk-tahara.jpg',
      accentHex: '#E8DFD1',
      badge: 'Crowd Favorite',
      featured: true,
      description: 'Thick, pearlescent, and deeply comforting—our alcohol-free signature white musk glides onto pulse points like liquid cashmere. Clean lily-of-the-valley and cotton blossom melt into a serene, intimate aura that lingers gently all day.',
      notes: {
        top: ['Pure Aldehydes', 'White Lotus', 'Cool Pear'],
        heart: ['Jasmine Sambac', 'Cotton Blossom', 'Powdery Iris'],
        base: ['Velvet White Musk', 'Cashmere Wood', 'Vanilla Orchid']
      },
      metrics: { longevity: 90, sillage: 62, projection: 58, hoursLabel: '12–18 hrs' },
      isDiscoverySet: false
    },
    {
      id: 'noor-kesar-zafran',
      name: 'Kesar Zafran Royal',
      subtitle: 'Mongra Kashmiri Saffron & Gold Amber',
      family: 'Amber',
      basePriceINR: 2650,
      concentration: 'Pure Attar · 90%',
      intensity: 'Bold',
      occasion: ['Festive', 'Wedding', 'Evening'],
      season: ['Winter', 'Autumn'],
      origin: 'Pampore, Kashmir → Kannauj',
      distillation: 'Slow-Infused Copper Vat Maceration',
      stock: 14,
      sku: 'NEK-AMB-004',
      image: 'assets/images/kesar-zafran.jpg',
      accentHex: '#D17E22',
      badge: 'Limited Batch',
      featured: true,
      description: 'Radiant first-grade Pampore Mongra saffron threads steeped in liquid golden amber and warmed with sweet green cardamom. Opulent, celebratory, and unmistakably royal—made for lantern-lit nights and heirloom silk.',
      notes: {
        top: ['Mongra Saffron', 'Bitter Orange', 'Crushed Cardamom'],
        heart: ['Golden Honey', 'Nutmeg Blossom', 'Turkish Rose'],
        base: ['Benzoin Resin', 'Dark Amber', 'Aged Chandan']
      },
      metrics: { longevity: 94, sillage: 88, projection: 82, hoursLabel: '18–26 hrs' },
      isDiscoverySet: false
    },
    {
      id: 'noor-mysore-chandan',
      name: 'Mysore Chandan Reserve',
      subtitle: 'Creamy Vintage Sandalwood Heartwood',
      family: 'Earth',
      basePriceINR: 3150,
      concentration: 'Pure Ruh · 100%',
      intensity: 'Soft',
      occasion: ['Daily', 'Prayer', 'Meditation'],
      season: ['All-Season', 'Summer'],
      origin: 'Certified Heritage Heartwood Reserve',
      distillation: '72-Hour Low-Flame Steam Distillation',
      stock: 11,
      sku: 'NEK-ERT-005',
      image: 'assets/images/mysore-chandan.svg',
      accentHex: '#C69749',
      badge: 'Rare Reserve',
      featured: false,
      description: 'Quiet opulence distilled from sustainably sourced aged sandalwood heartwood. Buttery, meditative, and warmly balsamic with subtle milky-nutty nuances that calm the mind and layer exquisitely beneath every rose or oud.',
      notes: {
        top: ['Warm Milk Accord', 'Dry Cedar', 'Soft Clove'],
        heart: ['Sandalwood Heart', 'Amyris Wood', 'Orris Root'],
        base: ['Creamy Santalol', 'Golden Vetiver', 'White Amber']
      },
      metrics: { longevity: 92, sillage: 68, projection: 60, hoursLabel: '16–22 hrs' },
      isDiscoverySet: false
    },
    {
      id: 'noor-mitti-attar',
      name: 'Mitti Attar · First Rain',
      subtitle: 'Sun-Baked Kannauj Clay & Monsoon Petrichor',
      family: 'Earth',
      basePriceINR: 1850,
      concentration: 'Pure Attar · 100%',
      intensity: 'Medium',
      occasion: ['Daily', 'Meditation', 'Gifting'],
      season: ['Monsoon', 'Summer', 'All-Season'],
      origin: 'Ganga Riverbank Clay, Kannauj',
      distillation: 'Kiln-Baked Terracotta Deg-Bhapka',
      stock: 29,
      sku: 'NEK-ERT-006',
      image: 'assets/images/mitti-attar.jpg',
      accentHex: '#9A633C',
      badge: 'Artisan Signature',
      featured: true,
      description: 'Bottled nostalgia. Disks of sun-baked river clay are roasted beneath the June heat and distilled directly into pure sandalwood oil—capturing the exact breathless electric stillness when the first monsoon raindrops kiss parched earth.',
      notes: {
        top: ['Wet Terracotta', 'Ozone Rain', 'Cool Mineral'],
        heart: ['Sun-Warmed Clay', 'Wild Vetiver', 'Dry Hay'],
        base: ['Soft Sandalwood', 'River Moss', 'Warm Bark']
      },
      metrics: { longevity: 82, sillage: 70, projection: 66, hoursLabel: '10–14 hrs' },
      isDiscoverySet: false
    },
    {
      id: 'noor-amber-sultan',
      name: 'Amber Sultan 1924',
      subtitle: 'Smoked Labdanum, Vanilla & Myrrh',
      family: 'Amber',
      basePriceINR: 2290,
      concentration: 'Pure Attar · 90%',
      intensity: 'Bold',
      occasion: ['Evening', 'Festive', 'Wedding'],
      season: ['Winter', 'Autumn'],
      origin: 'Omani Resins → Kannauj',
      distillation: 'Centenary House Formula · Aged 3 Years',
      stock: 21,
      sku: 'NEK-AMB-007',
      image: 'assets/images/amber-sultan.jpg',
      accentHex: '#B8621B',
      badge: 'House Classic',
      featured: false,
      description: 'From our founder’s 1924 brass ledger. Glowing tears of Omani myrrh and Spanish labdanum melted slowly with Madagascar vanilla pod and a whisper of charred frankincense—velvety, glowing, and deeply magnetic.',
      notes: {
        top: ['Sacred Frankincense', 'Cinnamon Bark', 'Sweet Orange'],
        heart: ['Golden Labdanum', 'Myrrh Tears', 'Tonka Bean'],
        base: ['Smoked Vanilla', 'Fossil Amber', 'Sandalwood']
      },
      metrics: { longevity: 96, sillage: 86, projection: 80, hoursLabel: '18–30 hrs' },
      isDiscoverySet: false
    },
    {
      id: 'noor-mogra-nights',
      name: 'Mogra Nights',
      subtitle: 'Twilight Arabian Jasmine & Green Tea',
      family: 'Floral',
      basePriceINR: 2050,
      concentration: 'Pure Attar · 95%',
      intensity: 'Medium',
      occasion: ['Evening', 'Wedding', 'Daily'],
      season: ['Summer', 'Spring', 'Monsoon'],
      origin: 'Madurai & Kannauj',
      distillation: 'Night-Bloom Enfleurage & Deg-Bhapka',
      stock: 26,
      sku: 'NEK-FLR-008',
      image: 'assets/images/mogra-nights.svg',
      accentHex: '#D8BC85',
      badge: 'New Harvest',
      featured: false,
      description: 'Intoxicating night-blooming jasmine buds picked strictly after dusk when their nectar peaks. Lush, creamy, and lightly spiced with crisp green stems and honeyed sandalwood—evoking courtyard garlands beneath warm stars.',
      notes: {
        top: ['Crushed Green Leaf', 'Neroli Mist', 'White Tea'],
        heart: ['Mogra Jasmine', 'Kewra Petal', 'Tuberose'],
        base: ['Sweet Sandalwood', 'Soft Musk', 'Ambergris Accord']
      },
      metrics: { longevity: 86, sillage: 82, projection: 76, hoursLabel: '12–18 hrs' },
      isDiscoverySet: false
    },
    {
      id: 'noor-discovery-set',
      name: 'Royal Discovery Vault',
      subtitle: 'Six 3 ml Artisan Crystal Vials in Walnut Box',
      family: 'Set',
      basePriceINR: 4950,
      concentration: 'Curated Vault · 6 × 3 ml',
      intensity: 'Medium',
      occasion: ['Gifting', 'Wedding', 'Festive'],
      season: ['All-Season'],
      origin: 'Hand-Assembled in Kannauj',
      distillation: 'Includes Brass Dipsticks & Scent Ledger',
      stock: 16,
      sku: 'NEK-SET-009',
      image: 'assets/images/discovery-set.jpg',
      accentHex: '#C9A25B',
      badge: 'Gift Box',
      featured: true,
      fixedPrice: true,
      description: 'Experience the entire spectrum of Kannauj artistry in a velvet-lined walnut presentation casket. Contains six 3 ml miniature cut-glass flacons with brass dipsticks, blotter cards, and a handwritten tasting guide—perfect for discovering your signature ruh or gifting with ceremony.',
      notes: {
        top: ['Ruh-e-Gulab', 'Mitti Attar'],
        heart: ['Misk Tahara', 'Mogra Nights'],
        base: ['Royal Oudh', 'Kesar Zafran']
      },
      metrics: { longevity: 92, sillage: 80, projection: 76, hoursLabel: 'Up to 48 hrs' },
      isDiscoverySet: true,
      setContents: [
        { name: 'Royal Oudh Al-Maliki', family: 'Oud', color: '#6E3219', note: 'Smoky aged Assam agarwood' },
        { name: 'Ruh-e-Gulab Kannauj', family: 'Floral', color: '#A13A4C', note: 'Dew-kissed sunrise Damascus rose' },
        { name: 'Misk Tahara Silk', family: 'Musk', color: '#E8DFD1', note: 'Creamy, clean white musk' },
        { name: 'Kesar Zafran Royal', family: 'Amber', color: '#D17E22', note: 'Kashmiri saffron & golden honey' },
        { name: 'Mitti Attar · First Rain', family: 'Earth', color: '#9A633C', note: 'First monsoon rain on clay' },
        { name: 'Mogra Nights', family: 'Floral', color: '#D8BC85', note: 'Night-blooming Madurai jasmine' }
      ]
    }
  ];

  /* Custom Attar Blending Studio Options */
  const BLEND_OPTIONS = {
    bases: [
      { id: 'sandalwood', name: 'Aged Mysore Sandalwood', priceINR: 950, color: '#C69749', longevity: 88, sillage: 65, vibe: 'Creamy, meditative & velvet-soft' },
      { id: 'whitemusk', name: 'Pure Botanical White Musk', priceINR: 750, color: '#EAE1D4', longevity: 86, sillage: 62, vibe: 'Clean, skin-like & luminous' },
      { id: 'liquidamber', name: 'Liquid Golden Amber', priceINR: 1050, color: '#C96F1F', longevity: 93, sillage: 82, vibe: 'Resinous, warm & honeyed' },
      { id: 'wildoud', name: 'Wild Assam Agarwood', priceINR: 1650, color: '#5E2B14', longevity: 98, sillage: 92, vibe: 'Smoky, regal & commanding' }
    ],
    hearts: [
      { id: 'damaskrose', name: 'Kannauj Damask Rose', priceINR: 680, color: '#B03D52', longevity: 4, sillage: 6, vibe: 'Lush, dewy royal floral' },
      { id: 'mogra', name: 'Madurai Mogra Jasmine', priceINR: 560, color: '#E3C993', longevity: 3, sillage: 8, vibe: 'Creamy night-blooming garland' },
      { id: 'saffron', name: 'Kashmiri Mongra Saffron', priceINR: 890, color: '#D46A1C', longevity: 5, sillage: 7, vibe: 'Spiced, opulent golden thread' },
      { id: 'kewra', name: 'Ganjam Kewra & Cardamom', priceINR: 520, color: '#8F9C52', longevity: 3, sillage: 5, vibe: 'Aromatic sweet botanical mist' }
    ],
    tops: [
      { id: 'mitti', name: 'Monsoon Mitti Clay', priceINR: 340, color: '#9E6841', sillage: 4, vibe: 'Petrichor & wet river earth' },
      { id: 'bergamot', name: 'Calabrian Bergamot Zest', priceINR: 280, color: '#DFC56B', sillage: 6, vibe: 'Sparkling crisp citrus opening' },
      { id: 'pinkpepper', name: 'Pink Pepper & Neroli', priceINR: 320, color: '#CE7865', sillage: 7, vibe: 'Bright spicy blossom' },
      { id: 'smokedcedar', name: 'Himalayan Smoked Cedar', priceINR: 390, color: '#7D5A3D', sillage: 5, vibe: 'Dry temple wood & embers' }
    ],
    concentrations: [
      { id: 'attar25', name: 'Soft Attar (25%)', mult: 0.78, hours: '8–10 hrs', boostLongevity: -12, boostSillage: -10 },
      { id: 'pure60', name: 'Pure Extrait (60%)', mult: 1.0, hours: '14–18 hrs', boostLongevity: 0, boostSillage: 0 },
      { id: 'ruh100', name: 'Royal Ruh (100%)', mult: 1.38, hours: '24–40 hrs', boostLongevity: 8, boostSillage: 10 }
    ]
  };

  /* Default Promo Codes */
  const DEFAULT_PROMOS = [
    { code: 'NOOR15', type: 'percent', value: 15, minOrderINR: 1500, active: true, label: '15% off orders above ₹1,500' },
    { code: 'ROYAL10', type: 'percent', value: 10, minOrderINR: 0, active: true, label: '10% off your entire order' },
    { code: 'WELCOME10', type: 'percent', value: 10, minOrderINR: 0, active: true, label: '10% welcome gift' },
    { code: 'FESTIVE500', type: 'flat', value: 500, minOrderINR: 3500, active: true, label: 'Flat ₹500 off above ₹3,500' }
  ];

  /* Seed Reviews */
  const DEFAULT_REVIEWS = [
    {
      id: 'rev-1',
      productId: 'noor-royal-oudh',
      author: 'Aarav Kulkarni',
      city: 'Mumbai',
      rating: 5,
      date: '2026-12-11',
      verified: true,
      helpful: 24,
      title: 'Genuinely five-year aged Assam oud',
      body: 'I collect pure attars from Kannauj and Dubai, and Royal Oudh Al-Maliki stops everyone in the room. Zero harsh barnyard bite—just warm smoke, leather, and honeyed wood that easily lasts past 30 hours on silk.'
    },
    {
      id: 'rev-2',
      productId: 'noor-kannauj-gulab',
      author: 'Zoya Merchant',
      city: 'Hyderabad',
      rating: 5,
      date: '2026-12-08',
      verified: true,
      helpful: 19,
      title: 'Like walking through a rose orchard at dawn',
      body: 'Most rose oils smell syrupy or synthetic. This smells crisp, green, and regal—my mother wore it to my sister’s nikaah and everyone kept asking which Parisian house it was from.'
    },
    {
      id: 'rev-3',
      productId: 'noor-mitti-attar',
      author: 'Rohan Deshmukh',
      city: 'Pune',
      rating: 5,
      date: '2026-12-02',
      verified: true,
      helpful: 31,
      title: 'Pure monsoon magic in a crystal vial',
      body: 'One tiny swipe of Mitti Attar transports me straight to my grandmother’s courtyard in July. So grounding for evening meditation, and the brass dipstick feels heirloom quality.'
    },
    {
      id: 'rev-4',
      productId: 'noor-misk-tahara',
      author: 'Fatima Siddiqui',
      city: 'Bengaluru',
      rating: 5,
      date: '2026-11-26',
      verified: true,
      helpful: 14,
      title: 'Effortless daily signature',
      body: 'Thick, pearlescent, and wonderfully clean. Perfect for office hours and prayer alike—never loud, yet people lean in and always say I smell spotless and serene.'
    },
    {
      id: 'rev-5',
      productId: 'noor-kesar-zafran',
      author: 'Vikramaditya Singh',
      city: 'Jaipur',
      rating: 4,
      date: '2026-11-18',
      verified: true,
      helpful: 9,
      title: 'Rich saffron warmth for winter weddings',
      body: 'Beautiful golden saffron opening that dries into smooth amber and sandalwood. Very potent—less than a drop is plenty! Took an extra day to arrive, nicely gift-wrapped though.'
    },
    {
      id: 'rev-6',
      productId: 'noor-discovery-set',
      author: 'Meera Nair',
      city: 'Kochi',
      rating: 5,
      date: '2026-11-14',
      verified: true,
      helpful: 17,
      title: 'Unmatched presentation & gift experience',
      body: 'The walnut velvet box arrived like a jewel casket with blotter strips and tasting notes. Gifted it to my husband and ended up stealing the Mogra Nights and Mitti vials for myself.'
    }
  ];

  /* Quiz Questions for Interactive Fragrance Finder */
  const QUIZ_STEPS = [
    {
      id: 'mood',
      title: 'What presence should your ittar carry?',
      subtitle: 'Choose the feeling you want left behind in a room.',
      options: [
        { value: 'regal', label: 'Regal & Commanding', desc: 'Smoky woods, royal gatherings, unmistakable trail' },
        { value: 'romantic', label: 'Romantic & Luminous', desc: 'Velvety petals, graceful warmth, timeless charm' },
        { value: 'serene', label: 'Pure & Serene', desc: 'Skin-soft calm, fresh linen, meditative peace' },
        { value: 'nostalgic', label: 'Earthy & Soulful', desc: 'Rain-soaked clay, heritage woods, quiet depth' }
      ]
    },
    {
      id: 'occasion',
      title: 'Where will you wear it most?',
      subtitle: 'Helps us tune sillage, warmth, and oil density.',
      options: [
        { value: 'Evening', label: 'Evenings & Galas', desc: 'After dusk, dinners & candlelit celebrations' },
        { value: 'Wedding', label: 'Weddings & Festive', desc: 'Grand occasions & heirloom attire' },
        { value: 'Daily', label: 'Everyday & Work', desc: 'Polished, effortless & skin-close' },
        { value: 'Prayer', label: 'Prayer & Meditation', desc: 'Alcohol-free purity & grounding focus' }
      ]
    },
    {
      id: 'intensity',
      title: 'How strong do you prefer your trail?',
      subtitle: 'Every oil is alcohol-free and melts gently with skin warmth.',
      options: [
        { value: 'Soft', label: 'Intimate Whisper', desc: 'Close to skin, comforting & refined' },
        { value: 'Medium', label: 'Balanced Aura', desc: 'Noticed when greeted, graceful all day' },
        { value: 'Bold', label: 'Statement Royal', desc: 'Rich, long-trailing & deeply enveloping' }
      ]
    },
    {
      id: 'season',
      title: 'Which climate speaks to you?',
      subtitle: 'Temperature shapes how natural resins bloom.',
      options: [
        { value: 'Winter', label: 'Cool & Winter Nights', desc: 'Rich amber, saffron & aged oud' },
        { value: 'Summer', label: 'Warm & Bright Days', desc: 'Crisp musk, white floral & sandalwood' },
        { value: 'Monsoon', label: 'Rain & Earthy Breeze', desc: 'Terracotta clay, vetiver & jasmine' },
        { value: 'All-Season', label: 'Effortless Year-Round', desc: 'Versatile signature from dawn to dusk' }
      ]
    }
  ];

  /* Seed Sample Orders (for immediate Order Tracker demo) */
  const DEFAULT_ORDERS = [
    {
      id: 'NEK-2026-4812',
      createdAt: '2026-12-21T10:25:00.000Z',
      customer: { name: 'Kabir Mehta', email: 'kabir@example.com', phone: '+91 98201 44512', address: '14 Pali Hill, Bandra West', city: 'Mumbai', pincode: '400050' },
      items: [
        { key: 'noor-royal-oudh-6-dipstick', productId: 'noor-royal-oudh', name: 'Royal Oudh Al-Maliki', image: 'assets/images/royal-oudh.jpg', volume: '6', styleName: 'Brass Dipstick', qty: 1, unitPriceINR: 3450, isCustom: false },
        { key: 'noor-mitti-attar-3-rollon', productId: 'noor-mitti-attar', name: 'Mitti Attar · First Rain', image: 'assets/images/mitti-attar.jpg', volume: '3', styleName: 'Crystal Roll-On', qty: 1, unitPriceINR: 1223, isCustom: false }
      ],
      subtotalINR: 4673,
      discountINR: 701,
      promoCode: 'NOOR15',
      giftWrap: true,
      giftNote: 'May this carry warmth into the new year.',
      shippingINR: 0,
      gstINR: 477,
      totalINR: 4649,
      paymentMethod: 'UPI',
      status: 'Shipped'
    }
  ];

  const IMAGE_LIBRARY = [
    { label: 'Royal Oudh Flacon', path: 'assets/images/royal-oudh.jpg' },
    { label: 'Kannauj Gulab Flacon', path: 'assets/images/kannauj-gulab.svg' },
    { label: 'Misk Tahara Flacon', path: 'assets/images/misk-tahara.jpg' },
    { label: 'Kesar Zafran Flacon', path: 'assets/images/kesar-zafran.jpg' },
    { label: 'Mysore Chandan Flacon', path: 'assets/images/mysore-chandan.svg' },
    { label: 'Mitti Attar Flacon', path: 'assets/images/mitti-attar.jpg' },
    { label: 'Amber Sultan Flacon', path: 'assets/images/amber-sultan.jpg' },
    { label: 'Mogra Nights Flacon', path: 'assets/images/mogra-nights.svg' },
    { label: 'Royal Discovery Vault', path: 'assets/images/discovery-set.jpg' }
  ];

  window.NoorData = {
    CURRENCIES,
    VOLUME_MULTIPLIERS,
    BOTTLE_STYLES,
    FAMILIES,
    DEFAULT_PRODUCTS,
    BLEND_OPTIONS,
    DEFAULT_PROMOS,
    DEFAULT_REVIEWS,
    QUIZ_STEPS,
    DEFAULT_ORDERS,
    IMAGE_LIBRARY,
    FREE_SHIPPING_THRESHOLD_INR: 2500,
    GIFT_WRAP_PRICE_INR: 200,
    SHIPPING_FEE_INR: 149,
    GST_RATE: 0.12
  };
})();
