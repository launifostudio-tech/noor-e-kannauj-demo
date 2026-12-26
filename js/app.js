/* ============================================================
   Noor-e-Kannauj — Dynamic Storefront Application Engine
   ============================================================ */

(function () {
  const S = window.NoorStore;
  const D = window.NoorData;

  /* Local UI State */
  const cardSelections = {}; // productId -> { volume: '6' }
  let activeModalId = null;
  let reviewStarFilter = 0; // 0 = all
  let selectedVialIdx = 0;

  /* Blender State */
  const blendState = {
    baseId: 'sandalwood',
    heartId: 'damaskrose',
    topId: 'mitti',
    concId: 'pure60',
    volume: '6',
    styleId: 'dipstick',
    engraveName: 'Ruh-e-Amaan'
  };

  /* Quiz State */
  const quizState = {
    step: 0,
    answers: {},
    done: false
  };

  /* Checkout State */
  let checkoutStep = 'details'; // 'details' | 'done'
  let lastPlacedOrder = null;
  let selectedPayment = 'UPI';

  /* Helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function blendHex(hexes, weights) {
    let r = 0, g = 0, b = 0, total = 0;
    hexes.forEach((h, i) => {
      const rgb = hexToRgb(h);
      const w = weights[i] || 1;
      r += rgb.r * w;
      g += rgb.g * w;
      b += rgb.b * w;
      total += w;
    });
    const toH = n => Math.min(255, Math.max(0, Math.round(n / total))).toString(16).padStart(2, '0');
    return `#${toH(r)}${toH(g)}${toH(b)}`;
  }

  function toast(message) {
    const stack = $('#toast-stack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span style="color:var(--gold-bright);">✦</span><span>${esc(message)}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(10px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  /* ---- Drawers & Modals Manager ---- */
  function closeAllOverlays() {
    $('#backdrop').classList.remove('open');
    $$('.drawer.open, .modal.open').forEach(el => el.classList.remove('open'));
    document.body.classList.remove('modal-open');
    activeModalId = null;
  }

  function openOverlay(id) {
    closeAllOverlays();
    const target = $(`#${id}`);
    if (!target) return;
    $('#backdrop').classList.add('open');
    target.classList.add('open');
    document.body.classList.add('modal-open');
    activeModalId = id;
  }

  /* ---- Announcement Bar Rotation ---- */
  function initAnnouncements() {
    const messages = [
      `<span>Complimentary Brass Dipstick with every order · Use code</span> <button class="announcement-code" data-copy-promo="NOOR15">NOOR15</button> <span>for 15% off above ₹1,500</span>`,
      `<span>Free Express Velvet Gift Shipping on orders above ₹2,500 · 100% Alcohol-Free Oils</span>`,
      `<span>New Monsoon &amp; Assam Reserve Harvests Bottled Fresh · Try</span> <button class="announcement-code" data-copy-promo="ROYAL10">ROYAL10</button> <span>for 10% off</span>`
    ];
    let idx = 0;
    const textEl = $('#announcement-text');
    const bar = $('#announcement-bar');

    const bindCopy = () => {
      $$('[data-copy-promo]', textEl).forEach(btn => {
        btn.addEventListener('click', () => {
          const code = btn.dataset.copyPromo;
          if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
          toast(`Promo code "${code}" copied — paste in your bag!`);
        });
      });
    };
    bindCopy();

    const timer = setInterval(() => {
      if (bar.style.display === 'none') return;
      idx = (idx + 1) % messages.length;
      textEl.innerHTML = messages[idx];
      bindCopy();
    }, 5200);

    $('#announcement-close').addEventListener('click', () => {
      bar.style.display = 'none';
      clearInterval(timer);
    });
  }

  /* ---- Header Badges & Scroll ---- */
  function renderHeaderState() {
    const st = S.getState();
    const totals = S.getCartTotals();
    const cartBadge = $('#cart-badge');
    cartBadge.textContent = totals.count;
    cartBadge.classList.toggle('hidden', totals.count === 0);

    const wishBadge = $('#wishlist-badge');
    wishBadge.textContent = st.wishlist.length;
    wishBadge.classList.toggle('hidden', st.wishlist.length === 0);

    $('#currency-select').value = st.currency;
    $('#filter-price-val').textContent = S.formatPrice(Number($('#filter-price').value));
  }

  /* ---- Family Quick-Filter Strip & Dedicated Category Page ---- */
  function openCategoryView(famId) {
    if (famId === 'all') {
      document.body.classList.remove('category-page-active');
      S.resetFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.body.classList.add('category-page-active');
    S.setFilter({
      family: famId,
      intensity: 'all',
      occasion: 'all',
      maxPriceINR: 6000,
      search: ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderFamilies() {
    const st = S.getState();
    const grid = $('#family-grid');
    const allFamilies = [{ id: 'all', name: 'All Ittars', desc: 'Complete seasonal vault', accent: '#C9A25B' }]
      .concat(st.categories || D.FAMILIES.filter(f => f.id !== 'all'));

    grid.innerHTML = allFamilies.map(f => {
      const count = f.id === 'all'
        ? st.products.length
        : st.products.filter(p => p.family === f.id).length;
      const isActive = st.filters.family === f.id;
      return `
        <button class="family-card ${isActive ? 'active' : ''}" data-family="${esc(f.id)}">
          <span class="family-dot" style="background:${f.accent || '#C9A25B'}; color:${f.accent || '#C9A25B'};"></span>
          <span class="family-name">${esc(f.name)}</span>
          <span class="family-desc">${esc(f.desc)} · ${count}</span>
        </button>
      `;
    }).join('');

    $$('[data-family]', grid).forEach(btn => {
      btn.addEventListener('click', () => {
        openCategoryView(btn.dataset.family);
      });
    });

    // Wire Shop by Mood & Occasion cards (resets conflicting filters!)
    $$('[data-mood-filter]').forEach(btn => {
      btn.onclick = () => {
        const fam = btn.dataset.moodFilter;
        $$('[data-mood-filter]').forEach(b => b.classList.toggle('active', b === btn));
        openCategoryView(fam);
      };
    });

    const moodViewAll = $('#mood-view-all');
    if (moodViewAll) {
      moodViewAll.onclick = e => {
        e.preventDefault();
        $$('[data-mood-filter]').forEach(b => b.classList.remove('active'));
        S.resetFilters();
        const el = $('#collection');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    }
  }

  /* ---- Catalog Grid ---- */
  function renderCatalog() {
    const st = S.getState();
    const items = S.getFilteredProducts();
    const grid = $('#product-grid');

    // Sync filter inputs
    $('#filter-intensity').value = st.filters.intensity;
    $('#filter-occasion').value = st.filters.occasion;
    $('#filter-price').value = st.filters.maxPriceINR;
    $('#filter-price-val').textContent = S.formatPrice(st.filters.maxPriceINR);
    $('#filter-sort').value = st.filters.sort;
    if (document.activeElement !== $('#catalog-search')) {
      $('#catalog-search').value = st.filters.search;
    }

    $('#catalog-count').textContent = `Showing ${items.length} of ${st.products.length} artisanal creations`;

    // Active filter chips
    const chips = [];
    if (st.filters.family !== 'all') chips.push({ key: 'family', label: `Family: ${st.filters.family}` });
    if (st.filters.intensity !== 'all') chips.push({ key: 'intensity', label: `Strength: ${st.filters.intensity}` });
    if (st.filters.occasion !== 'all') chips.push({ key: 'occasion', label: `Occasion: ${st.filters.occasion}` });
    if (st.filters.maxPriceINR < 6000) chips.push({ key: 'maxPriceINR', label: `Max: ${S.formatPrice(st.filters.maxPriceINR)}` });
    if (st.filters.search.trim()) chips.push({ key: 'search', label: `"${st.filters.search.trim()}"` });

    $('#active-chips').innerHTML = chips.map(c =>
      `<button class="chip" data-clear-chip="${c.key}">${esc(c.label)} ×</button>`
    ).join('') + (chips.length > 1 ? `<button class="chip" data-clear-chip="ALL">Clear All</button>` : '');

    $$('[data-clear-chip]').forEach(ch => {
      ch.addEventListener('click', () => {
        const k = ch.dataset.clearChip;
        if (k === 'ALL') S.resetFilters();
        else if (k === 'maxPriceINR') S.setFilter({ maxPriceINR: 6000 });
        else if (k === 'search') S.setFilter({ search: '' });
        else S.setFilter({ [k]: 'all' });
      });
    });

    // Dedicated Category Collection View Banner
    let catBanner = $('#category-view-banner');
    if (st.filters.family !== 'all') {
      const catMeta = (st.categories || D.FAMILIES).find(c => c.id === st.filters.family) || {
        id: st.filters.family,
        name: st.filters.family,
        desc: 'Curated creations from this collection.'
      };
      if (!catBanner) {
        catBanner = document.createElement('div');
        catBanner.id = 'category-view-banner';
        catBanner.className = 'category-view-banner';
        grid.parentNode.insertBefore(catBanner, grid);
      }
      catBanner.style.display = 'flex';
      catBanner.innerHTML = `
        <div>
          <span style="font-size:0.7rem; letter-spacing:0.18em; text-transform:uppercase; color:var(--gold);">Category Collection</span>
          <h3>${esc(catMeta.name)}</h3>
          <p>${esc(catMeta.desc)} · ${items.length} creation(s)</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="back-all-collections-btn">← Back to Storefront</button>
      `;
      $('#back-all-collections-btn').onclick = () => {
        $$('[data-mood-filter]').forEach(b => b.classList.remove('active'));
        document.body.classList.remove('category-page-active');
        S.resetFilters();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    } else if (catBanner) {
      catBanner.style.display = 'none';
      document.body.classList.remove('category-page-active');
    }

    if (!items.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <h3 style="font-size:1.8rem; color:var(--text); margin-bottom:8px;">No matching ittars in the vault</h3>
          <p style="margin-bottom:18px;">Try broadening your scent notes, occasion, or price limit.</p>
          <button class="btn btn-outline btn-sm" id="reset-filters-empty">Reset All Filters</button>
        </div>
      `;
      $('#reset-filters-empty').addEventListener('click', () => S.resetFilters());
      return;
    }

    grid.innerHTML = items.map(p => {
      const selVol = cardSelections[p.id]?.volume || '6';
      const priceINR = S.calcVariantPriceINR(p, selVol, 'dipstick');
      const rating = S.getProductRating(p.id);
      const isWished = st.wishlist.includes(p.id);
      const outOfStock = p.stock <= 0;
      const perMl = p.isDiscoverySet ? Math.round(priceINR / 18) : Math.round(priceINR / Number(selVol));

      return `
        <article class="product-card" data-product-id="${p.id}">
          <div class="card-media ${p.isDiscoverySet ? 'is-set' : ''}" data-open-pdp="${p.id}">
            <img src="${esc(p.image)}" alt="${esc(p.name)} — ${esc(p.subtitle)}" loading="lazy" />
            <div class="card-badges">
              ${p.badge ? `<span class="badge-pill badge-gold">${esc(p.badge)}</span>` : ''}
              ${outOfStock ? `<span class="badge-pill badge-low">Sold Out</span>` : (p.stock <= 12 ? `<span class="badge-pill badge-low">Only ${p.stock} left</span>` : '')}
            </div>
            <button class="wish-btn ${isWished ? 'active' : ''}" data-toggle-wish="${p.id}" aria-label="Save ${esc(p.name)} to wishlist">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${isWished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8">
                <path d="M12 20.5C12 20.5 4 15.2 4 9.2C4 6.6 6 4.5 8.5 4.5C10.1 4.5 11.4 5.3 12 6.5C12.6 5.3 13.9 4.5 15.5 4.5C18 4.5 20 6.6 20 9.2C20 15.2 12 20.5 12 20.5Z" />
              </svg>
            </button>
            <div class="quickview-hint">Inspect Notes &amp; Pyramid</div>
          </div>

          <div class="card-body">
            <div class="card-top-row">
              <span>${esc(p.family)} · ${esc(p.intensity)}</span>
              <span class="card-rating">★ ${rating.avg.toFixed(1)} ${rating.count ? `(${rating.count})` : ''}</span>
            </div>
            <h3 class="card-title" data-open-pdp="${p.id}">${esc(p.name)}</h3>
            <p class="card-subtitle">${esc(p.subtitle)}</p>
            <div class="note-tags">
              ${(p.notes?.heart || []).slice(0, 2).concat((p.notes?.base || []).slice(0, 1)).map(n =>
                `<span class="note-tag">${esc(n)}</span>`
              ).join('')}
            </div>

            ${!p.fixedPrice ? `
              <div class="card-sizes" role="group" aria-label="Select bottle volume">
                ${['3', '6', '12'].map(v => `
                  <button type="button" class="size-pill ${selVol === v ? 'active' : ''}" data-card-vol="${p.id}:${v}">${v} ml</button>
                `).join('')}
              </div>
            ` : `
              <div class="card-sizes">
                <span class="size-pill active" style="cursor:default;">6 × 3 ml Walnut Casket</span>
              </div>
            `}

            <div class="card-footer">
              <div class="price-block">
                <div class="price-main">${S.formatPrice(priceINR)}</div>
                <div class="price-sub">${S.formatPrice(perMl)} / ml · ${esc(p.metrics?.hoursLabel || '18+ hrs')}</div>
              </div>
              <button class="btn btn-primary add-btn" data-quick-add="${p.id}" ${outOfStock ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''}>
                ${outOfStock ? 'Sold Out' : '+ Add'}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    // Wire events
    $$('[data-open-pdp]', grid).forEach(el => {
      el.addEventListener('click', () => openProductModal(el.dataset.openPdp));
    });

    $$('[data-toggle-wish]', grid).forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const added = S.toggleWishlist(btn.dataset.toggleWish);
        const p = S.getState().products.find(x => x.id === btn.dataset.toggleWish);
        toast(added ? `Saved "${p.name}" to wishlist` : `Removed from wishlist`);
      });
    });

    $$('[data-card-vol]', grid).forEach(btn => {
      btn.addEventListener('click', () => {
        const [pid, vol] = btn.dataset.cardVol.split(':');
        cardSelections[pid] = { volume: vol };
        renderCatalog();
      });
    });

    $$('[data-quick-add]', grid).forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.quickAdd;
        const vol = cardSelections[pid]?.volume || '6';
        if (S.addToCart(pid, vol, 'dipstick', 1)) {
          const p = S.getState().products.find(x => x.id === pid);
          toast(`Added ${p.name} (${p.isDiscoverySet ? 'Vault' : vol + ' ml'}) to your bag`);
          openCartDrawer();
        }
      });
    });
  }

  /* ---- Custom Attar Blending Studio ---- */
  function renderBlender() {
    const root = $('#blender-root');
    const B = D.BLEND_OPTIONS;
    const base = B.bases.find(x => x.id === blendState.baseId) || B.bases[0];
    const heart = B.hearts.find(x => x.id === blendState.heartId) || B.hearts[0];
    const top = B.tops.find(x => x.id === blendState.topId) || B.tops[0];
    const conc = B.concentrations.find(x => x.id === blendState.concId) || B.concentrations[1];
    const volObj = D.VOLUME_MULTIPLIERS[blendState.volume] || D.VOLUME_MULTIPLIERS['6'];
    const styleObj = D.BOTTLE_STYLES.find(x => x.id === blendState.styleId) || D.BOTTLE_STYLES[0];

    const liquidHex = blendHex([base.color, heart.color, top.color], [0.55, 0.3, 0.15]);
    const liquidDark = blendHex([liquidHex, '#1B0E06'], [0.68, 0.32]);
    const longevity = Math.min(99, Math.max(45, base.longevity + heart.longevity + conc.boostLongevity));
    const sillage = Math.min(99, Math.max(40, base.sillage + heart.sillage + top.sillage + conc.boostSillage));
    const projection = Math.min(98, Math.max(42, Math.round(sillage * 0.92)));
    const priceINR = Math.round(((base.priceINR + heart.priceINR + top.priceINR) * conc.mult * volObj.factor + styleObj.extraINR) / 10) * 10;
    const engrave = (blendState.engraveName || 'Bespoke Ruh').slice(0, 18);

    root.innerHTML = `
      <div class="blender-preview">
        <div class="flacon-stage">
          <div class="flacon-aura" style="background:${liquidHex};"></div>
          <svg class="flacon-svg" viewBox="0 0 240 300" xmlns="http://www.w3.org/2000/svg" aria-label="Custom blended ittar crystal bottle preview">
            <defs>
              <linearGradient id="blendBrass" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#60441F"/>
                <stop offset="30%" stop-color="#E7C986"/>
                <stop offset="56%" stop-color="#B0863E"/>
                <stop offset="82%" stop-color="#F2DA9F"/>
                <stop offset="100%" stop-color="#4E3617"/>
              </linearGradient>
              <linearGradient id="blendLiquid" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${liquidHex}" />
                <stop offset="55%" stop-color="${liquidHex}" />
                <stop offset="100%" stop-color="${liquidDark}" />
              </linearGradient>
              <linearGradient id="blendShine" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.46"/>
                <stop offset="22%" stop-color="#FFFFFF" stop-opacity="0.06"/>
                <stop offset="80%" stop-color="#FFE6B0" stop-opacity="0.04"/>
                <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.28"/>
              </linearGradient>
            </defs>
            <!-- Finial Spire Cap -->
            <path d="M120 12 C124 28 128 40 125 50 L115 50 C112 40 116 28 120 12 Z" fill="url(#blendBrass)"/>
            <circle cx="120" cy="56" r="10" fill="url(#blendBrass)"/>
            <path d="M98 84 L142 84 L147 108 L93 108 Z" fill="url(#blendBrass)"/>
            <rect x="86" y="106" width="68" height="10" rx="4" fill="url(#blendBrass)"/>
            <!-- Octagonal Heavy Crystal Body -->
            <path d="M84 116 L156 116 L186 154 L186 246 L158 278 L82 278 L54 246 L54 154 Z"
                  fill="#1C1410" stroke="#E8C988" stroke-opacity="0.52" stroke-width="1.8"/>
            <!-- Live Blended Liquid -->
            <path d="M90 138 L150 138 L174 164 L174 238 L150 264 L90 264 L66 238 L66 164 Z"
                  fill="url(#blendLiquid)"/>
            <!-- Specular Dipstick inside -->
            <rect x="118" y="118" width="4" height="136" rx="2" fill="#FFFFFF" opacity="0.24"/>
            <!-- Glass Shine -->
            <path d="M84 116 L156 116 L186 154 L186 246 L158 278 L82 278 L54 246 L54 154 Z" fill="url(#blendShine)"/>
            <line x1="72" y1="168" x2="72" y2="234" stroke="#FFFFFF" stroke-opacity="0.52" stroke-width="4" stroke-linecap="round"/>
            <!-- Engraved Brass Label Plate -->
            <rect x="76" y="182" width="88" height="44" rx="4" fill="#130E0A" fill-opacity="0.88" stroke="#D9B76F" stroke-width="1.2"/>
            <text x="120" y="199" text-anchor="middle" fill="#C9A25B" font-size="6.5" letter-spacing="2" font-family="sans-serif">NOOR-E-KANNAUJ</text>
            <text x="120" y="214" text-anchor="middle" fill="#F6EEE2" font-size="9.2" font-family="Georgia, serif" font-style="italic">${esc(engrave)}</text>
          </svg>
        </div>

        <div class="blend-formula-title">${esc(engrave)}</div>
        <div class="blend-formula-sub">${esc(top.name)} · ${esc(heart.name)} · ${esc(base.name)}</div>

        <div class="metrics-stack">
          <div class="metric-row">
            <span class="metric-label">Longevity</span>
            <div class="metric-track"><div class="metric-fill" style="width:${longevity}%;"></div></div>
            <span class="metric-val">${esc(conc.hours)}</span>
          </div>
          <div class="metric-row">
            <span class="metric-label">Sillage</span>
            <div class="metric-track"><div class="metric-fill" style="width:${sillage}%;"></div></div>
            <span class="metric-val">${sillage}%</span>
          </div>
          <div class="metric-row">
            <span class="metric-label">Projection</span>
            <div class="metric-track"><div class="metric-fill" style="width:${projection}%;"></div></div>
            <span class="metric-val">${projection}%</span>
          </div>
        </div>

        <div class="blend-price-row">
          <div style="text-align:left;">
            <span style="font-size:0.7rem; letter-spacing:0.12em; text-transform:uppercase; color:var(--text-muted); display:block;">Bespoke Commission</span>
            <span style="font-size:0.8rem; color:var(--text-soft);">${volObj.label} · ${esc(conc.name)}</span>
          </div>
          <div class="blend-price-val">${S.formatPrice(priceINR)}</div>
        </div>

        <button class="btn btn-primary btn-full" id="add-blend-btn">Bottle &amp; Add to Bag</button>
      </div>

      <div class="blender-controls">
        <div class="blend-step">
          <div class="blend-step-head">
            <h4 class="blend-step-title">1. Foundation Base Oil</h4>
            <span class="blend-step-tag">55% of Formula</span>
          </div>
          <div class="blend-opts">
            ${B.bases.map(o => `
              <button type="button" class="blend-opt ${o.id === blendState.baseId ? 'active' : ''}" data-blend-base="${o.id}">
                <span class="blend-swatch" style="background:${o.color};"></span>
                <span>
                  <span class="blend-opt-name">${esc(o.name)}</span>
                  <span class="blend-opt-vibe">${esc(o.vibe)}</span>
                  <span class="blend-opt-price">+ ${S.formatPrice(o.priceINR)}</span>
                </span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="blend-step">
          <div class="blend-step-head">
            <h4 class="blend-step-title">2. Sacred Heart Absolute</h4>
            <span class="blend-step-tag">30% of Formula</span>
          </div>
          <div class="blend-opts">
            ${B.hearts.map(o => `
              <button type="button" class="blend-opt ${o.id === blendState.heartId ? 'active' : ''}" data-blend-heart="${o.id}">
                <span class="blend-swatch" style="background:${o.color};"></span>
                <span>
                  <span class="blend-opt-name">${esc(o.name)}</span>
                  <span class="blend-opt-vibe">${esc(o.vibe)}</span>
                  <span class="blend-opt-price">+ ${S.formatPrice(o.priceINR)}</span>
                </span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="blend-step">
          <div class="blend-step-head">
            <h4 class="blend-step-title">3. Luminous Opening Note</h4>
            <span class="blend-step-tag">15% of Formula</span>
          </div>
          <div class="blend-opts">
            ${B.tops.map(o => `
              <button type="button" class="blend-opt ${o.id === blendState.topId ? 'active' : ''}" data-blend-top="${o.id}">
                <span class="blend-swatch" style="background:${o.color};"></span>
                <span>
                  <span class="blend-opt-name">${esc(o.name)}</span>
                  <span class="blend-opt-vibe">${esc(o.vibe)}</span>
                  <span class="blend-opt-price">+ ${S.formatPrice(o.priceINR)}</span>
                </span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="blend-step">
          <div class="blend-step-head">
            <h4 class="blend-step-title">4. Strength &amp; Flacon</h4>
            <span class="blend-step-tag">Tailored to You</span>
          </div>
          <div class="blend-inline-row" style="margin-bottom:12px;">
            ${B.concentrations.map(c => `
              <button type="button" class="size-pill ${c.id === blendState.concId ? 'active' : ''}" data-blend-conc="${c.id}" style="padding:10px 8px;">
                <div>${esc(c.name.split(' (')[0])}</div>
                <div style="font-size:0.65rem; opacity:0.75;">${esc(c.hours)}</div>
              </button>
            `).join('')}
          </div>
          <div class="blend-inline-row" style="grid-template-columns: repeat(4, minmax(0, 1fr));">
            ${['3', '6', '12', '24'].map(v => `
              <button type="button" class="size-pill ${blendState.volume === v ? 'active' : ''}" data-blend-vol="${v}">${v} ml</button>
            `).join('')}
          </div>
        </div>

        <div class="blend-step">
          <div class="blend-step-head">
            <h4 class="blend-step-title">5. Engrave Your Crystal Label</h4>
            <span class="blend-step-tag">Complimentary</span>
          </div>
          <input type="text" class="engrave-input" id="blend-engrave-input" maxlength="18" value="${esc(blendState.engraveName)}" placeholder="Enter custom label name..." />
        </div>
      </div>
    `;

    $$('[data-blend-base]', root).forEach(b => b.addEventListener('click', () => { blendState.baseId = b.dataset.blendBase; renderBlender(); }));
    $$('[data-blend-heart]', root).forEach(b => b.addEventListener('click', () => { blendState.heartId = b.dataset.blendHeart; renderBlender(); }));
    $$('[data-blend-top]', root).forEach(b => b.addEventListener('click', () => { blendState.topId = b.dataset.blendTop; renderBlender(); }));
    $$('[data-blend-conc]', root).forEach(b => b.addEventListener('click', () => { blendState.concId = b.dataset.blendConc; renderBlender(); }));
    $$('[data-blend-vol]', root).forEach(b => b.addEventListener('click', () => { blendState.volume = b.dataset.blendVol; renderBlender(); }));

    const engraveInput = $('#blend-engrave-input', root);
    engraveInput.addEventListener('input', e => {
      blendState.engraveName = e.target.value;
      const safe = (e.target.value || 'Bespoke Ruh').slice(0, 18);
      const svgText = root.querySelectorAll('.flacon-svg text')[1];
      if (svgText) svgText.textContent = safe;
      const titleEl = root.querySelector('.blend-formula-title');
      if (titleEl) titleEl.textContent = safe;
    });

    $('#add-blend-btn', root).addEventListener('click', () => {
      const label = (blendState.engraveName || 'Bespoke Ruh').trim().slice(0, 18);
      S.addCustomBlendToCart({
        productId: 'custom-blend',
        name: `Bespoke: ${label}`,
        subtitle: `${top.name} + ${heart.name} + ${base.name}`,
        formulaColor: liquidHex,
        image: '',
        volume: blendState.volume,
        styleId: blendState.styleId,
        styleName: `${conc.name}`,
        unitPriceINR: priceINR
      });
      toast(`Custom blend "${label}" bottled & added to your bag!`);
      openCartDrawer();
    });
  }

  /* ---- Fragrance Finder Quiz ---- */
  function scoreProductForQuiz(p, ans) {
    let score = 62;
    const moodMap = {
      regal: ['Oud', 'Amber'],
      romantic: ['Floral', 'Amber'],
      serene: ['Musk', 'Earth'],
      nostalgic: ['Earth', 'Oud']
    };
    if (moodMap[ans.mood]?.includes(p.family)) score += 16;
    if ((p.occasion || []).includes(ans.occasion)) score += 10;
    if (p.intensity === ans.intensity) score += 7;
    if ((p.season || []).includes(ans.season) || (p.season || []).includes('All-Season')) score += 4;
    return Math.min(99, score);
  }

  function renderQuiz() {
    const root = $('#quiz-root');
    const steps = D.QUIZ_STEPS;

    if (quizState.done) {
      const ranked = S.getState().products
        .filter(p => !p.isDiscoverySet)
        .map(p => ({ p, score: scoreProductForQuiz(p, quizState.answers) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      root.innerHTML = `
        <div class="quiz-progress">
          ${steps.map(() => `<div class="quiz-prog-bar done"></div>`).join('')}
        </div>
        <h3 class="quiz-q-title">Your Personal <em style="color:var(--gold-bright);">Ruh</em> Pairings</h3>
        <p class="quiz-q-sub">Tailored for a <strong>${esc(quizState.answers.mood)}</strong> aura · ${esc(quizState.answers.occasion)} · ${esc(quizState.answers.season)}</p>
        <div class="quiz-results-grid">
          ${ranked.map(({ p, score }) => `
            <div class="match-card">
              <div class="match-card-img">
                <img src="${esc(p.image)}" alt="${esc(p.name)}" />
                <span class="match-score">${score}% Match</span>
              </div>
              <div class="match-body">
                <h4>${esc(p.name)}</h4>
                <p>${esc(p.subtitle)} · ${S.formatPrice(p.basePriceINR)}</p>
                <div style="display:flex; gap:8px; margin-top:auto;">
                  <button class="btn btn-primary btn-sm" style="flex:1;" data-quiz-add="${p.id}">Add 6 ml</button>
                  <button class="btn btn-ghost btn-sm" data-quiz-view="${p.id}">Notes</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="quiz-nav" style="justify-content:center;">
          <button class="btn btn-outline btn-sm" id="quiz-restart-btn">Retake Scent Quiz</button>
        </div>
      `;

      $$('[data-quiz-add]', root).forEach(b => b.addEventListener('click', () => {
        S.addToCart(b.dataset.quizAdd, '6', 'dipstick', 1);
        toast('Recommended ittar added to bag');
        openCartDrawer();
      }));
      $$('[data-quiz-view]', root).forEach(b => b.addEventListener('click', () => openProductModal(b.dataset.quizView)));
      $('#quiz-restart-btn', root).addEventListener('click', () => {
        quizState.step = 0;
        quizState.answers = {};
        quizState.done = false;
        renderQuiz();
      });
      return;
    }

    const q = steps[quizState.step];
    const currentVal = quizState.answers[q.id];

    root.innerHTML = `
      <div class="quiz-progress">
        ${steps.map((_, i) => `<div class="quiz-prog-bar ${i < quizState.step ? 'done' : (i === quizState.step ? 'active' : '')}"></div>`).join('')}
      </div>
      <div style="text-align:center; font-size:0.72rem; letter-spacing:0.18em; text-transform:uppercase; color:var(--gold); margin-bottom:8px;">
        Step ${quizState.step + 1} of ${steps.length}
      </div>
      <h3 class="quiz-q-title">${esc(q.title)}</h3>
      <p class="quiz-q-sub">${esc(q.subtitle)}</p>
      <div class="quiz-options">
        ${q.options.map(opt => `
          <button type="button" class="quiz-option ${currentVal === opt.value ? 'selected' : ''}" data-quiz-pick="${opt.value}">
            <h4>${esc(opt.label)}</h4>
            <p>${esc(opt.desc)}</p>
          </button>
        `).join('')}
      </div>
      <div class="quiz-nav">
        <button class="btn btn-ghost btn-sm" id="quiz-back-btn" ${quizState.step === 0 ? 'disabled style="opacity:0.35;"' : ''}>← Back</button>
        <span style="font-size:0.76rem; color:var(--text-muted);">Choose any card to continue</span>
      </div>
    `;

    $$('[data-quiz-pick]', root).forEach(btn => {
      btn.addEventListener('click', () => {
        quizState.answers[q.id] = btn.dataset.quizPick;
        if (quizState.step + 1 >= steps.length) quizState.done = true;
        else quizState.step += 1;
        renderQuiz();
      });
    });

    const back = $('#quiz-back-btn', root);
    if (back && quizState.step > 0) {
      back.addEventListener('click', () => {
        quizState.step -= 1;
        renderQuiz();
      });
    }
  }

  /* ---- Discovery Vault Spotlight ---- */
  function renderSpotlight() {
    const root = $('#spotlight-root');
    const set = S.getState().products.find(p => p.isDiscoverySet);
    if (!set) { root.innerHTML = ''; return; }
    const vials = set.setContents || [];
    const activeVial = vials[selectedVialIdx] || vials[0];

    root.innerHTML = `
      <div class="spotlight-card">
        <div class="spotlight-media">
          <img src="${esc(set.image)}" alt="${esc(set.name)}" />
        </div>
        <div class="spotlight-body">
          <div class="eyebrow" style="justify-content:flex-start; margin-bottom:10px;">Heirloom Gifting</div>
          <h2 class="section-title" style="font-size:clamp(1.9rem, 3.2vw, 2.75rem);">${esc(set.name)}</h2>
          <p class="section-desc" style="margin-bottom:10px;">${esc(set.description)}</p>
          <div class="vial-grid">
            ${vials.map((v, idx) => `
              <button type="button" class="vial-pill ${idx === selectedVialIdx ? 'active' : ''}" data-vial-idx="${idx}">
                <span class="vial-color" style="background:${v.color};"></span>
                <span class="vial-name">${esc(v.name.split(' ')[0])} ${esc(v.name.split(' ')[1] || '')}</span>
              </button>
            `).join('')}
          </div>
          ${activeVial ? `
            <div class="vial-note-preview">
              <strong style="color:var(--gold-bright);">Vial 0${selectedVialIdx + 1} · ${esc(activeVial.name)}</strong><br/>
              ${esc(activeVial.family)} Family — ${esc(activeVial.note)}
            </div>
          ` : ''}
          <div style="display:flex; align-items:center; gap:18px; flex-wrap:wrap;">
            <div>
              <div style="font-family:var(--font-display); font-size:2rem; color:var(--gold-bright); line-height:1;">${S.formatPrice(set.basePriceINR)}</div>
              <div style="font-size:0.72rem; color:var(--text-muted);">Free velvet gift wrap included</div>
            </div>
            <button class="btn btn-primary" id="spotlight-add-btn">Add Discovery Vault</button>
          </div>
        </div>
      </div>
    `;

    $$('[data-vial-idx]', root).forEach(b => {
      b.addEventListener('click', () => {
        selectedVialIdx = Number(b.dataset.vialIdx);
        renderSpotlight();
      });
    });

    $('#spotlight-add-btn', root).addEventListener('click', () => {
      S.addToCart(set.id, 'Set', 'dipstick', 1);
      toast('Royal Discovery Vault added to your bag');
      openCartDrawer();
    });
  }

  /* ---- Reviews Section ---- */
  function renderReviews() {
    const st = S.getState();
    const root = $('#reviews-root');
    const total = st.reviews.length;
    const avg = total ? (st.reviews.reduce((a, b) => a + b.rating, 0) / total).toFixed(1) : '0.0';
    const dist = [5, 4, 3, 2, 1].map(star => ({
      star,
      count: st.reviews.filter(r => r.rating === star).length
    }));
    const shown = reviewStarFilter ? st.reviews.filter(r => r.rating === reviewStarFilter) : st.reviews;

    root.innerHTML = `
      <aside class="reviews-summary">
        <div class="big-rating">${avg}</div>
        <div class="stars">★★★★★</div>
        <div style="font-size:0.8rem; color:var(--text-muted); margin-top:4px;">Based on ${total} verified reviews</div>
        <div class="rating-bars">
          ${dist.map(d => {
            const pct = total ? Math.round((d.count / total) * 100) : 0;
            return `
              <div class="r-bar-row" data-star-filter="${d.star}" style="${reviewStarFilter === d.star ? 'color:var(--gold-bright);' : ''}">
                <span>${d.star} ★</span>
                <div class="metric-track"><div class="metric-fill" style="width:${pct}%;"></div></div>
                <span style="text-align:right;" class="mono">${d.count}</span>
              </div>
            `;
          }).join('')}
        </div>
        ${reviewStarFilter ? `<button class="btn btn-ghost btn-sm btn-full" id="clear-star-filter" style="margin-bottom:10px;">Show All Ratings</button>` : ''}
        <button class="btn btn-primary btn-sm btn-full" id="open-write-review-btn">Write a Review</button>
      </aside>

      <div class="reviews-grid">
        ${shown.length ? shown.map(r => {
          const prod = st.products.find(p => p.id === r.productId);
          const voted = st.helpfulVoted.includes(r.id);
          return `
            <article class="review-card">
              <div class="review-head">
                <div>
                  <div class="review-author">${esc(r.author)}</div>
                  <div class="review-meta">${esc(r.city)} · ${esc(r.date)} ${r.verified ? '· <span style="color:#8ad4a4;">Verified Patron</span>' : ''}</div>
                </div>
                <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
              </div>
              ${prod ? `<span class="review-product-tag">${esc(prod.name)}</span>` : ''}
              <h4 class="review-title">${esc(r.title)}</h4>
              <p class="review-body">${esc(r.body)}</p>
              <div class="review-foot">
                <span>Helpful to ${r.helpful} collectors</span>
                <button class="helpful-btn ${voted ? 'voted' : ''}" data-helpful="${r.id}">${voted ? '✓ Thanked' : 'Helpful?'}</button>
              </div>
            </article>
          `;
        }).join('') : `<div class="empty-state" style="grid-column:1/-1;">No reviews with ${reviewStarFilter} stars yet.</div>`}
      </div>
    `;

    $$('[data-star-filter]', root).forEach(el => {
      el.addEventListener('click', () => {
        const s = Number(el.dataset.starFilter);
        reviewStarFilter = reviewStarFilter === s ? 0 : s;
        renderReviews();
      });
    });
    const clr = $('#clear-star-filter', root);
    if (clr) clr.addEventListener('click', () => { reviewStarFilter = 0; renderReviews(); });

    $('#open-write-review-btn', root).addEventListener('click', () => openWriteReviewModal());
    $$('[data-helpful]', root).forEach(b => {
      b.addEventListener('click', () => {
        if (S.markReviewHelpful(b.dataset.helpful)) toast('Thank you for rating this review!');
      });
    });
  }

  function openWriteReviewModal(defaultProductId) {
    const st = S.getState();
    let pickedRating = 5;
    $('#review-modal-body').innerHTML = `
      <form id="write-review-form" class="form-grid">
        <div class="field full">
          <label>Select Ittar</label>
          <select name="productId">
            ${st.products.map(p => `<option value="${p.id}" ${p.id === defaultProductId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Your Name</label>
          <input name="author" required placeholder="e.g. Sana Farooqui" />
        </div>
        <div class="field">
          <label>City</label>
          <input name="city" required placeholder="e.g. Lucknow" />
        </div>
        <div class="field full">
          <label>Your Rating</label>
          <div class="star-picker" id="star-picker">
            ${[1, 2, 3, 4, 5].map(n => `<span data-star="${n}" class="active">★</span>`).join('')}
          </div>
        </div>
        <div class="field full">
          <label>Headline</label>
          <input name="title" required placeholder="Short impression..." />
        </div>
        <div class="field full">
          <label>Detailed Notes</label>
          <textarea name="body" rows="3" required placeholder="How did it evolve on your skin? Share longevity, sillage, or gifting impressions..."></textarea>
        </div>
        <div class="field full">
          <button type="submit" class="btn btn-primary btn-full">Publish Review</button>
        </div>
      </form>
    `;

    $$('[data-star]', $('#star-picker')).forEach(sp => {
      sp.addEventListener('click', () => {
        pickedRating = Number(sp.dataset.star);
        $$('[data-star]', $('#star-picker')).forEach(x => {
          x.classList.toggle('active', Number(x.dataset.star) <= pickedRating);
        });
      });
    });

    $('#write-review-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      S.addReview({
        productId: fd.get('productId'),
        author: fd.get('author'),
        city: fd.get('city'),
        rating: pickedRating,
        title: fd.get('title'),
        body: fd.get('body')
      });
      closeAllOverlays();
      toast('Your review has been recorded in our Patron Ledger!');
      $('#reviews').scrollIntoView({ behavior: 'smooth' });
    });

    openOverlay('review-modal');
  }

  /* ---- Product Detail Modal ---- */
  function openProductModal(productId) {
    const p = S.getState().products.find(x => x.id === productId);
    if (!p) return;
    let vol = cardSelections[p.id]?.volume || '6';
    let styleId = 'dipstick';
    let qty = 1;

    function paint() {
      const st = S.getState();
      const priceINR = S.calcVariantPriceINR(p, vol, styleId);
      const rating = S.getProductRating(p.id);
      const isWished = st.wishlist.includes(p.id);
      const revs = st.reviews.filter(r => r.productId === p.id).slice(0, 2);

      $('#pdp-head-title').textContent = p.name;
      $('#pdp-body').innerHTML = `
        <div class="pdp-grid">
          <div>
            <div class="pdp-media">
              <img src="${esc(p.image)}" alt="${esc(p.name)}" />
            </div>
            <div style="margin-top:14px; font-size:0.78rem; color:var(--text-muted); display:grid; gap:5px;">
              <div><strong style="color:var(--gold);">Origin:</strong> ${esc(p.origin)}</div>
              <div><strong style="color:var(--gold);">Craft:</strong> ${esc(p.distillation)}</div>
              <div><strong style="color:var(--gold);">SKU:</strong> <span class="mono">${esc(p.sku)}</span> · ${p.stock} in vault</div>
            </div>
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; font-size:0.76rem; color:var(--gold); text-transform:uppercase; letter-spacing:0.12em;">
              <span>${esc(p.family)} · ${esc(p.concentration)}</span>
              <span>★ ${rating.avg.toFixed(1)} (${rating.count} reviews)</span>
            </div>
            <h2 style="font-size:2.1rem; margin-bottom:4px;">${esc(p.name)}</h2>
            <p style="font-size:0.9rem; color:var(--text-muted); margin:0 0 14px;">${esc(p.subtitle)}</p>
            <p style="font-size:0.9rem; color:var(--text-soft); line-height:1.68; margin:0 0 16px;">${esc(p.description)}</p>

            <div class="pyramid">
              <div class="pyramid-row"><span class="pyramid-tier">Top</span><span>${(p.notes?.top || []).map(esc).join(' · ')}</span></div>
              <div class="pyramid-row"><span class="pyramid-tier">Heart</span><span>${(p.notes?.heart || []).map(esc).join(' · ')}</span></div>
              <div class="pyramid-row"><span class="pyramid-tier">Base</span><span>${(p.notes?.base || []).map(esc).join(' · ')}</span></div>
            </div>

            <div class="metrics-stack">
              <div class="metric-row">
                <span class="metric-label">Longevity</span>
                <div class="metric-track"><div class="metric-fill" style="width:${p.metrics?.longevity || 90}%;"></div></div>
                <span class="metric-val">${esc(p.metrics?.hoursLabel || '18+ hrs')}</span>
              </div>
              <div class="metric-row">
                <span class="metric-label">Sillage</span>
                <div class="metric-track"><div class="metric-fill" style="width:${p.metrics?.sillage || 80}%;"></div></div>
                <span class="metric-val">${p.metrics?.sillage || 80}%</span>
              </div>
            </div>

            ${!p.fixedPrice ? `
              <div style="font-size:0.7rem; letter-spacing:0.14em; text-transform:uppercase; color:var(--text-muted); margin-bottom:8px;">Bottle Volume</div>
              <div class="card-sizes" style="margin-bottom:14px;">
                ${['3', '6', '12', '24'].map(v => `
                  <button type="button" class="size-pill ${vol === v ? 'active' : ''}" data-pdp-vol="${v}">${v} ml</button>
                `).join('')}
              </div>
            ` : ''}

            <div style="font-size:0.7rem; letter-spacing:0.14em; text-transform:uppercase; color:var(--text-muted);">Vessel &amp; Applicator</div>
            <div class="style-grid">
              ${D.BOTTLE_STYLES.map(stOpt => `
                <button type="button" class="style-opt ${styleId === stOpt.id ? 'active' : ''}" data-pdp-style="${stOpt.id}">
                  <strong>${esc(stOpt.name)}</strong>
                  <span>${stOpt.extraINR ? `+ ${S.formatPrice(stOpt.extraINR)}` : 'Included'}</span>
                </button>
              `).join('')}
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding-top:14px; border-top:1px solid var(--border-subtle); flex-wrap:wrap;">
              <div>
                <div style="font-family:var(--font-display); font-size:2rem; color:var(--gold-bright); line-height:1;">${S.formatPrice(priceINR * qty)}</div>
                <div style="font-size:0.72rem; color:var(--text-muted);">Inclusive of luxury box</div>
              </div>
              <div style="display:flex; gap:10px; align-items:center;">
                <div class="qty-stepper">
                  <button type="button" id="pdp-qty-minus">−</button>
                  <span>${qty}</span>
                  <button type="button" id="pdp-qty-plus">+</button>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="pdp-add-btn" ${p.stock <= 0 ? 'disabled' : ''}>${p.stock <= 0 ? 'Sold Out' : 'Add to Bag'}</button>
                <button type="button" class="icon-btn ${isWished ? 'active' : ''}" id="pdp-wish-btn" aria-label="Toggle wishlist" style="${isWished ? 'color:#e25f73;border-color:#e25f73;' : ''}">♥</button>
              </div>
            </div>

            ${revs.length ? `
              <div style="margin-top:22px; padding-top:16px; border-top:1px solid var(--border-subtle);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                  <span style="font-size:0.74rem; letter-spacing:0.12em; text-transform:uppercase; color:var(--gold);">Recent Impressions</span>
                  <button type="button" class="remove-link" id="pdp-write-rev">Write one</button>
                </div>
                ${revs.map(r => `
                  <div style="background:var(--bg); border-radius:10px; padding:10px 12px; margin-bottom:8px; font-size:0.8rem;">
                    <div style="display:flex; justify-content:space-between;"><strong>${esc(r.author)}</strong><span class="stars" style="font-size:0.75rem;">${'★'.repeat(r.rating)}</span></div>
                    <p style="margin:4px 0 0; color:var(--text-soft);">${esc(r.body)}</p>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      `;

      $$('[data-pdp-vol]', $('#pdp-body')).forEach(b => b.addEventListener('click', () => { vol = b.dataset.pdpVol; paint(); }));
      $$('[data-pdp-style]', $('#pdp-body')).forEach(b => b.addEventListener('click', () => { styleId = b.dataset.pdpStyle; paint(); }));
      $('#pdp-qty-minus').addEventListener('click', () => { qty = Math.max(1, qty - 1); paint(); });
      $('#pdp-qty-plus').addEventListener('click', () => { qty = Math.min(Math.max(1, p.stock), qty + 1); paint(); });
      $('#pdp-wish-btn').addEventListener('click', () => { S.toggleWishlist(p.id); paint(); });
      $('#pdp-add-btn').addEventListener('click', () => {
        S.addToCart(p.id, vol, styleId, qty);
        toast(`Added ${qty} × ${p.name} to your bag`);
        openCartDrawer();
      });
      const wr = $('#pdp-write-rev');
      if (wr) wr.addEventListener('click', () => openWriteReviewModal(p.id));
    }

    paint();
    openOverlay('pdp-modal');
  }

  /* ---- Shopping Bag Drawer ---- */
  function renderCart() {
    const st = S.getState();
    const totals = S.getCartTotals();
    const pct = Math.min(100, Math.round(((D.FREE_SHIPPING_THRESHOLD_INR - totals.remainingForFreeShipping) / D.FREE_SHIPPING_THRESHOLD_INR) * 100));

    $('#shipping-meter').innerHTML = totals.remainingForFreeShipping > 0
      ? `Add <strong style="color:var(--gold-bright);">${S.formatPrice(totals.remainingForFreeShipping)}</strong> more for <strong>Free Velvet Express Shipping</strong><div class="shipping-bar"><div class="shipping-bar-fill" style="width:${pct}%;"></div></div>`
      : `<span style="color:#8ad4a4;">✦ Unlocked! Complimentary Velvet Express Shipping</span><div class="shipping-bar"><div class="shipping-bar-fill" style="width:100%;"></div></div>`;

    const body = $('#cart-body');
    const foot = $('#cart-foot');

    if (!st.cart.length) {
      body.innerHTML = `
        <div class="drawer-empty">
          <div style="font-size:2.4rem; color:var(--gold); margin-bottom:10px;">✦</div>
          <h4 style="font-size:1.5rem; color:var(--text); margin-bottom:6px;">Your bag awaits its first ruh</h4>
          <p style="font-size:0.86rem;">Explore our aged Assam oud, sunrise roses, or compose a bespoke bottle in the Apothecary Lab.</p>
          <button class="btn btn-outline btn-sm" id="empty-shop-btn" style="margin-top:12px;">Browse Collection</button>
        </div>
      `;
      $('#empty-shop-btn').addEventListener('click', () => {
        closeAllOverlays();
        $('#collection').scrollIntoView({ behavior: 'smooth' });
      });
      foot.innerHTML = '';
      return;
    }

    body.innerHTML = `
      ${st.cart.map(item => `
        <div class="cart-item">
          <div class="cart-thumb">
            ${item.isCustom
              ? `<div style="width:100%;height:100%;display:grid;place-items:center;background:radial-gradient(circle, ${item.formulaColor}, #140d09);font-size:0.65rem;color:#fff;font-family:var(--font-display);text-align:center;padding:6px;">BESPOKE<br/>RUH</div>`
              : `<img src="${esc(item.image)}" alt="${esc(item.name)}" />`}
          </div>
          <div>
            <div class="cart-item-name">${esc(item.name)}</div>
            <div class="cart-item-meta">${esc(item.volume)} ml · ${esc(item.styleName)} ${item.isCustom ? `<br/><em>${esc(item.subtitle)}</em>` : ''}</div>
            <div class="cart-item-row">
              <div class="qty-stepper">
                <button type="button" data-cart-dec="${item.key}">−</button>
                <span>${item.qty}</span>
                <button type="button" data-cart-inc="${item.key}">+</button>
              </div>
              <div style="text-align:right;">
                <div class="mono" style="color:var(--gold-bright); font-size:0.86rem;">${S.formatPrice(item.unitPriceINR * item.qty)}</div>
                <button type="button" class="remove-link" data-cart-rm="${item.key}">Remove</button>
              </div>
            </div>
          </div>
        </div>
      `).join('')}

      <div class="drawer-addons">
        <label class="gift-toggle">
          <span>🎁 Silk Ribbon Gift Box &amp; Card (+ ${S.formatPrice(D.GIFT_WRAP_PRICE_INR)})</span>
          <input type="checkbox" id="gift-wrap-check" ${st.giftWrap ? 'checked' : ''} />
        </label>
        ${st.giftWrap ? `<input type="text" id="gift-note-input" placeholder="Handwritten gift message..." value="${esc(st.giftNote)}" style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:9px 12px;font-size:0.82rem;outline:none;" />` : ''}
        <div>
          <form class="promo-row" id="promo-form">
            <input type="text" id="promo-input" placeholder="Promo code (e.g. NOOR15)" value="${esc(st.activePromo || '')}" />
            <button type="submit" class="btn btn-outline btn-sm">Apply</button>
          </form>
          <div id="promo-msg" style="font-size:0.74rem; margin-top:5px; color:var(--text-muted);">
            ${totals.appliedPromoObj
              ? `<span style="color:#8ad4a4;">✓ ${esc(totals.appliedPromoObj.code)}: ${esc(totals.appliedPromoObj.label)}</span> <button type="button" id="remove-promo-btn" class="remove-link" style="margin-left:6px;">Remove</button>`
              : `Try: <code class="mono" style="color:var(--gold);">NOOR15</code> or <code class="mono" style="color:var(--gold);">ROYAL10</code>`}
          </div>
        </div>
      </div>
    `;

    foot.innerHTML = `
      <div class="totals-list">
        <div class="totals-row"><span>Subtotal</span><span class="mono">${S.formatPrice(totals.subtotalINR)}</span></div>
        ${totals.discountINR > 0 ? `<div class="totals-row discount"><span>Promo (${esc(st.activePromo)})</span><span class="mono">− ${S.formatPrice(totals.discountINR)}</span></div>` : ''}
        ${totals.giftWrapINR > 0 ? `<div class="totals-row"><span>Gift Box</span><span class="mono">${S.formatPrice(totals.giftWrapINR)}</span></div>` : ''}
        <div class="totals-row"><span>Shipping</span><span class="mono">${totals.shippingINR === 0 ? 'Complimentary' : S.formatPrice(totals.shippingINR)}</span></div>
        <div class="totals-row"><span>Est. GST (12%)</span><span class="mono">${S.formatPrice(totals.gstINR)}</span></div>
        <div class="totals-row grand"><span>Total</span><span>${S.formatPrice(totals.totalINR)}</span></div>
      </div>
      <button class="btn btn-primary btn-full" id="proceed-checkout-btn">Proceed to Checkout</button>
    `;

    $$('[data-cart-dec]', body).forEach(b => b.addEventListener('click', () => S.updateCartQty(b.dataset.cartDec, -1)));
    $$('[data-cart-inc]', body).forEach(b => b.addEventListener('click', () => S.updateCartQty(b.dataset.cartInc, 1)));
    $$('[data-cart-rm]', body).forEach(b => b.addEventListener('click', () => S.removeFromCart(b.dataset.cartRm)));

    $('#gift-wrap-check', body).addEventListener('change', e => S.setGiftOptions(e.target.checked, st.giftNote));
    const gn = $('#gift-note-input', body);
    if (gn) gn.addEventListener('input', e => S.setGiftOptions(true, e.target.value));

    $('#promo-form', body).addEventListener('submit', e => {
      e.preventDefault();
      const res = S.applyPromo($('#promo-input').value);
      toast(res.message);
      if (!res.ok) $('#promo-msg').innerHTML = `<span style="color:#f19696;">${esc(res.message)}</span>`;
    });

    const rmPromo = $('#remove-promo-btn', body);
    if (rmPromo) rmPromo.addEventListener('click', () => S.removePromo());

    $('#proceed-checkout-btn', foot).addEventListener('click', () => {
      checkoutStep = 'details';
      openCheckoutModal();
    });
  }

  function openCartDrawer() {
    renderCart();
    openOverlay('cart-drawer');
  }

  /* ---- Wishlist Drawer ---- */
  function renderWishlist() {
    const st = S.getState();
    const list = st.wishlist.map(id => st.products.find(p => p.id === id)).filter(Boolean);
    const body = $('#wishlist-body');

    if (!list.length) {
      body.innerHTML = `<div class="drawer-empty"><p>Tap the heart on any creation to save it here for later.</p></div>`;
      return;
    }

    body.innerHTML = list.map(p => `
      <div class="cart-item">
        <div class="cart-thumb"><img src="${esc(p.image)}" alt="${esc(p.name)}" /></div>
        <div>
          <div class="cart-item-name">${esc(p.name)}</div>
          <div class="cart-item-meta">${esc(p.subtitle)} · ${S.formatPrice(p.basePriceINR)}</div>
          <div style="display:flex; gap:8px; margin-top:6px;">
            <button class="btn btn-primary btn-sm" data-wish-move="${p.id}">Move to Bag</button>
            <button class="remove-link" data-wish-rm="${p.id}">Remove</button>
          </div>
        </div>
      </div>
    `).join('');

    $$('[data-wish-move]', body).forEach(b => b.addEventListener('click', () => {
      S.addToCart(b.dataset.wishMove, '6', 'dipstick', 1);
      S.toggleWishlist(b.dataset.wishMove);
      toast('Moved to shopping bag');
      openCartDrawer();
    }));
    $$('[data-wish-rm]', body).forEach(b => b.addEventListener('click', () => {
      S.toggleWishlist(b.dataset.wishRm);
      renderWishlist();
    }));
  }

  /* ---- Multi-Step Express Checkout Modal ---- */
  function openCheckoutModal() {
    const totals = S.getCartTotals();
    const body = $('#checkout-body');
    const title = $('#checkout-head-title');

    if (checkoutStep === 'done' && lastPlacedOrder) {
      const o = lastPlacedOrder;
      title.textContent = 'Order Confirmed';
      body.innerHTML = `
        <div id="printable-receipt" style="text-align:center;">
          <div style="width:56px;height:56px;margin:0 auto 14px;border-radius:50%;background:rgba(78,140,103,0.2);border:1px solid #4e8c67;display:grid;place-items:center;font-size:1.5rem;color:#8ad4a4;">✓</div>
          <h3 style="font-size:2rem; color:var(--gold-bright); margin-bottom:6px;">Shukriya, ${esc(o.customer.name.split(' ')[0])}!</h3>
          <p style="font-size:0.9rem; color:var(--text-soft); margin:0 0 18px;">Your harvest bottles are now queued for hand-filling at our Kannauj atelier.</p>
          <div class="order-card" style="text-align:left;">
            <div style="display:flex; justify-content:space-between; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
              <div><span style="font-size:0.7rem; color:var(--text-muted); display:block;">ORDER ID</span><span class="mono" style="color:var(--gold-bright); font-weight:700;">${esc(o.id)}</span></div>
              <div><span style="font-size:0.7rem; color:var(--text-muted); display:block;">PAYMENT</span><span>${esc(o.paymentMethod)} (Paid)</span></div>
              <div><span style="font-size:0.7rem; color:var(--text-muted); display:block;">TOTAL</span><span class="mono">${S.formatPrice(o.totalINR)}</span></div>
            </div>
            <div style="font-size:0.82rem; color:var(--text-soft); border-top:1px solid var(--border-subtle); padding-top:10px;">
              ${o.items.map(it => `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>${it.qty} × ${esc(it.name)} (${esc(it.volume)} ml)</span><span class="mono">${S.formatPrice(it.unitPriceINR * it.qty)}</span></div>`).join('')}
            </div>
            <div style="font-size:0.78rem; color:var(--text-muted); margin-top:10px; border-top:1px solid var(--border-subtle); padding-top:8px;">
              Delivering to: ${esc(o.customer.address)}, ${esc(o.customer.city)} — ${esc(o.customer.pincode)}
            </div>
          </div>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="print-receipt-btn">Print Receipt</button>
            <button type="button" class="btn btn-primary btn-sm" id="track-new-order-btn">Track Order</button>
          </div>
        </div>
      `;
      $('#print-receipt-btn').addEventListener('click', () => window.print());
      $('#track-new-order-btn').addEventListener('click', () => openOrdersModal());
      openOverlay('checkout-modal');
      return;
    }

    title.textContent = 'Express Checkout';
    body.innerHTML = `
      <form id="checkout-form">
        <div class="form-grid">
          <div class="field"><label>Full Name</label><input name="name" required placeholder="Aarav Kulkarni" /></div>
          <div class="field"><label>Phone / WhatsApp</label><input name="phone" required placeholder="+91 98765 43210" /></div>
          <div class="field full"><label>Email Address</label><input name="email" type="email" required placeholder="aarav@example.com" /></div>
          <div class="field full"><label>Street Address &amp; Landmark</label><input name="address" required placeholder="House / Flat, Road, Area" /></div>
          <div class="field"><label>City</label><input name="city" required placeholder="Mumbai" /></div>
          <div class="field"><label>PIN / Postal Code</label><input name="pincode" required placeholder="400001" /></div>
        </div>

        <div style="margin-top:18px; font-size:0.72rem; letter-spacing:0.12em; text-transform:uppercase; color:var(--text-muted);">Payment Method</div>
        <div class="pay-methods">
          ${['UPI', 'Card', 'Cash on Delivery'].map(pm => `
            <button type="button" class="pay-card ${selectedPayment === pm ? 'active' : ''}" data-pay="${pm}">${pm}</button>
          `).join('')}
        </div>

        <div class="totals-list" style="background:var(--bg); border:1px solid var(--border-subtle); padding:14px; border-radius:12px;">
          <div class="totals-row"><span>${totals.count} Item(s)</span><span class="mono">${S.formatPrice(totals.subtotalINR)}</span></div>
          ${totals.discountINR > 0 ? `<div class="totals-row discount"><span>Discount</span><span class="mono">− ${S.formatPrice(totals.discountINR)}</span></div>` : ''}
          <div class="totals-row"><span>Shipping &amp; GST</span><span class="mono">${S.formatPrice(totals.shippingINR + totals.gstINR + totals.giftWrapINR)}</span></div>
          <div class="totals-row grand"><span>Amount Due</span><span>${S.formatPrice(totals.totalINR)}</span></div>
        </div>

        <button type="submit" class="btn btn-primary btn-full">Place Order · ${S.formatPrice(totals.totalINR)}</button>
      </form>
    `;

    $$('[data-pay]', body).forEach(b => {
      b.addEventListener('click', () => {
        selectedPayment = b.dataset.pay;
        $$('[data-pay]', body).forEach(x => x.classList.toggle('active', x.dataset.pay === selectedPayment));
      });
    });

    $('#checkout-form', body).addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const order = S.placeOrder({
        name: fd.get('name').trim(),
        phone: fd.get('phone').trim(),
        email: fd.get('email').trim(),
        address: fd.get('address').trim(),
        city: fd.get('city').trim(),
        pincode: fd.get('pincode').trim()
      }, selectedPayment);

      if (order) {
        lastPlacedOrder = order;
        checkoutStep = 'done';
        toast(`Order ${order.id} confirmed!`);
        openCheckoutModal();
      }
    });

    openOverlay('checkout-modal');
  }

  /* ---- Orders Tracking Modal ---- */
  function openOrdersModal() {
    const st = S.getState();
    const stages = ['Placed', 'Bottling', 'Shipped', 'Delivered'];
    const body = $('#orders-body');

    body.innerHTML = `
      <div class="filter-search" style="margin-bottom:18px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="7" /><path d="M20 20L16.5 16.5" />
        </svg>
        <input type="search" id="order-search-input" placeholder="Filter by Order ID (e.g. NEK-2026-4812) or name..." />
      </div>
      <div id="orders-list-wrap"></div>
    `;

    function drawList(q = '') {
      const term = q.trim().toLowerCase();
      const orders = st.orders.filter(o =>
        !term || o.id.toLowerCase().includes(term) || o.customer.name.toLowerCase().includes(term)
      );
      const wrap = $('#orders-list-wrap', body);
      if (!orders.length) {
        wrap.innerHTML = `<div class="drawer-empty"><p>No matching orders found.</p></div>`;
        return;
      }
      wrap.innerHTML = orders.map(o => {
        const idx = stages.indexOf(o.status);
        return `
          <div class="order-card">
            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <div>
                <span class="mono" style="color:var(--gold-bright); font-weight:700;">${esc(o.id)}</span>
                <span style="font-size:0.76rem; color:var(--text-muted); margin-left:8px;">${new Date(o.createdAt).toLocaleDateString()}</span>
              </div>
              <span class="badge-pill badge-gold">${esc(o.status)}</span>
            </div>
            <div style="font-size:0.84rem; color:var(--text-soft);">
              ${esc(o.customer.name)} · ${esc(o.customer.city)} · <strong class="mono">${S.formatPrice(o.totalINR)}</strong> (${esc(o.paymentMethod)})
            </div>
            ${o.status !== 'Cancelled' ? `
              <div class="status-track">
                ${stages.map((s, i) => `<div class="status-step ${i <= idx ? 'active' : ''}">${s}</div>`).join('')}
              </div>
            ` : `<div style="color:#f09595; font-size:0.8rem; margin-top:8px;">This order was cancelled.</div>`}
            <div style="font-size:0.78rem; color:var(--text-muted); border-top:1px solid var(--border-subtle); padding-top:8px;">
              ${o.items.map(it => `${it.qty}× ${esc(it.name)}`).join(' · ')}
            </div>
          </div>
        `;
      }).join('');
    }

    drawList();
    $('#order-search-input', body).addEventListener('input', e => drawList(e.target.value));
    openOverlay('orders-modal');
  }

  /* ---- Search Palette Modal ---- */
  function openSearchModal() {
    openOverlay('search-modal');
    const input = $('#modal-search-input');
    const list = $('#modal-search-results');
    input.value = '';
    setTimeout(() => input.focus(), 60);

    function draw(term = '') {
      const q = term.trim().toLowerCase();
      const hits = S.getState().products.filter(p => {
        if (!q) return true;
        return [p.name, p.subtitle, p.family, p.origin, ...(p.notes?.top || []), ...(p.notes?.heart || []), ...(p.notes?.base || [])]
          .join(' ').toLowerCase().includes(q);
      }).slice(0, 6);

      list.innerHTML = hits.length ? hits.map(p => `
        <div class="search-item" data-search-pick="${p.id}">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" />
          <div>
            <strong style="display:block; color:var(--text);">${esc(p.name)}</strong>
            <span style="font-size:0.76rem; color:var(--text-muted);">${esc(p.family)} · ${esc(p.subtitle)}</span>
          </div>
          <span class="mono" style="color:var(--gold-bright);">${S.formatPrice(p.basePriceINR)}</span>
        </div>
      `).join('') : `<div style="text-align:center; padding:24px; color:var(--text-muted);">No matching ittars for "${esc(term)}"</div>`;

      $$('[data-search-pick]', list).forEach(el => {
        el.addEventListener('click', () => openProductModal(el.dataset.searchPick));
      });
    }

    draw('');
    input.oninput = e => draw(e.target.value);
  }

  /* ---- Bind Global Controls ---- */
  function bindEvents() {
    window.addEventListener('scroll', () => {
      $('#site-header').classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });

    $('#currency-select').addEventListener('change', e => S.setCurrency(e.target.value));
    $('#open-cart-btn').addEventListener('click', openCartDrawer);
    $('#open-wishlist-btn').addEventListener('click', () => { renderWishlist(); openOverlay('wishlist-drawer'); });
    $('#open-orders-btn').addEventListener('click', openOrdersModal);
    $('#open-search-btn').addEventListener('click', openSearchModal);
    $('#open-admin-btn').addEventListener('click', () => {
      window.NoorAdmin.renderAdmin($('#admin-body'), toast);
      openOverlay('admin-modal');
    });

    // Footer triggers
    $('#footer-orders-btn').addEventListener('click', openOrdersModal);
    $('#footer-wishlist-btn').addEventListener('click', () => { renderWishlist(); openOverlay('wishlist-drawer'); });
    $('#footer-review-btn').addEventListener('click', () => openWriteReviewModal());
    $('#footer-admin-btn').addEventListener('click', () => {
      window.NoorAdmin.renderAdmin($('#admin-body'), toast);
      openOverlay('admin-modal');
    });

    // Mobile menu
    $('#mobile-menu-btn').addEventListener('click', () => {
      $('#nav-links').classList.toggle('mobile-open');
    });
    $$('#nav-links a').forEach(a => a.addEventListener('click', () => $('#nav-links').classList.remove('mobile-open')));

    // Overlay closing
    $('#backdrop').addEventListener('click', closeAllOverlays);
    $$('[data-close-all]').forEach(b => b.addEventListener('click', closeAllOverlays));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && activeModalId) closeAllOverlays();
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        openSearchModal();
      }
    });

    // Catalog filter bar
    $('#catalog-search').addEventListener('input', e => S.setFilter({ search: e.target.value }));
    $('#filter-intensity').addEventListener('change', e => S.setFilter({ intensity: e.target.value }));
    $('#filter-occasion').addEventListener('change', e => S.setFilter({ occasion: e.target.value }));
    $('#filter-price').addEventListener('input', e => {
      $('#filter-price-val').textContent = S.formatPrice(Number(e.target.value));
      S.setFilter({ maxPriceINR: Number(e.target.value) });
    });
    $('#filter-sort').addEventListener('change', e => S.setFilter({ sort: e.target.value }));

    // Newsletter
    $('#newsletter-form').addEventListener('submit', e => {
      e.preventDefault();
      const input = $('#newsletter-email');
      const msg = $('#newsletter-msg');
      const res = S.addSubscriber(input.value);
      msg.textContent = res.message;
      msg.className = `form-msg ${res.ok ? 'ok' : 'err'}`;
      if (res.ok) {
        input.value = '';
        toast(res.duplicate ? 'Already subscribed — code WELCOME10 ready!' : 'Subscribed! Code WELCOME10 unlocked');
      }
    });
  }

  /* ---- Master Reactive Render ---- */
  function renderAll(state, reason) {
    renderHeaderState();
    renderFamilies();
    renderCatalog();
    if (!reason || reason === 'currency' || reason === 'reset') renderBlender();
    if (!reason || reason === 'currency' || reason === 'products' || reason === 'reset') renderSpotlight();
    if (!reason || reason === 'reviews' || reason === 'products' || reason === 'reset') renderReviews();
    if (!reason || reason === 'cart' || reason === 'currency' || reason === 'promos' || reason === 'reset') {
      if (activeModalId === 'cart-drawer') renderCart();
    }
    if (!reason || reason === 'wishlist' || reason === 'currency' || reason === 'reset') {
      if (activeModalId === 'wishlist-drawer') renderWishlist();
    }
    if (!reason || reason === 'currency' || reason === 'products' || reason === 'reset') {
      if (quizState.done) renderQuiz();
    }
  }

  /* ---- Init ---- */
  document.addEventListener('DOMContentLoaded', () => {
    initAnnouncements();
    bindEvents();
    S.subscribe(renderAll);
    renderAll(S.getState());
    renderQuiz();
  });
})();
