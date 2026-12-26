/* ============================================================
   Noor-e-Kannauj — Dynamic Store Admin Console
   Full CRUD for Products, Orders, Promo Codes, Subscribers & KPIs
   ============================================================ */

(function () {
  const S = window.NoorStore;
  const D = window.NoorData;

  let currentTab = 'overview';
  let editingProductId = null;
  let editingCategoryId = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderAdmin(container, toastFn) {
    const st = S.getState();
    const totalRevenue = st.orders.reduce((acc, o) => acc + (o.status === 'Cancelled' ? 0 : o.totalINR), 0);
    const lowStock = st.products.filter(p => p.stock <= 12).length;
    const avgRating = st.reviews.length
      ? (st.reviews.reduce((a, b) => a + b.rating, 0) / st.reviews.length).toFixed(2)
      : '—';

    container.innerHTML = `
      <div class="admin-tabs">
        <button class="admin-tab ${currentTab === 'overview' ? 'active' : ''}" data-admin-tab="overview">Overview &amp; Analytics</button>
        <button class="admin-tab ${currentTab === 'inventory' ? 'active' : ''}" data-admin-tab="inventory">Inventory (${st.products.length})</button>
        <button class="admin-tab ${currentTab === 'categories' ? 'active' : ''}" data-admin-tab="categories">Categories (${(st.categories || []).length})</button>
        <button class="admin-tab ${currentTab === 'orders' ? 'active' : ''}" data-admin-tab="orders">Orders (${st.orders.length})</button>
        <button class="admin-tab ${currentTab === 'promos' ? 'active' : ''}" data-admin-tab="promos">Promo Codes (${st.promos.length})</button>
        <button class="admin-tab ${currentTab === 'subscribers' ? 'active' : ''}" data-admin-tab="subscribers">Subscribers (${st.subscribers.length})</button>
      </div>
      <div id="admin-tab-content"></div>
    `;

    const content = container.querySelector('#admin-tab-content');

    if (currentTab === 'overview') {
      renderOverview(content, st, totalRevenue, lowStock, avgRating, container, toastFn);
    } else if (currentTab === 'inventory') {
      renderInventory(content, st, container, toastFn);
    } else if (currentTab === 'categories') {
      renderCategories(content, st, container, toastFn);
    } else if (currentTab === 'orders') {
      renderOrders(content, st, container, toastFn);
    } else if (currentTab === 'promos') {
      renderPromos(content, st, container, toastFn);
    } else {
      renderSubscribers(content, st);
    }

    container.querySelectorAll('[data-admin-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentTab = btn.dataset.adminTab;
        editingProductId = null;
        renderAdmin(container, toastFn);
      });
    });
  }

  function renderOverview(content, st, totalRevenue, lowStock, avgRating, root, toastFn) {
    // Stock by family SVG chart
    const families = ['Oud', 'Floral', 'Musk', 'Amber', 'Earth', 'Set'];
    const famStock = families.map(f => ({
      family: f,
      stock: st.products.filter(p => p.family === f).reduce((a, b) => a + b.stock, 0),
      revenueHint: st.orders.reduce((sum, o) => {
        if (o.status === 'Cancelled') return sum;
        return sum + o.items.reduce((s, it) => {
          const pr = st.products.find(p => p.id === it.productId);
          return s + (pr && pr.family === f ? it.unitPriceINR * it.qty : 0);
        }, 0);
      }, 0)
    }));
    const maxStock = Math.max(10, ...famStock.map(x => x.stock));

    content.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-val">${S.formatPrice(totalRevenue)}</div>
          <div class="kpi-lbl">Gross Revenue</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${st.orders.length}</div>
          <div class="kpi-lbl">Total Orders</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${lowStock}</div>
          <div class="kpi-lbl">Low Stock SKUs</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${avgRating} ★</div>
          <div class="kpi-lbl">${st.reviews.length} Reviews</div>
        </div>
      </div>

      <div class="admin-overview-grid">
        <div class="kpi-card">
          <h4 style="font-size: 1.25rem; margin-bottom: 14px; color: var(--gold-bright);">Units in Vault by Scent Family</h4>
          <svg viewBox="0 0 560 220" width="100%" style="display:block;">
            ${famStock.map((d, idx) => {
              const barW = 54;
              const gap = 32;
              const x = 32 + idx * (barW + gap);
              const h = Math.max(6, Math.round((d.stock / maxStock) * 145));
              const y = 175 - h;
              return `
                <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="url(#admGrad)" />
                <text x="${x + barW / 2}" y="${y - 8}" text-anchor="middle" fill="#E4C583" font-size="13" font-family="monospace">${d.stock}</text>
                <text x="${x + barW / 2}" y="198" text-anchor="middle" fill="#9E8F7E" font-size="12" font-family="sans-serif">${d.family}</text>
              `;
            }).join('')}
            <defs>
              <linearGradient id="admGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#E4C583"/>
                <stop offset="100%" stop-color="#8C642A"/>
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div class="kpi-card">
          <h4 style="font-size: 1.25rem; margin-bottom: 10px; color: var(--gold-bright);">Storefront Controls</h4>
          <p style="font-size: 0.84rem; color: var(--text-muted); margin: 0 0 18px;">
            Every change made here immediately updates the live storefront catalog, cart calculations, and order tracking in real time via <code class="mono">localStorage</code>.
          </p>
          <div style="display: grid; gap: 10px;">
            <button class="btn btn-outline btn-sm" id="adm-quick-add">+ Add New Ittar SKU</button>
            <button class="btn btn-ghost btn-sm" id="adm-export-json">Export Store JSON Backup</button>
            <button class="btn btn-danger btn-sm" id="adm-reset-demo">Reset Demo Store Data</button>
          </div>
        </div>
      </div>
    `;

    content.querySelector('#adm-quick-add').addEventListener('click', () => {
      currentTab = 'inventory';
      editingProductId = 'NEW';
      renderAdmin(root, toastFn);
    });

    content.querySelector('#adm-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(S.getState(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'noor-e-kannauj-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      toastFn('Store data exported as JSON backup');
    });

    content.querySelector('#adm-reset-demo').addEventListener('click', () => {
      if (confirm('Reset all products, orders, reviews, and promo codes back to default seed data?')) {
        S.resetAllData();
        toastFn('Demo store data restored');
        renderAdmin(root, toastFn);
      }
    });
  }

  function renderInventory(content, st, root, toastFn) {
    const editingObj = editingProductId && editingProductId !== 'NEW'
      ? st.products.find(p => p.id === editingProductId)
      : null;

    const showForm = Boolean(editingProductId);

    content.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
        <h4 style="font-size:1.35rem;">Vault Inventory</h4>
        <button class="btn btn-primary btn-sm" id="adm-new-prod-btn">${showForm ? 'Cancel Form' : '+ Add New Ittar'}</button>
      </div>

      ${showForm ? `
        <form id="adm-prod-form" class="kpi-card" style="margin-bottom:22px;">
          <h4 style="font-size:1.25rem; color:var(--gold-bright); margin-bottom:14px;">${editingObj ? 'Edit Creation' : 'Create New Ittar'}</h4>
          <div class="form-grid">
            <div class="field">
              <label>Ittar Name</label>
              <input name="name" required value="${esc(editingObj?.name || '')}" placeholder="e.g. Ruh-e-Kewra Gold" />
            </div>
            <div class="field">
              <label>Subtitle / Key Accord</label>
              <input name="subtitle" required value="${esc(editingObj?.subtitle || '')}" placeholder="e.g. Wild Odisha Kewra & Amber" />
            </div>
            <div class="field">
              <label>Scent Family</label>
              <select name="family">
                ${(st.categories || D.FAMILIES.filter(f => f.id !== 'all')).map(c =>
                  `<option value="${esc(c.id)}" ${editingObj?.family === c.id ? 'selected' : ''}>${esc(c.name)} (${esc(c.id)})</option>`
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label>Intensity</label>
              <select name="intensity">
                ${['Soft', 'Medium', 'Bold'].map(i =>
                  `<option value="${i}" ${editingObj?.intensity === i ? 'selected' : ''}>${i}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label>Base 6ml Price (INR)</label>
              <input name="basePriceINR" type="number" min="250" step="10" required value="${editingObj?.basePriceINR ?? 2450}" />
            </div>
            <div class="field">
              <label>Stock Qty</label>
              <input name="stock" type="number" min="0" required value="${editingObj?.stock ?? 20}" />
            </div>
            <div class="field">
              <label>Concentration Label</label>
              <input name="concentration" value="${esc(editingObj?.concentration || 'Pure Ruh · 100%')}" />
            </div>
            <div class="field">
              <label>Badge (Optional)</label>
              <input name="badge" value="${esc(editingObj?.badge || 'New Harvest')}" placeholder="e.g. Bestseller" />
            </div>
            <div class="field">
              <label>Studio Image Asset</label>
              <select name="image" id="adm-preset-select">
                ${D.IMAGE_LIBRARY.map(img =>
                  `<option value="${img.path}" ${editingObj?.image === img.path ? 'selected' : ''}>${esc(img.label)}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label>Upload Custom Bottle Photo (JPG, PNG, WebP)</label>
              <input type="file" id="adm-image-file" accept="image/jpeg,image/png,image/webp" style="padding:8px 10px; font-size:0.8rem;" />
            </div>
            <div class="field">
              <label>Or Paste Image URL (Optional)</label>
              <input type="url" id="adm-image-url" value="${editingObj?.image && /^https?:\/\//i.test(editingObj.image) ? esc(editingObj.image) : ''}" placeholder="https://example.com/my-ittar.jpg" />
            </div>
            <div class="field" style="flex-direction:row; align-items:center; gap:14px;">
              <div id="adm-img-preview-wrap" style="width:64px; height:64px; border-radius:10px; border:1px solid var(--border); background:var(--bg); overflow:hidden; flex-shrink:0; display:grid; place-items:center;">
                <img id="adm-img-preview" src="${esc(editingObj?.image || D.IMAGE_LIBRARY[0].path)}" alt="Preview" style="width:100%; height:100%; object-fit:cover;" />
              </div>
              <div style="display:grid; gap:6px; font-size:0.76rem; color:var(--text-muted);">
                <span id="adm-img-source-lbl">${editingObj?.image && !D.IMAGE_LIBRARY.some(x => x.path === editingObj.image) ? 'Custom image active' : 'Using Studio Preset'}</span>
                <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                  <button type="button" id="adm-clear-custom-img" class="btn btn-ghost btn-sm" style="padding:4px 10px; font-size:0.68rem;">Use Preset</button>
                  <label style="display:flex; align-items:center; gap:6px; cursor:pointer; color:var(--text-soft); text-transform:none; letter-spacing:0;">
                    <input type="checkbox" name="featured" ${editingObj?.featured ? 'checked' : ''} /> Feature on Top
                  </label>
                </div>
              </div>
            </div>
            <div class="field full">
              <label>Story &amp; Olfactory Description</label>
              <textarea name="description" rows="2" required placeholder="Describe harvest, distillation, and scent journey...">${esc(editingObj?.description || '')}</textarea>
            </div>
          </div>
          <div style="display:flex; gap:10px; margin-top:16px;">
            <button type="submit" class="btn btn-primary btn-sm">${editingObj ? 'Save Changes' : 'Publish to Storefront'}</button>
            <button type="button" class="btn btn-ghost btn-sm" id="adm-cancel-prod">Cancel</button>
          </div>
        </form>
      ` : ''}

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Flacon</th>
              <th>Name &amp; SKU</th>
              <th>Family</th>
              <th>6ml Price</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${st.products.map(p => `
              <tr>
                <td><img src="${esc(p.image)}" alt="${esc(p.name)}" class="table-thumb" /></td>
                <td>
                  <strong style="color:var(--text); display:block;">${esc(p.name)}</strong>
                  <span class="mono" style="font-size:0.7rem; color:var(--text-muted);">${esc(p.sku)}</span>
                </td>
                <td>${esc(p.family)}</td>
                <td class="mono">${S.formatPrice(p.basePriceINR)}</td>
                <td>
                  <span class="mono" style="color:${p.stock <= 12 ? '#f09595' : '#8ad4a4'};">${p.stock} units</span>
                </td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <button class="btn btn-ghost btn-sm" data-adm-edit="${p.id}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-adm-del="${p.id}">Delete</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    content.querySelector('#adm-new-prod-btn').addEventListener('click', () => {
      editingProductId = showForm ? null : 'NEW';
      renderAdmin(root, toastFn);
    });

    const cancelBtn = content.querySelector('#adm-cancel-prod');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        editingProductId = null;
        renderAdmin(root, toastFn);
      });
    }

    const form = content.querySelector('#adm-prod-form');
    if (form) {
      let customImageData = (editingObj?.image && !D.IMAGE_LIBRARY.some(x => x.path === editingObj.image))
        ? editingObj.image
        : '';

      const presetSelect = form.querySelector('#adm-preset-select');
      const fileInput = form.querySelector('#adm-image-file');
      const urlInput = form.querySelector('#adm-image-url');
      const previewImg = form.querySelector('#adm-img-preview');
      const sourceLbl = form.querySelector('#adm-img-source-lbl');
      const clearCustomBtn = form.querySelector('#adm-clear-custom-img');

      const updatePreview = (src, label) => {
        if (previewImg) previewImg.src = src;
        if (sourceLbl) sourceLbl.textContent = label;
      };

      presetSelect.addEventListener('change', () => {
        if (!customImageData && !urlInput.value.trim()) {
          updatePreview(presetSelect.value, 'Using Studio Preset');
        }
      });

      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
          toastFn('Please upload a JPG, PNG, or WebP image.');
          fileInput.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          customImageData = String(reader.result || '');
          urlInput.value = '';
          updatePreview(customImageData, `Uploaded: ${file.name}`);
        };
        reader.readAsDataURL(file);
      });

      urlInput.addEventListener('input', () => {
        const val = urlInput.value.trim();
        if (val) {
          customImageData = '';
          fileInput.value = '';
          updatePreview(val, 'Using Custom Image URL');
        } else {
          updatePreview(presetSelect.value, 'Using Studio Preset');
        }
      });

      clearCustomBtn.addEventListener('click', () => {
        customImageData = '';
        fileInput.value = '';
        urlInput.value = '';
        updatePreview(presetSelect.value, 'Using Studio Preset');
      });

      form.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(form);
        const finalImage = customImageData || urlInput.value.trim() || fd.get('image');
        const payload = {
          name: fd.get('name').trim(),
          subtitle: fd.get('subtitle').trim(),
          family: fd.get('family'),
          intensity: fd.get('intensity'),
          basePriceINR: Number(fd.get('basePriceINR')) || 1950,
          stock: Math.max(0, Number(fd.get('stock')) || 0),
          concentration: fd.get('concentration').trim() || 'Pure Ruh · 100%',
          badge: fd.get('badge').trim(),
          image: finalImage,
          featured: fd.get('featured') === 'on',
          description: fd.get('description').trim()
        };
        if (editingObj) payload.id = editingObj.id;
        S.saveProduct(payload);
        editingProductId = null;
        toastFn(editingObj ? 'Creation updated live' : 'New ittar published to storefront');
        renderAdmin(root, toastFn);
      });
    }

    content.querySelectorAll('[data-adm-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        editingProductId = btn.dataset.admEdit;
        renderAdmin(root, toastFn);
      });
    });

    content.querySelectorAll('[data-adm-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = st.products.find(x => x.id === btn.dataset.admDel);
        if (p && confirm(`Delete "${p.name}" from the storefront?`)) {
          S.deleteProduct(p.id);
          toastFn(`Removed "${p.name}"`);
          renderAdmin(root, toastFn);
        }
      });
    });
  }

  function renderCategories(content, st, root, toastFn) {
    const cats = st.categories || D.FAMILIES.filter(f => f.id !== 'all');
    const editingCat = editingCategoryId ? cats.find(c => c.id === editingCategoryId) : null;

    content.innerHTML = `
      <form id="adm-cat-form" class="kpi-card" style="margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
          <h4 style="font-size:1.2rem; color:var(--gold-bright); margin:0;">${editingCat ? `Edit Category: ${esc(editingCat.name)}` : 'Add New Category'}</h4>
          ${editingCat ? `<button type="button" class="btn btn-ghost btn-sm" id="adm-cat-cancel">Cancel Edit</button>` : ''}
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Category ID (e.g. Oud, Floral, RoyalGift)</label>
            <input name="id" required value="${esc(editingCat?.id || '')}" ${editingCat ? 'readonly style="opacity:0.7;"' : ''} placeholder="e.g. RoyalGift" />
          </div>
          <div class="field">
            <label>Display Name</label>
            <input name="name" required value="${esc(editingCat?.name || '')}" placeholder="e.g. Royal Gifting" />
          </div>
          <div class="field">
            <label>Short Description</label>
            <input name="desc" value="${esc(editingCat?.desc || '')}" placeholder="e.g. Velvet caskets & festive boxes" />
          </div>
          <div class="field">
            <label>Category Image (Optional)</label>
            <select name="image">
              <option value="">Default Accent Circle</option>
              ${D.IMAGE_LIBRARY.map(img =>
                `<option value="${img.path}" ${editingCat?.image === img.path ? 'selected' : ''}>${esc(img.label)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field full">
            <label>Assign Products to This Category</label>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(180px, 1fr)); gap:8px; background:var(--bg); border:1px solid var(--border-subtle); border-radius:10px; padding:12px; max-height:190px; overflow-y:auto;">
              ${st.products.map(p => `
                <label style="display:flex; align-items:center; gap:8px; font-size:0.8rem; color:var(--text-soft); text-transform:none; letter-spacing:0; cursor:pointer;">
                  <input type="checkbox" name="assignedProducts" value="${esc(p.id)}" ${editingCat && p.family === editingCat.id ? 'checked' : ''} />
                  <span>${esc(p.name)}</span>
                </label>
              `).join('')}
            </div>
          </div>
        </div>
        <div style="margin-top:14px;">
          <button type="submit" class="btn btn-primary btn-sm">${editingCat ? 'Save Category Changes' : 'Create Category'}</button>
        </div>
      </form>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Description</th>
              <th>Products</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${cats.map(c => {
              const cnt = st.products.filter(p => p.family === c.id).length;
              return `
                <tr>
                  <td class="mono" style="color:var(--gold-bright);">${esc(c.id)}</td>
                  <td><strong style="color:var(--text);">${esc(c.name)}</strong></td>
                  <td>${esc(c.desc)}</td>
                  <td class="mono">${cnt}</td>
                  <td>
                    <div style="display:flex; gap:6px;">
                      <button class="btn btn-ghost btn-sm" data-cat-edit="${esc(c.id)}">Edit</button>
                      <button class="btn btn-danger btn-sm" data-cat-del="${esc(c.id)}">Delete</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    const cancelCat = content.querySelector('#adm-cat-cancel');
    if (cancelCat) {
      cancelCat.addEventListener('click', () => {
        editingCategoryId = null;
        renderAdmin(root, toastFn);
      });
    }

    content.querySelector('#adm-cat-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const assigned = fd.getAll('assignedProducts');
      S.saveCategory({
        id: fd.get('id'),
        name: fd.get('name'),
        desc: fd.get('desc'),
        image: fd.get('image'),
        accent: editingCat?.accent || '#C9A25B'
      }, assigned);
      editingCategoryId = null;
      toastFn('Category & product assignments saved!');
      renderAdmin(root, toastFn);
    });

    content.querySelectorAll('[data-cat-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        editingCategoryId = btn.dataset.catEdit;
        renderAdmin(root, toastFn);
      });
    });

    content.querySelectorAll('[data-cat-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.catDel;
        if (confirm(`Delete category "${id}"?`)) {
          S.deleteCategory(id);
          if (editingCategoryId === id) editingCategoryId = null;
          toastFn(`Deleted category "${id}"`);
          renderAdmin(root, toastFn);
        }
      });
    });
  }

  function renderOrders(content, st, root, toastFn) {
    const statuses = ['Placed', 'Bottling', 'Shipped', 'Delivered', 'Cancelled'];
    content.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Patron</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${st.orders.length ? st.orders.map(o => `
              <tr>
                <td>
                  <span class="mono" style="color:var(--gold-bright);">${esc(o.id)}</span>
                  <div style="font-size:0.7rem; color:var(--text-muted);">${new Date(o.createdAt).toLocaleDateString()}</div>
                </td>
                <td>
                  <strong style="color:var(--text); display:block;">${esc(o.customer.name)}</strong>
                  <span style="font-size:0.72rem; color:var(--text-muted);">${esc(o.customer.city)}</span>
                </td>
                <td>${o.items.reduce((a, b) => a + b.qty, 0)} item(s)</td>
                <td class="mono">${S.formatPrice(o.totalINR)}</td>
                <td>${esc(o.paymentMethod)}</td>
                <td>
                  <select class="filter-select" data-order-status="${o.id}" style="min-width:120px; padding:6px 10px;">
                    ${statuses.map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="6" style="text-align:center; padding:32px;">No orders placed yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    content.querySelectorAll('[data-order-status]').forEach(sel => {
      sel.addEventListener('change', () => {
        S.updateOrderStatus(sel.dataset.orderStatus, sel.value);
        toastFn(`Order ${sel.dataset.orderStatus} → ${sel.value}`);
        renderAdmin(root, toastFn);
      });
    });
  }

  function renderPromos(content, st, root, toastFn) {
    content.innerHTML = `
      <form id="adm-promo-form" class="kpi-card" style="margin-bottom:20px;">
        <h4 style="font-size:1.2rem; color:var(--gold-bright); margin-bottom:12px;">Create Promo Code</h4>
        <div class="form-grid" style="grid-template-columns: 1.2fr 1fr 0.8fr 1fr auto; align-items:end;">
          <div class="field">
            <label>Code</label>
            <input name="code" required placeholder="EID20" style="text-transform:uppercase;" />
          </div>
          <div class="field">
            <label>Type</label>
            <select name="type">
              <option value="percent">Percent (%)</option>
              <option value="flat">Flat INR (₹)</option>
            </select>
          </div>
          <div class="field">
            <label>Value</label>
            <input name="value" type="number" min="1" required value="20" />
          </div>
          <div class="field">
            <label>Min Order (INR)</label>
            <input name="minOrderINR" type="number" min="0" value="1000" />
          </div>
          <button type="submit" class="btn btn-primary btn-sm" style="height:40px;">Add</button>
        </div>
      </form>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Offer</th>
              <th>Min Order</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${st.promos.map(p => `
              <tr>
                <td><span class="mono" style="color:var(--gold-bright); font-weight:600;">${esc(p.code)}</span></td>
                <td>${esc(p.label)}</td>
                <td class="mono">${S.formatPrice(p.minOrderINR)}</td>
                <td>
                  <span style="color:${p.active ? '#8ad4a4' : '#f09595'};">${p.active ? 'Active' : 'Paused'}</span>
                </td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <button class="btn btn-ghost btn-sm" data-promo-toggle="${p.code}">${p.active ? 'Pause' : 'Enable'}</button>
                    <button class="btn btn-danger btn-sm" data-promo-del="${p.code}">Delete</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    content.querySelector('#adm-promo-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      S.addPromo({
        code: fd.get('code'),
        type: fd.get('type'),
        value: Number(fd.get('value')),
        minOrderINR: Number(fd.get('minOrderINR'))
      });
      toastFn('Promo code saved & active in cart');
      renderAdmin(root, toastFn);
    });

    content.querySelectorAll('[data-promo-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.togglePromo(btn.dataset.promoToggle);
        renderAdmin(root, toastFn);
      });
    });

    content.querySelectorAll('[data-promo-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.deletePromo(btn.dataset.promoDel);
        toastFn('Promo code removed');
        renderAdmin(root, toastFn);
      });
    });
  }

  function renderSubscribers(content, st) {
    content.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Joined</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${st.subscribers.map(sub => `
              <tr>
                <td class="mono" style="color:var(--text);">${esc(sub.email)}</td>
                <td>${new Date(sub.joinedAt).toLocaleString()}</td>
                <td style="color:#8ad4a4;">Subscribed</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  window.NoorAdmin = { renderAdmin };
})();
