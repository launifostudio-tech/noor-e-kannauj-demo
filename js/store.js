/* ============================================================
   Noor-e-Kannauj — Reactive Persistent State Store (localStorage)
   Handles products, cart, wishlist, orders, reviews, promos,
   subscribers, currency, and pub/sub reactivity.
   ============================================================ */

(function () {
  const STORAGE_KEY = 'noor_e_kannauj_state_v1';
  const D = window.NoorData;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createInitialState() {
    return {
      currency: 'INR',
      categories: deepClone(D.FAMILIES.filter(f => f.id !== 'all')),
      products: deepClone(D.DEFAULT_PRODUCTS),
      cart: [],
      wishlist: ['noor-royal-oudh'],
      promos: deepClone(D.DEFAULT_PROMOS),
      activePromo: null,
      giftWrap: false,
      giftNote: '',
      reviews: deepClone(D.DEFAULT_REVIEWS),
      helpfulVoted: [],
      orders: deepClone(D.DEFAULT_ORDERS),
      subscribers: [
        { email: 'aisha.r@example.com', joinedAt: '2026-12-10T09:12:00.000Z' },
        { email: 'siddharth.v@example.com', joinedAt: '2026-12-18T16:40:00.000Z' }
      ],
      filters: {
        family: 'all',
        intensity: 'all',
        occasion: 'all',
        maxPriceINR: 6000,
        search: '',
        sort: 'featured'
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      return Object.assign(base, parsed, {
        filters: Object.assign(base.filters, parsed.filters || {})
      });
    } catch (e) {
      return createInitialState();
    }
  }

  let state = loadState();
  const listeners = new Set();

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore quota warnings */
    }
  }

  function emit(reason) {
    persist();
    listeners.forEach(fn => {
      try {
        fn(state, reason);
      } catch (err) {
        console.error('Store listener error:', err);
      }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  /* ---- Currency & Price Helpers ---- */
  function formatPrice(amountINR) {
    const cur = D.CURRENCIES[state.currency] || D.CURRENCIES.INR;
    const converted = amountINR * cur.rate;
    const formatted = converted.toLocaleString(cur.locale, {
      minimumFractionDigits: cur.decimals,
      maximumFractionDigits: cur.decimals
    });
    return `${cur.symbol}${formatted}`;
  }

  function calcVariantPriceINR(product, volumeKey, styleId) {
    if (!product) return 0;
    if (product.fixedPrice) {
      const st = D.BOTTLE_STYLES.find(s => s.id === styleId) || D.BOTTLE_STYLES[0];
      return Math.round(product.basePriceINR + (styleId === 'attardaan' ? st.extraINR : 0));
    }
    const vol = D.VOLUME_MULTIPLIERS[String(volumeKey)] || D.VOLUME_MULTIPLIERS['6'];
    const st = D.BOTTLE_STYLES.find(s => s.id === styleId) || D.BOTTLE_STYLES[0];
    return Math.round((product.basePriceINR * vol.factor + st.extraINR) / 10) * 10;
  }

  function setCurrency(code) {
    if (!D.CURRENCIES[code]) return;
    state.currency = code;
    emit('currency');
  }

  /* ---- Filtering & Sorting ---- */
  function setFilter(patch) {
    state.filters = Object.assign({}, state.filters, patch);
    emit('filters');
  }

  function resetFilters() {
    state.filters = {
      family: 'all',
      intensity: 'all',
      occasion: 'all',
      maxPriceINR: 6000,
      search: '',
      sort: 'featured'
    };
    emit('filters');
  }

  function getProductRating(productId) {
    const list = state.reviews.filter(r => r.productId === productId);
    if (!list.length) return { avg: 4.9, count: 0, isSeeded: false };
    const sum = list.reduce((a, b) => a + b.rating, 0);
    return { avg: sum / list.length, count: list.length, isSeeded: true };
  }

  function getFilteredProducts() {
    const f = state.filters;
    const q = (f.search || '').trim().toLowerCase();

    let items = state.products.filter(p => {
      if (f.family !== 'all' && p.family !== f.family) return false;
      if (f.intensity !== 'all' && p.intensity !== f.intensity) return false;
      if (f.occasion !== 'all' && !(p.occasion || []).includes(f.occasion)) return false;
      if (p.basePriceINR > f.maxPriceINR) return false;
      if (q) {
        const hay = [
          p.name,
          p.subtitle,
          p.family,
          p.origin,
          p.description,
          ...(p.notes?.top || []),
          ...(p.notes?.heart || []),
          ...(p.notes?.base || [])
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (f.sort) {
      case 'price-asc':
        items.sort((a, b) => a.basePriceINR - b.basePriceINR);
        break;
      case 'price-desc':
        items.sort((a, b) => b.basePriceINR - a.basePriceINR);
        break;
      case 'rating':
        items.sort((a, b) => getProductRating(b.id).avg - getProductRating(a.id).avg);
        break;
      case 'longevity':
        items.sort((a, b) => (b.metrics?.longevity || 0) - (a.metrics?.longevity || 0));
        break;
      default:
        items.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    }
    return items;
  }

  /* ---- Cart Actions ---- */
  function addToCart(productId, volume = '6', styleId = 'dipstick', qty = 1) {
    const product = state.products.find(p => p.id === productId);
    if (!product || product.stock <= 0) return false;
    const style = D.BOTTLE_STYLES.find(s => s.id === styleId) || D.BOTTLE_STYLES[0];
    const key = `${productId}__${volume}__${style.id}`;
    const unitPriceINR = calcVariantPriceINR(product, volume, style.id);

    const existing = state.cart.find(i => i.key === key);
    if (existing) {
      existing.qty = Math.min(product.stock, existing.qty + qty);
      existing.unitPriceINR = unitPriceINR;
    } else {
      state.cart.push({
        key,
        productId,
        name: product.name,
        subtitle: product.subtitle,
        image: product.image,
        volume: product.isDiscoverySet ? 'Set (6×3)' : String(volume),
        styleId: style.id,
        styleName: style.name,
        qty: Math.min(product.stock, qty),
        unitPriceINR,
        isCustom: false
      });
    }
    emit('cart');
    return true;
  }

  function addCustomBlendToCart(customItem) {
    const key = `custom__${Date.now()}`;
    state.cart.push(Object.assign({ key, isCustom: true, qty: 1 }, customItem));
    emit('cart');
    return true;
  }

  function updateCartQty(key, delta) {
    const idx = state.cart.findIndex(i => i.key === key);
    if (idx === -1) return;
    const item = state.cart[idx];
    const next = item.qty + delta;
    if (next <= 0) {
      state.cart.splice(idx, 1);
    } else {
      if (!item.isCustom) {
        const p = state.products.find(pr => pr.id === item.productId);
        item.qty = p ? Math.min(p.stock, next) : next;
      } else {
        item.qty = Math.min(10, next);
      }
    }
    emit('cart');
  }

  function removeFromCart(key) {
    state.cart = state.cart.filter(i => i.key !== key);
    emit('cart');
  }

  function clearCart() {
    state.cart = [];
    state.activePromo = null;
    state.giftWrap = false;
    state.giftNote = '';
    emit('cart');
  }

  function setGiftOptions(wrap, note) {
    state.giftWrap = !!wrap;
    state.giftNote = typeof note === 'string' ? note : state.giftNote;
    emit('cart');
  }

  function applyPromo(rawCode) {
    const code = (rawCode || '').trim().toUpperCase();
    if (!code) return { ok: false, message: 'Enter a promo code.' };
    const promo = state.promos.find(p => p.code.toUpperCase() === code && p.active);
    if (!promo) return { ok: false, message: `Code "${code}" is invalid or expired.` };
    const subtotal = getCartTotals().subtotalINR;
    if (subtotal < promo.minOrderINR) {
      return {
        ok: false,
        message: `Requires a minimum order of ${formatPrice(promo.minOrderINR)}.`
      };
    }
    state.activePromo = promo.code;
    emit('cart');
    return { ok: true, message: `${promo.code} applied — ${promo.label}!` };
  }

  function removePromo() {
    state.activePromo = null;
    emit('cart');
  }

  function getCartTotals() {
    const count = state.cart.reduce((s, i) => s + i.qty, 0);
    const subtotalINR = state.cart.reduce((s, i) => s + i.unitPriceINR * i.qty, 0);
    let discountINR = 0;
    let appliedPromoObj = null;

    if (state.activePromo && subtotalINR > 0) {
      const p = state.promos.find(pr => pr.code === state.activePromo && pr.active);
      if (p && subtotalINR >= p.minOrderINR) {
        appliedPromoObj = p;
        discountINR = p.type === 'percent'
          ? Math.round(subtotalINR * (p.value / 100))
          : Math.min(subtotalINR, p.value);
      }
    }

    const giftWrapINR = state.giftWrap && count > 0 ? D.GIFT_WRAP_PRICE_INR : 0;
    const afterDiscount = Math.max(0, subtotalINR - discountINR);
    const shippingINR = count === 0 ? 0 : (afterDiscount >= D.FREE_SHIPPING_THRESHOLD_INR ? 0 : D.SHIPPING_FEE_INR);
    const gstINR = Math.round(afterDiscount * D.GST_RATE);
    const totalINR = afterDiscount + giftWrapINR + shippingINR + gstINR;
    const remainingForFreeShipping = Math.max(0, D.FREE_SHIPPING_THRESHOLD_INR - afterDiscount);

    return {
      count,
      subtotalINR,
      discountINR,
      appliedPromoObj,
      giftWrapINR,
      shippingINR,
      gstINR,
      totalINR,
      remainingForFreeShipping
    };
  }

  /* ---- Wishlist ---- */
  function toggleWishlist(productId) {
    const exists = state.wishlist.includes(productId);
    if (exists) {
      state.wishlist = state.wishlist.filter(id => id !== productId);
    } else {
      state.wishlist.push(productId);
    }
    emit('wishlist');
    return !exists;
  }

  /* ---- Reviews ---- */
  function addReview(review) {
    const newRev = {
      id: `rev-${Date.now()}`,
      productId: review.productId,
      author: review.author.trim() || 'Anonymous Patron',
      city: review.city.trim() || 'India',
      rating: Math.max(1, Math.min(5, Number(review.rating) || 5)),
      date: new Date().toISOString().slice(0, 10),
      verified: true,
      helpful: 0,
      title: review.title.trim(),
      body: review.body.trim()
    };
    state.reviews.unshift(newRev);
    emit('reviews');
    return newRev;
  }

  function markReviewHelpful(reviewId) {
    if (state.helpfulVoted.includes(reviewId)) return false;
    const r = state.reviews.find(x => x.id === reviewId);
    if (!r) return false;
    r.helpful += 1;
    state.helpfulVoted.push(reviewId);
    emit('reviews');
    return true;
  }

  /* ---- Orders & Checkout ---- */
  function placeOrder(customer, paymentMethod) {
    const totals = getCartTotals();
    if (!state.cart.length) return null;

    const orderNum = Math.floor(1000 + Math.random() * 9000);
    const order = {
      id: `NEK-2026-${orderNum}`,
      createdAt: new Date().toISOString(),
      customer: deepClone(customer),
      items: deepClone(state.cart),
      subtotalINR: totals.subtotalINR,
      discountINR: totals.discountINR,
      promoCode: totals.appliedPromoObj ? totals.appliedPromoObj.code : null,
      giftWrap: state.giftWrap,
      giftNote: state.giftNote,
      shippingINR: totals.shippingINR,
      gstINR: totals.gstINR,
      totalINR: totals.totalINR,
      paymentMethod,
      status: 'Placed'
    };

    // Reduce stock for catalog products
    state.cart.forEach(item => {
      if (!item.isCustom) {
        const prod = state.products.find(p => p.id === item.productId);
        if (prod) prod.stock = Math.max(0, prod.stock - item.qty);
      }
    });

    state.orders.unshift(order);
    clearCart();
    emit('orders');
    return order;
  }

  function updateOrderStatus(orderId, status) {
    const ord = state.orders.find(o => o.id === orderId);
    if (!ord) return;
    ord.status = status;
    emit('orders');
  }

  /* ---- Newsletter ---- */
  function addSubscriber(email) {
    const clean = (email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    if (state.subscribers.some(s => s.email === clean)) {
      return { ok: true, duplicate: true, message: 'You are already on our private harvest list. Use code WELCOME10 for 10% off.' };
    }
    state.subscribers.unshift({ email: clean, joinedAt: new Date().toISOString() });
    emit('subscribers');
    return { ok: true, duplicate: false, message: 'Welcome to the House! Unlock 10% off with code WELCOME10.' };
  }

  /* ---- Admin CRUD ---- */
  function saveProduct(productData) {
    const existingIdx = state.products.findIndex(p => p.id === productData.id);
    if (existingIdx >= 0) {
      state.products[existingIdx] = Object.assign({}, state.products[existingIdx], productData);
    } else {
      const slug = productData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      state.products.unshift(Object.assign({
        id: `${slug}-${Date.now().toString().slice(-4)}`,
        sku: `NEK-${productData.family.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
        origin: 'Kannauj Atelier',
        distillation: 'Traditional Deg-Bhapka',
        occasion: ['Daily', 'Evening'],
        season: ['All-Season'],
        notes: { top: ['Bergamot'], heart: ['Rose Petal'], base: ['Sandalwood'] },
        metrics: { longevity: 90, sillage: 78, projection: 72, hoursLabel: '14–20 hrs' },
        featured: false,
        isDiscoverySet: false
      }, productData));
    }
    emit('products');
  }

  function deleteProduct(productId) {
    state.products = state.products.filter(p => p.id !== productId);
    state.cart = state.cart.filter(i => i.productId !== productId);
    state.wishlist = state.wishlist.filter(id => id !== productId);
    emit('products');
  }

  function addPromo(promo) {
    const code = (promo.code || '').trim().toUpperCase();
    if (!code) return false;
    state.promos = state.promos.filter(p => p.code !== code);
    state.promos.unshift({
      code,
      type: promo.type === 'flat' ? 'flat' : 'percent',
      value: Math.max(1, Number(promo.value) || 10),
      minOrderINR: Math.max(0, Number(promo.minOrderINR) || 0),
      active: true,
      label: promo.type === 'flat'
        ? `Flat ₹${Number(promo.value)} off above ₹${Number(promo.minOrderINR || 0)}`
        : `${Number(promo.value)}% off${promo.minOrderINR > 0 ? ` above ₹${Number(promo.minOrderINR)}` : ''}`
    });
    emit('promos');
    return true;
  }

  function togglePromo(code) {
    const p = state.promos.find(x => x.code === code);
    if (!p) return;
    p.active = !p.active;
    if (!p.active && state.activePromo === code) state.activePromo = null;
    emit('promos');
  }

  function saveCategory(catData, assignedProductIds) {
    if (!state.categories) state.categories = deepClone(D.FAMILIES.filter(f => f.id !== 'all'));
    const cleanId = (catData.id || catData.name || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanId) return;
    const idx = state.categories.findIndex(c => c.id === cleanId);
    const entry = {
      id: cleanId,
      name: catData.name.trim(),
      desc: (catData.desc || '').trim(),
      image: catData.image || (idx >= 0 ? state.categories[idx].image : '') || '',
      accent: catData.accent || '#C9A25B'
    };
    if (idx >= 0) state.categories[idx] = entry;
    else state.categories.push(entry);

    if (Array.isArray(assignedProductIds)) {
      const idSet = new Set(assignedProductIds);
      state.products.forEach(p => {
        if (idSet.has(p.id)) {
          p.family = cleanId;
        } else if (p.family === cleanId) {
          p.family = 'Oud';
        }
      });
    }
    emit('categories');
  }

  function deleteCategory(catId) {
    if (!state.categories) return;
    state.categories = state.categories.filter(c => c.id !== catId);
    if (state.filters.family === catId) state.filters.family = 'all';
    emit('categories');
  }

  function deletePromo(code) {
    state.promos = state.promos.filter(p => p.code !== code);
    if (state.activePromo === code) state.activePromo = null;
    emit('promos');
  }

  function resetAllData() {
    state = createInitialState();
    emit('reset');
  }

  window.NoorStore = {
    subscribe,
    getState,
    formatPrice,
    calcVariantPriceINR,
    setCurrency,
    setFilter,
    resetFilters,
    getProductRating,
    getFilteredProducts,
    addToCart,
    addCustomBlendToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    setGiftOptions,
    applyPromo,
    removePromo,
    getCartTotals,
    toggleWishlist,
    addReview,
    markReviewHelpful,
    placeOrder,
    updateOrderStatus,
    addSubscriber,
    saveProduct,
    deleteProduct,
    addPromo,
    togglePromo,
    deletePromo,
    saveCategory,
    deleteCategory,
    resetAllData
  };
})();
