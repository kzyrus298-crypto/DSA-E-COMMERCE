/**
 * js/app.js
 * Main Application Controller for Banana Store (COMP 006 - Elective FE1)
 */

(function () {
  'use strict';

  const DSA = window.BananaDSA;
  const Data = window.BananaData;
  const STORAGE_KEY = 'banana_store_state_v2';

  const state = {
    products: [],
    orders: [],
    cart: [],
    promoCode: null,
    selectedCategory: 'all',
    searchQuery: '',
    minPrice: null,
    maxPrice: null,
    sortBy: 'featured',
    heroIndex: 0,
    activeView: 'store',
    productMap: new DSA.ProductHashMap(16),
    orderMap: new DSA.ProductHashMap(16),
    searchTrie: new DSA.SearchTrie(),
    categoryTree: null,
    standardQueue: new DSA.OrderQueue(),
    expressHeap: new DSA.ExpressOrderMinHeap(),
    lastTestRun: null
  };

  /* --------------------------- Utilities --------------------------- */
  const formatPHP = (num) => '₱' + Number(num || 0).toLocaleString('en-PH');

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildCategoryTree(nodeData) {
    const children = (nodeData.children || []).map(buildCategoryTree);
    return new DSA.CategoryNode(nodeData.id, nodeData.label, children);
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  /* --------------------------- Persistence & DSA Sync --------------------------- */
  function saveState() {
    try {
      const payload = {
        products: state.products,
        orders: state.orders,
        cart: state.cart,
        promoCode: state.promoCode
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      // Ignore storage quota issues in restricted environments
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.products) && parsed.products.length > 0) {
          state.products = parsed.products;
        }
        if (Array.isArray(parsed.orders)) {
          state.orders = parsed.orders;
        }
        if (Array.isArray(parsed.cart)) {
          state.cart = parsed.cart;
        }
        if (parsed.promoCode) {
          state.promoCode = parsed.promoCode;
        }
        return;
      }
    } catch (e) {
      // Fallback to defaults
    }

    state.products = Data.INITIAL_PRODUCTS.map((p) => ({ ...p }));
    state.orders = Data.INITIAL_ORDERS.map((o) => ({ ...o }));
    state.cart = [];
    state.promoCode = null;
  }

  function rebuildDataStructures() {
    state.productMap = new DSA.ProductHashMap(16);
    state.products.forEach((p) => state.productMap.set(p.id, p, true));

    state.searchTrie = new DSA.SearchTrie();
    state.searchTrie.rebuild(state.products);

    state.orderMap = new DSA.ProductHashMap(16);
    state.standardQueue = new DSA.OrderQueue();
    state.expressHeap = new DSA.ExpressOrderMinHeap();

    state.orders.forEach((order) => {
      state.orderMap.set(order.orderId, order, true);
      if (order.status === 'Queued (Express)') {
        state.expressHeap.insert(order, true);
      } else if (order.status === 'Queued (Standard)') {
        state.standardQueue.enqueue(order, true);
      }
    });

    state.categoryTree = new DSA.CategoryTree(buildCategoryTree(Data.CATEGORY_TREE_DATA));
  }

  /* --------------------------- Navigation --------------------------- */
  function switchView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.view-section').forEach((sec) => sec.classList.remove('active'));
    document.getElementById(`view-${viewName}`).classList.add('active');

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    if (viewName === 'orders') renderOrdersView();
    if (viewName === 'admin') renderAdminView();
    if (viewName === 'dsa') renderDSALab();
  }

  /* --------------------------- Hero Carousel --------------------------- */
  let heroTimer = null;

  function renderHero() {
    const slidesWrap = document.getElementById('heroSlides');
    const dotsWrap = document.getElementById('heroDots');

    slidesWrap.innerHTML = Data.HERO_SLIDES.map((s, idx) => `
      <div class="hero-slide ${idx === state.heroIndex ? 'active' : ''}">
        <img src="${escapeHtml(s.image)}" alt="${escapeHtml(s.title)}" />
        <div class="hero-overlay">
          <span class="hero-eyebrow">${escapeHtml(s.eyebrow)}</span>
          <h1>${escapeHtml(s.title)}</h1>
          <p>${escapeHtml(s.subtitle)}</p>
          <div>
            <button type="button" class="btn btn-accent hero-cta-btn" data-slide-idx="${idx}">
              ${escapeHtml(s.ctaText)}
            </button>
          </div>
        </div>
      </div>
    `).join('');

    dotsWrap.innerHTML = Data.HERO_SLIDES.map((_, idx) => `
      <button type="button" class="hero-dot ${idx === state.heroIndex ? 'active' : ''}" data-dot="${idx}" aria-label="Slide ${idx + 1}"></button>
    `).join('');

    slidesWrap.querySelectorAll('.hero-cta-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slide = Data.HERO_SLIDES[Number(btn.dataset.slideIdx)];
        if (slide.targetProductId) {
          openProductModal(slide.targetProductId);
        } else if (slide.targetCategory) {
          state.selectedCategory = slide.targetCategory;
          renderCategoryBar();
          renderCatalog();
        }
      });
    });

    dotsWrap.querySelectorAll('.hero-dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        state.heroIndex = Number(dot.dataset.dot);
        updateHeroSlide();
      });
    });
  }

  function updateHeroSlide() {
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.hero-dot');
    slides.forEach((el, idx) => el.classList.toggle('active', idx === state.heroIndex));
    dots.forEach((el, idx) => el.classList.toggle('active', idx === state.heroIndex));
  }

  function startHeroAutoplay() {
    if (heroTimer) clearInterval(heroTimer);
    heroTimer = setInterval(() => {
      state.heroIndex = (state.heroIndex + 1) % Data.HERO_SLIDES.length;
      updateHeroSlide();
    }, 5500);
  }

  /* --------------------------- Storefront Filtering & Sorting --------------------------- */
  function renderCategoryBar() {
    const container = document.getElementById('categoryTreeBar');
    const flatCategories = state.categoryTree.flatten();

    container.innerHTML = flatCategories
      .map((cat) => {
        const active = state.selectedCategory === cat.id ? 'active' : '';
        return `<button type="button" class="cat-pill ${active}" data-cat="${escapeHtml(cat.id)}">${escapeHtml(cat.label)}</button>`;
      })
      .join('');

    container.querySelectorAll('.cat-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedCategory = btn.dataset.cat;
        renderCategoryBar();
        renderCatalog();
      });
    });
  }

  function getComparator(sortKey) {
    switch (sortKey) {
      case 'price-asc':
        return (a, b) => a.price - b.price;
      case 'price-desc':
        return (a, b) => b.price - a.price;
      case 'rating-desc':
        return (a, b) => b.rating - a.rating;
      case 'name-asc':
        return (a, b) => a.name.localeCompare(b.name);
      case 'featured':
      default:
        return (a, b) => (b.reviewsCount || 0) - (a.reviewsCount || 0);
    }
  }

  function renderCatalog() {
    const grid = document.getElementById('productGrid');
    const emptyState = document.getElementById('emptyCatalogState');
    const summary = document.getElementById('resultsSummary');
    const traceChip = document.getElementById('algoTraceChip');

    // Step 1: Category Tree DFS filter
    const allowedCats = new Set(state.categoryTree.getDescendantIds(state.selectedCategory));
    let working = state.products.filter((p) => allowedCats.has(p.category));

    // Step 2: Trie Prefix Search
    const q = state.searchQuery.trim();
    if (q) {
      const matchedIds = new Set(state.searchTrie.searchQuery(q));
      working = working.filter((p) => matchedIds.has(p.id));
    }

    // Step 3: Binary Search Price Range Filter
    const hasMin = state.minPrice !== null && state.minPrice !== '' && !Number.isNaN(Number(state.minPrice));
    const hasMax = state.maxPrice !== null && state.maxPrice !== '' && !Number.isNaN(Number(state.maxPrice));
    if (hasMin || hasMax) {
      const minVal = hasMin ? Number(state.minPrice) : 0;
      const maxVal = hasMax ? Number(state.maxPrice) : Infinity;
      working = DSA.filterByPriceBinarySearch(working, minVal, maxVal);
    }

    // Step 4: MergeSort O(n log n)
    const { sorted, comparisons } = DSA.mergeSortProducts(working, getComparator(state.sortBy));

    summary.textContent = `Showing ${sorted.length} of ${state.products.length} product(s)`;
    if (traceChip) {
      traceChip.textContent = `Pipeline: DFS Category + ${q ? 'Trie("' + q + '") + ' : ''}${hasMin || hasMax ? 'BinarySearch + ' : ''}MergeSort (${comparisons} cmp)`;
    }

    if (sorted.length === 0) {
      grid.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = sorted
      .map((p) => {
        const stockClass = p.stock === 0 ? 'out' : p.stock <= 6 ? 'low' : 'in';
        const stockLabel = p.stock === 0 ? 'Out of stock' : p.stock <= 6 ? `Only ${p.stock} left` : `${p.stock} in stock`;
        const oldPriceHtml = p.originalPrice > p.price ? `<span class="price-old">${formatPHP(p.originalPrice)}</span>` : '';

        return `
          <article class="product-card" data-id="${escapeHtml(p.id)}">
            <div class="product-img-wrap" data-quick-view="${escapeHtml(p.id)}">
              ${p.badge ? `<span class="card-badge">${escapeHtml(p.badge)}</span>` : ''}
              <span class="stock-pill ${stockClass}">${escapeHtml(stockLabel)}</span>
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" />
            </div>
            <div class="product-body">
              <span class="product-series">${escapeHtml(p.series)}</span>
              <h3 class="product-title" data-quick-view="${escapeHtml(p.id)}">${escapeHtml(p.name)}</h3>
              <div class="product-specs-mini">${escapeHtml(p.chip)} • ${escapeHtml(p.camera)}</div>
              <div class="rating-row">&#9733; ${Number(p.rating).toFixed(1)} (${p.reviewsCount || 0} reviews)</div>
              <div class="price-row">
                <span class="price-now">${formatPHP(p.price)}</span>
                ${oldPriceHtml}
              </div>
              <div class="product-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-quick-view="${escapeHtml(p.id)}">Details</button>
                <button type="button" class="btn btn-primary btn-sm" data-add-cart="${escapeHtml(p.id)}" ${p.stock === 0 ? 'disabled' : ''}>
                  ${p.stock === 0 ? 'Sold Out' : 'Add to Bag'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-quick-view]').forEach((el) => {
      el.addEventListener('click', () => openProductModal(el.dataset.quickView));
    });

    grid.querySelectorAll('[data-add-cart]').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(btn.dataset.addCart, 1));
    });
  }

  function renderTrieAutocomplete(query) {
    const dropdown = document.getElementById('trieAutocomplete');
    const clean = query.trim();
    if (!clean) {
      dropdown.classList.add('hidden');
      dropdown.innerHTML = '';
      return;
    }

    const ids = state.searchTrie.searchQuery(clean, true) || [];
    if (ids.length === 0) {
      dropdown.innerHTML = `<div class="autocomplete-item muted">No Trie matches for "${escapeHtml(clean)}"</div>`;
      dropdown.classList.remove('hidden');
      return;
    }

    const items = ids.slice(0, 6).map((id) => state.productMap.get(id, true)).filter(Boolean);
    dropdown.innerHTML = items
      .map(
        (p) => `
        <div class="autocomplete-item" data-pick-id="${escapeHtml(p.id)}">
          <span><strong>${escapeHtml(p.name)}</strong> <small class="muted">(${escapeHtml(p.series)})</small></span>
          <span><strong>${formatPHP(p.price)}</strong></span>
        </div>
      `
      )
      .join('');
    dropdown.classList.remove('hidden');

    dropdown.querySelectorAll('[data-pick-id]').forEach((row) => {
      row.addEventListener('click', () => {
        dropdown.classList.add('hidden');
        openProductModal(row.dataset.pickId);
      });
    });
  }

  /* --------------------------- Product Detail Modal --------------------------- */
  function openProductModal(productId) {
    // O(1) HashMap lookup with live telemetry
    const product = state.productMap.get(productId);
    if (!product) {
      showToast('Product not found in HashMap.', 'error');
      return;
    }

    const gallery = Array.isArray(product.gallery) && product.gallery.length > 0 ? product.gallery : [product.image];
    const storages = Array.isArray(product.storages) && product.storages.length > 0 ? product.storages : ['Standard'];
    let selectedImg = gallery[0];
    let selectedStorage = storages[0];

    const body = document.getElementById('productModalBody');
    body.innerHTML = `
      <div>
        <div class="modal-gallery-main">
          <img id="modalMainImg" src="${escapeHtml(selectedImg)}" alt="${escapeHtml(product.name)}" />
        </div>
        <div class="gallery-thumbs">
          ${gallery
            .map(
              (src, i) => `
              <button type="button" class="thumb-btn ${i === 0 ? 'active' : ''}" data-src="${escapeHtml(src)}">
                <img src="${escapeHtml(src)}" alt="Preview ${i + 1}" />
              </button>
            `
            )
            .join('')}
        </div>
      </div>
      <div>
        <span class="product-series">${escapeHtml(product.series)} • SKU: ${escapeHtml(product.id)}</span>
        <h2 id="modalProdName" style="margin:6px 0 8px;">${escapeHtml(product.name)}</h2>
        <div class="rating-row" style="margin-bottom:10px;">&#9733; ${Number(product.rating).toFixed(1)} • ${product.reviewsCount || 0} verified reviews • <strong>${product.stock} in stock</strong></div>
        <div class="price-row" style="margin-bottom:12px;">
          <span class="price-now" style="font-size:1.55rem;">${formatPHP(product.price)}</span>
          ${product.originalPrice > product.price ? `<span class="price-old">${formatPHP(product.originalPrice)}</span>` : ''}
        </div>
        <p style="margin:0 0 14px; color:#374151;">${escapeHtml(product.description)}</p>

        <div class="small-text" style="font-weight:700;">Select Configuration / Edition:</div>
        <div class="variant-pills" id="modalStoragePills">
          ${storages
            .map(
              (st, idx) => `<button type="button" class="variant-pill ${idx === 0 ? 'active' : ''}" data-storage="${escapeHtml(st)}">${escapeHtml(st)}</button>`
            )
            .join('')}
        </div>

        <div class="spec-grid">
          <div class="spec-box"><span>Processor</span><strong>${escapeHtml(product.chip || 'Banana Silicon')}</strong></div>
          <div class="spec-box"><span>Camera</span><strong>${escapeHtml(product.camera || 'Pro Optics')}</strong></div>
          <div class="spec-box"><span>Display</span><strong>${escapeHtml(product.display || 'Super Retina XDR')}</strong></div>
          <div class="spec-box"><span>Connectivity</span><strong>${escapeHtml(product.port || 'USB-C')}</strong></div>
        </div>

        <div style="display:flex; gap:10px; align-items:center;">
          <input type="number" id="modalQtyInput" class="input-control" style="width:90px;" value="1" min="1" max="${Math.max(1, product.stock)}" />
          <button type="button" id="modalAddBtn" class="btn btn-primary" style="flex:1;" ${product.stock === 0 ? 'disabled' : ''}>
            ${product.stock === 0 ? 'Currently Out of Stock' : 'Add to Shopping Bag'}
          </button>
        </div>
      </div>
    `;

    body.querySelectorAll('.thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedImg = btn.dataset.src;
        document.getElementById('modalMainImg').src = selectedImg;
        body.querySelectorAll('.thumb-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    body.querySelectorAll('#modalStoragePills .variant-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        selectedStorage = pill.dataset.storage;
        body.querySelectorAll('#modalStoragePills .variant-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
      });
    });

    document.getElementById('modalAddBtn').addEventListener('click', () => {
      const qty = parseInt(document.getElementById('modalQtyInput').value, 10);
      if (!Number.isInteger(qty) || qty < 1) {
        showToast('Please enter a valid quantity (>= 1).', 'error');
        return;
      }
      const ok = addToCart(product.id, qty, selectedStorage);
      if (ok) {
        closeModal('productModal');
        openCartDrawer();
      }
    });

    document.getElementById('productModal').classList.remove('hidden');
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  /* --------------------------- Shopping Cart & Promo Logic --------------------------- */
  function addToCart(productId, quantity = 1, variant = null) {
    const product = state.productMap.get(productId);
    if (!product) {
      showToast('Product no longer exists.', 'error');
      return false;
    }
    if (product.stock <= 0) {
      showToast(`${product.name} is out of stock.`, 'error');
      return false;
    }

    const chosenVariant = variant || (product.storages && product.storages[0]) || 'Standard';
    const existing = state.cart.find((c) => c.productId === productId && c.variant === chosenVariant);
    const totalForProductInCart = state.cart
      .filter((c) => c.productId === productId)
      .reduce((sum, c) => sum + c.quantity, 0);

    if (totalForProductInCart + quantity > product.stock) {
      showToast(`Only ${product.stock} unit(s) available for ${product.name}.`, 'error');
      return false;
    }

    if (existing) {
      existing.quantity += quantity;
    } else {
      state.cart.push({
        productId,
        variant: chosenVariant,
        quantity
      });
    }

    saveState();
    renderCart();
    showToast(`Added ${product.name} (${chosenVariant}) to bag.`, 'success');
    return true;
  }

  function calculateCartTotals(deliveryTier = 'standard') {
    let subtotal = 0;
    const enrichedItems = [];

    for (const item of state.cart) {
      const prod = state.productMap.get(item.productId, true);
      if (!prod) continue;
      const lineTotal = prod.price * item.quantity;
      subtotal += lineTotal;
      enrichedItems.push({ ...item, product: prod, lineTotal });
    }

    let discount = 0;
    let promoNote = '';
    if (state.promoCode && Data.PROMO_CODES[state.promoCode]) {
      const rule = Data.PROMO_CODES[state.promoCode];
      if (subtotal >= rule.minSubtotal) {
        discount = rule.type === 'percent' ? Math.round(subtotal * rule.value) : rule.value;
        promoNote = `${state.promoCode} (${rule.label})`;
      } else {
        promoNote = `${state.promoCode} requires min ${formatPHP(rule.minSubtotal)}`;
      }
    }

    const shippingFee = enrichedItems.length === 0 ? 0 : deliveryTier === 'express' ? 250 : 0;
    const total = Math.max(0, subtotal - discount + shippingFee);

    return { enrichedItems, subtotal, discount, shippingFee, total, promoNote };
  }

  function renderCart() {
    const totalCount = state.cart.reduce((s, c) => s + c.quantity, 0);
    document.getElementById('cartBadge').textContent = totalCount;

    const container = document.getElementById('cartItemsContainer');
    const totalsBox = document.getElementById('cartTotals');
    const checkoutBtn = document.getElementById('proceedCheckoutBtn');
    const promoFeedback = document.getElementById('promoFeedback');

    const calc = calculateCartTotals('standard');

    if (calc.enrichedItems.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="margin-top:20px;">
          <p class="muted">Your Banana Bag is empty.</p>
          <p class="small-text muted">Browse Banana iPhone 16, 15, or Accessories to begin the e-commerce flow.</p>
        </div>
      `;
      checkoutBtn.disabled = true;
    } else {
      checkoutBtn.disabled = false;
      container.innerHTML = calc.enrichedItems
        .map(
          (item, idx) => `
          <div class="cart-item">
            <img src="${escapeHtml(item.product.image)}" alt="${escapeHtml(item.product.name)}" />
            <div>
              <div style="font-weight:700; font-size:0.9rem;">${escapeHtml(item.product.name)}</div>
              <div class="small-text muted">${escapeHtml(item.variant)} • ${formatPHP(item.product.price)} each</div>
              <div class="qty-controls">
                <button type="button" class="qty-btn" data-qty-idx="${idx}" data-delta="-1">-</button>
                <strong>${item.quantity}</strong>
                <button type="button" class="qty-btn" data-qty-idx="${idx}" data-delta="1">+</button>
                <button type="button" class="btn btn-outline-danger btn-sm" style="margin-left:auto; padding:3px 8px;" data-remove-idx="${idx}">Remove</button>
              </div>
            </div>
          </div>
        `
        )
        .join('');

      container.querySelectorAll('[data-qty-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.qtyIdx);
          const delta = Number(btn.dataset.delta);
          updateCartQty(idx, delta);
        });
      });

      container.querySelectorAll('[data-remove-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.cart.splice(Number(btn.dataset.removeIdx), 1);
          saveState();
          renderCart();
        });
      });
    }

    promoFeedback.textContent = calc.promoNote ? `Promo: ${calc.promoNote}` : 'Try codes: BANANA10, STUDENT500, DSA2026';
    promoFeedback.style.color = calc.discount > 0 ? '#059669' : '#6b7280';

    totalsBox.innerHTML = `
      <div class="totals-line"><span>Subtotal</span><span>${formatPHP(calc.subtotal)}</span></div>
      <div class="totals-line"><span>Discount</span><span>-${formatPHP(calc.discount)}</span></div>
      <div class="totals-line"><span>Standard Delivery</span><span>Free</span></div>
      <div class="totals-line grand"><span>Estimated Total</span><span>${formatPHP(calc.total)}</span></div>
    `;
  }

  function updateCartQty(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    const product = state.productMap.get(item.productId);
    if (!product) return;

    const nextQty = item.quantity + delta;
    if (nextQty <= 0) {
      state.cart.splice(index, 1);
    } else {
      const otherQty = state.cart
        .filter((c, i) => i !== index && c.productId === item.productId)
        .reduce((s, c) => s + c.quantity, 0);
      if (otherQty + nextQty > product.stock) {
        showToast(`Stock limit reached (${product.stock} available).`, 'error');
        return;
      }
      item.quantity = nextQty;
    }
    saveState();
    renderCart();
  }

  function openCartDrawer() {
    document.getElementById('cartOverlay').classList.remove('hidden');
    document.getElementById('cartDrawer').classList.add('open');
  }

  function closeCartDrawer() {
    document.getElementById('cartOverlay').classList.add('hidden');
    document.getElementById('cartDrawer').classList.remove('open');
  }

  /* --------------------------- Simulated Checkout --------------------------- */
  function openCheckoutModal() {
    closeCartDrawer();
    document.getElementById('checkoutErrors').classList.add('hidden');
    updateCheckoutSummary();
    document.getElementById('checkoutModal').classList.remove('hidden');
  }

  function updateCheckoutSummary() {
    const tier = document.getElementById('chkDelivery').value;
    const calc = calculateCartTotals(tier);
    document.getElementById('checkoutSummaryBox').innerHTML = `
      <div class="totals-line"><span>Items (${calc.enrichedItems.reduce((s, i) => s + i.quantity, 0)})</span><span>${formatPHP(calc.subtotal)}</span></div>
      <div class="totals-line"><span>Promo Discount</span><span>-${formatPHP(calc.discount)}</span></div>
      <div class="totals-line"><span>${tier === 'express' ? 'Express Same-Day Delivery' : 'Standard Delivery'}</span><span>${calc.shippingFee === 0 ? 'Free' : formatPHP(calc.shippingFee)}</span></div>
      <div class="totals-line grand"><span>Total Simulated Charge</span><span>${formatPHP(calc.total)}</span></div>
    `;
  }

  function handleCheckoutSubmit(e) {
    e.preventDefault();
    const errBox = document.getElementById('checkoutErrors');
    const payload = {
      fullName: document.getElementById('chkName').value,
      email: document.getElementById('chkEmail').value,
      phone: document.getElementById('chkPhone').value,
      address: document.getElementById('chkAddress').value,
      deliveryTier: document.getElementById('chkDelivery').value,
      paymentMethod: document.getElementById('chkPayment').value
    };

    const validation = DSA.validateCheckoutInput(payload, state.productMap, state.cart);
    if (!validation.valid) {
      errBox.innerHTML = validation.errors.map((err) => `<div>&bull; ${escapeHtml(err)}</div>`).join('');
      errBox.classList.remove('hidden');
      return;
    }

    errBox.classList.add('hidden');
    const calc = calculateCartTotals(payload.deliveryTier);
    const isExpress = payload.deliveryTier === 'express';

    // Deduct stock in ProductHashMap & products array
    for (const item of calc.enrichedItems) {
      const prod = state.productMap.get(item.productId);
      prod.stock -= item.quantity;
      state.productMap.set(prod.id, prod);
    }

    const orderId = 'BN-2026-' + Math.floor(1004 + Math.random() * 8990);
    const newOrder = {
      orderId,
      customerName: payload.fullName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      address: payload.address.trim(),
      deliveryTier: payload.deliveryTier,
      priorityRank: isExpress ? 1 : 3,
      paymentMethod: payload.paymentMethod,
      items: calc.enrichedItems.map((i) => ({
        productId: i.productId,
        name: i.product.name,
        variant: i.variant,
        price: i.product.price,
        quantity: i.quantity
      })),
      subtotal: calc.subtotal,
      discount: calc.discount,
      shippingFee: calc.shippingFee,
      total: calc.total,
      status: isExpress ? 'Queued (Express)' : 'Queued (Standard)',
      createdAtMs: Date.now(),
      createdAt: new Date().toLocaleString()
    };

    state.orders.unshift(newOrder);
    state.orderMap.set(orderId, newOrder);

    if (isExpress) {
      state.expressHeap.insert(newOrder);
    } else {
      state.standardQueue.enqueue(newOrder);
    }

    state.cart = [];
    state.promoCode = null;
    document.getElementById('checkoutForm').reset();
    saveState();

    closeModal('checkoutModal');
    renderCart();
    renderCatalog();
    updateNavOrderCount();

    showToast(`Order ${orderId} placed! Scheduled for ${isExpress ? 'Express Priority Delivery' : 'Standard Delivery'}.`, 'success');
    switchView('orders');
    document.getElementById('orderLookupInput').value = orderId;
    renderOrderDetail(newOrder);
  }

  /* --------------------------- Order Tracking View --------------------------- */
  function updateNavOrderCount() {
    document.getElementById('navOrderCount').textContent = state.orders.length;
  }

  function getStatusStageIndex(status) {
    if (status.startsWith('Queued')) return 0;
    if (status === 'Processing') return 1;
    if (status === 'Out for Delivery') return 2;
    if (status === 'Delivered') return 3;
    return 0;
  }

  function renderOrderDetail(order) {
    const box = document.getElementById('orderLookupResult');
    if (!order) {
      box.innerHTML = `<div class="error-box">Order ID not found. Please check the ID and try again.</div>`;
      box.classList.remove('hidden');
      return;
    }

    const stage = getStatusStageIndex(order.status);
    const stages = ['Queued', 'Processing', 'Out for Delivery', 'Delivered'];
    const queueLabel = order.deliveryTier === 'express' ? 'Express Priority Delivery' : 'Standard Delivery';

    box.innerHTML = `
      <div class="card-header-row" style="margin-bottom:8px;">
        <div>
          <strong>Order ${escapeHtml(order.orderId)}</strong>
          <div class="small-text muted">${escapeHtml(order.createdAt)} • ${escapeHtml(queueLabel)}</div>
        </div>
        <span class="status-badge ${stage === 3 ? 'status-delivered' : stage === 0 ? 'status-queued' : 'status-processing'}">
          ${escapeHtml(order.status)}
        </span>
      </div>
      <div class="timeline-steps">
        ${stages
          .map((label, idx) => {
            const cls = idx < stage ? 'done' : idx === stage ? 'current' : '';
            return `<div class="timeline-step ${cls}">${escapeHtml(label)}</div>`;
          })
          .join('')}
      </div>
      <div class="small-text">
        <strong>Customer:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.phone)})<br/>
        <strong>Address:</strong> ${escapeHtml(order.address)}<br/>
        <strong>Simulated Payment:</strong> ${escapeHtml(order.paymentMethod.toUpperCase())} • <strong>Total:</strong> ${formatPHP(order.total)}
      </div>
      <div class="mt-16 small-text">
        <strong>Items:</strong>
        <ul style="margin:6px 0 0; padding-left:18px;">
          ${order.items.map((i) => `<li>${escapeHtml(i.name)} (${escapeHtml(i.variant)}) &times; ${i.quantity} — ${formatPHP(i.price * i.quantity)}</li>`).join('')}
        </ul>
      </div>
    `;
    box.classList.remove('hidden');
  }

  function renderOrdersView() {
    const list = document.getElementById('ordersHistoryList');
    if (state.orders.length === 0) {
      list.innerHTML = `<div class="empty-state">No simulated orders yet.</div>`;
      return;
    }

    list.innerHTML = state.orders
      .map(
        (o) => `
        <div class="card">
          <div class="card-header-row" style="margin-bottom:8px;">
            <strong>${escapeHtml(o.orderId)}</strong>
            <span class="status-badge ${o.status === 'Delivered' ? 'status-delivered' : o.status.startsWith('Queued') ? 'status-queued' : 'status-processing'}">${escapeHtml(o.status)}</span>
          </div>
          <div class="small-text muted">${escapeHtml(o.customerName)} • ${o.deliveryTier === 'express' ? 'Express Delivery' : 'Standard Delivery'}</div>
          <div style="font-weight:800; margin:8px 0;">${formatPHP(o.total)}</div>
          <button type="button" class="btn btn-secondary btn-sm" data-track-id="${escapeHtml(o.orderId)}">View Order Details</button>
        </div>
      `
      )
      .join('');

    list.querySelectorAll('[data-track-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = state.orderMap.get(btn.dataset.trackId);
        document.getElementById('orderLookupInput').value = btn.dataset.trackId;
        renderOrderDetail(found);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  /* --------------------------- Admin Portal --------------------------- */
  function renderAdminView() {
    const totalRevenue = state.orders.reduce((s, o) => s + o.total, 0);
    const lowStockCount = state.products.filter((p) => p.stock <= 6).length;
    const queuedCount = state.expressHeap.size + state.standardQueue.length;

    document.getElementById('adminKpiGrid').innerHTML = `
      <div class="kpi-card"><div class="kpi-label">Active SKUs</div><div class="kpi-value">${state.products.length}</div></div>
      <div class="kpi-card"><div class="kpi-label">Low Stock Alerts (&le;6)</div><div class="kpi-value" style="color:${lowStockCount ? '#d97706' : '#059669'}">${lowStockCount}</div></div>
      <div class="kpi-card"><div class="kpi-label">Queued Dispatch Orders</div><div class="kpi-value">${queuedCount}</div></div>
      <div class="kpi-card"><div class="kpi-label">Simulated Gross Sales</div><div class="kpi-value">${formatPHP(totalRevenue)}</div></div>
    `;

    const heapItems = state.expressHeap.toSortedArray();
    const fifoItems = state.standardQueue.toArray();
    document.getElementById('heapCount').textContent = heapItems.length;
    document.getElementById('fifoCount').textContent = fifoItems.length;

    document.getElementById('expressHeapList').innerHTML = heapItems.length
      ? heapItems
          .map(
            (o) => `<div class="queue-chip"><strong>${escapeHtml(o.orderId)}</strong><div class="small-text muted">${escapeHtml(o.customerName)} • ${formatPHP(o.total)}</div></div>`
          )
          .join('')
      : `<div class="small-text muted">No express orders queued.</div>`;

    document.getElementById('standardQueueList').innerHTML = fifoItems.length
      ? fifoItems
          .map(
            (o) => `<div class="queue-chip"><strong>${escapeHtml(o.orderId)}</strong><div class="small-text muted">${escapeHtml(o.customerName)} • ${formatPHP(o.total)}</div></div>`
          )
          .join('')
      : `<div class="small-text muted">No standard orders queued.</div>`;

    document.getElementById('adminAllOrdersList').innerHTML = state.orders
      .map(
        (o) => `
        <div class="admin-order-row">
          <div>
            <strong>${escapeHtml(o.orderId)}</strong> — ${escapeHtml(o.customerName)}
            <div class="small-text muted">${escapeHtml(o.status)} • ${formatPHP(o.total)}</div>
          </div>
          ${
            o.status === 'Processing' || o.status === 'Out for Delivery'
              ? `<button type="button" class="btn btn-secondary btn-sm" data-advance-id="${escapeHtml(o.orderId)}">
                  ${o.status === 'Processing' ? 'Ship Order' : 'Mark Delivered'}
                </button>`
              : `<span class="status-badge ${o.status === 'Delivered' ? 'status-delivered' : 'status-queued'}">${escapeHtml(o.status)}</span>`
          }
        </div>
      `
      )
      .join('');

    document.querySelectorAll('[data-advance-id]').forEach((btn) => {
      btn.addEventListener('click', () => advanceOrderStatus(btn.dataset.advanceId));
    });

    const tbody = document.getElementById('adminInventoryBody');
    tbody.innerHTML = state.products
      .map(
        (p) => `
        <tr>
          <td><code>${escapeHtml(p.id)}</code></td>
          <td><strong>${escapeHtml(p.name)}</strong><div class="small-text muted">${escapeHtml(p.chip)}</div></td>
          <td>${escapeHtml(p.series)}</td>
          <td>${formatPHP(p.price)}</td>
          <td><strong>${p.stock}</strong></td>
          <td>
            <button type="button" class="btn btn-secondary btn-sm" data-edit-sku="${escapeHtml(p.id)}">Edit</button>
            <button type="button" class="btn btn-outline-danger btn-sm" data-del-sku="${escapeHtml(p.id)}">Delete</button>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('[data-edit-sku]').forEach((btn) => {
      btn.addEventListener('click', () => populateAdminEdit(btn.dataset.editSku));
    });
    tbody.querySelectorAll('[data-del-sku]').forEach((btn) => {
      btn.addEventListener('click', () => deleteAdminProduct(btn.dataset.delSku));
    });
  }

  function dispatchNextOrder() {
    let next = null;
    let sourceLabel = '';
    if (state.expressHeap.size > 0) {
      next = state.expressHeap.extractMin();
      sourceLabel = 'Express Priority';
    } else if (state.standardQueue.length > 0) {
      next = state.standardQueue.dequeue();
      sourceLabel = 'Standard Queue';
    }

    if (!next) {
      showToast('All queued orders have already been dispatched.', 'info');
      return;
    }

    next.status = 'Processing';
    state.orderMap.set(next.orderId, next);
    saveState();
    renderAdminView();
    showToast(`Dispatched ${next.orderId} from ${sourceLabel} -> Processing.`, 'success');
  }

  function advanceOrderStatus(orderId) {
    const order = state.orderMap.get(orderId);
    if (!order) return;
    if (order.status === 'Processing') {
      order.status = 'Out for Delivery';
    } else if (order.status === 'Out for Delivery') {
      order.status = 'Delivered';
    }
    saveState();
    renderAdminView();
    showToast(`Order ${orderId} updated to "${order.status}".`, 'success');
  }

  function populateAdminEdit(sku) {
    const p = state.productMap.get(sku);
    if (!p) return;
    document.getElementById('adminEditId').value = p.id;
    document.getElementById('adminFormTitle').textContent = `Edit SKU: ${p.id}`;
    document.getElementById('prodName').value = p.name;
    document.getElementById('prodCategory').value = p.category;
    document.getElementById('prodImage').value = p.image;
    document.getElementById('prodPrice').value = p.price;
    document.getElementById('prodStock').value = p.stock;
    document.getElementById('prodChip').value = p.chip || '';
    document.getElementById('prodDesc').value = p.description || '';
    document.getElementById('adminCancelEditBtn').classList.remove('hidden');
    window.scrollTo({ top: 140, behavior: 'smooth' });
  }

  function resetAdminForm() {
    document.getElementById('adminProductForm').reset();
    document.getElementById('adminEditId').value = '';
    document.getElementById('adminFormTitle').textContent = 'Add New Product SKU';
    document.getElementById('adminCancelEditBtn').classList.add('hidden');
  }

  function handleAdminProductSave(e) {
    e.preventDefault();
    const editId = document.getElementById('adminEditId').value;
    const category = document.getElementById('prodCategory').value;
    const categoryNames = {
      'banana-16': 'Banana 16 Series',
      'banana-15': 'Banana 15 Series',
      'classic-retro': 'Classic Retro',
      'audio-power': 'Power & Audio'
    };

    const candidate = {
      name: document.getElementById('prodName').value.trim(),
      category,
      series: categoryNames[category] || 'Banana Lineup',
      image: document.getElementById('prodImage').value,
      price: Number(document.getElementById('prodPrice').value),
      stock: Number(document.getElementById('prodStock').value),
      chip: document.getElementById('prodChip').value.trim() || 'Banana Silicon',
      description: document.getElementById('prodDesc').value.trim() || 'Official Banana Store hardware unit.'
    };

    const validation = DSA.validateProductInput(candidate);
    if (!validation.valid) {
      showToast(validation.errors[0], 'error');
      return;
    }

    if (editId) {
      const existing = state.productMap.get(editId);
      if (existing) {
        Object.assign(existing, candidate);
        existing.gallery = [candidate.image];
        state.productMap.set(editId, existing);
        showToast(`Updated ${editId} successfully.`, 'success');
      }
    } else {
      const newId = 'BN-CUSTOM-' + Math.floor(100 + Math.random() * 899);
      const created = {
        id: newId,
        ...candidate,
        originalPrice: candidate.price,
        rating: 5.0,
        reviewsCount: 1,
        camera: '48MP Optics',
        display: 'Super Retina XDR',
        port: 'USB-C',
        colors: ['Signature Finish'],
        storages: ['128GB', '256GB'],
        gallery: [candidate.image],
        tags: ['new', 'custom', category],
        badge: 'New SKU'
      };
      state.products.unshift(created);
      state.productMap.set(newId, created);
      showToast(`Added ${newId} to catalog.`, 'success');
    }

    state.searchTrie.rebuild(state.products);
    saveState();
    resetAdminForm();
    renderAdminView();
    renderCatalog();
  }

  function deleteAdminProduct(sku) {
    if (state.products.length <= 1) {
      showToast('Keep at least 1 product in the catalog.', 'error');
      return;
    }
    state.products = state.products.filter((p) => p.id !== sku);
    state.productMap.delete(sku);
    state.searchTrie.rebuild(state.products);
    state.cart = state.cart.filter((c) => c.productId !== sku);
    saveState();
    renderAdminView();
    renderCatalog();
    renderCart();
    showToast(`Deleted SKU ${sku} from catalog.`, 'info');
  }

  /* --------------------------- DSA & QA Testing Lab --------------------------- */
  function renderTelemetry() {
    const label = document.getElementById('telemetryCountLabel');
    if (label) {
      label.textContent = `${DSA.telemetry.logs.length} DSA ops`;
    }

    const feed = document.getElementById('telemetryFeed');
    if (!feed) return;
    if (DSA.telemetry.logs.length === 0) {
      feed.innerHTML = `<div class="small-text muted">Interact with Search, Sort, Filter, Product Details, Cart, or Dispatch to record live DSA operations.</div>`;
      return;
    }

    feed.innerHTML = DSA.telemetry.logs
      .map(
        (entry) => `
        <div class="telemetry-entry">
          <div class="telemetry-top">
            <span>${escapeHtml(entry.operation)} • <span style="color:#2563eb;">${escapeHtml(entry.complexity)}</span></span>
            <span class="muted">${escapeHtml(entry.timestamp)} (${entry.durationMs} ms)</span>
          </div>
          <div class="small-text muted">${escapeHtml(entry.structure)} — ${escapeHtml(entry.detail)}</div>
        </div>
      `
      )
      .join('');
  }

  function renderDSALab() {
    renderTelemetry();

    const stats = state.productMap.getStats();
    document.getElementById('hashMapStatsBox').innerHTML = `
      <div class="stat-mini"><span>Stored SKUs</span><strong>${stats.size}</strong></div>
      <div class="stat-mini"><span>Bucket Capacity</span><strong>${stats.capacity}</strong></div>
      <div class="stat-mini"><span>Load Factor</span><strong>${stats.loadFactor}</strong></div>
      <div class="stat-mini"><span>Non-Empty Buckets</span><strong>${stats.nonEmptyBuckets}</strong></div>
      <div class="stat-mini"><span>Max Chain Len</span><strong>${stats.maxChainLength}</strong></div>
      <div class="stat-mini"><span>Collisions</span><strong>${stats.collisions}</strong></div>
    `;

    document.getElementById('hashBucketsVisual').innerHTML = state.productMap.buckets
      .map((bucket, idx) => {
        const keys = bucket.map((entry) => entry[0]).join(', ');
        return `
          <div class="bucket-cell ${bucket.length > 0 ? 'occupied' : ''}">
            <strong>#${idx}</strong> (${bucket.length})
            <div class="muted" style="word-break:break-all;">${keys ? escapeHtml(keys) : 'empty'}</div>
          </div>
        `;
      })
      .join('');

    document.getElementById('complexityTableBody').innerHTML = Data.DSA_DOCS.complexityRows
      .map(
        (r) => `
        <tr>
          <td><strong>${escapeHtml(r.component)}</strong></td>
          <td><code>${escapeHtml(r.operation)}</code></td>
          <td><code>${escapeHtml(r.timeAvg)}</code></td>
          <td><code>${escapeHtml(r.timeWorst)}</code></td>
          <td><code>${escapeHtml(r.space)}</code></td>
          <td>${escapeHtml(r.role)}</td>
        </tr>
      `
      )
      .join('');

    document.getElementById('pseudocodeBlock').textContent = Data.DSA_DOCS.pseudocode;

    document.getElementById('tradeoffsList').innerHTML = Data.DSA_DOCS.tradeoffs
      .map(
        (t) => `
        <div class="tradeoff-item">
          <h4>${escapeHtml(t.title)}</h4>
          <p>${escapeHtml(t.summary)}</p>
        </div>
      `
      )
      .join('');

    if (!state.lastTestRun) {
      executeTestSuite();
    } else {
      renderTestResults();
    }
  }

  function executeTestSuite() {
    state.lastTestRun = window.runBananaTests(DSA, Data);
    renderTestResults();
  }

  function renderTestResults() {
    if (!state.lastTestRun) return;
    const filter = document.getElementById('testCategoryFilter').value;
    const rows = state.lastTestRun.results.filter((r) => filter === 'All' || r.category === filter);

    document.getElementById('testSummaryText').innerHTML =
      `Executed <strong>${state.lastTestRun.total}</strong> automated test cases: <strong style="color:#059669">${state.lastTestRun.passed} Passed</strong>, <strong style="color:${state.lastTestRun.failed ? '#dc2626' : '#059669'}">${state.lastTestRun.failed} Failed</strong>.`;

    document.getElementById('testResultsBody').innerHTML = rows
      .map(
        (t) => `
        <tr>
          <td><strong>${escapeHtml(t.id)}</strong></td>
          <td>${escapeHtml(t.category)}</td>
          <td><strong>${escapeHtml(t.title)}</strong></td>
          <td><code>${escapeHtml(t.stepsInput)}</code></td>
          <td>${escapeHtml(t.expected)}</td>
          <td>${escapeHtml(t.actual)}</td>
          <td><span class="status-badge ${t.passed ? 'status-pass' : 'status-fail'}">${t.passed ? 'PASS' : 'FAIL'}</span></td>
        </tr>
      `
      )
      .join('');
  }

  /* --------------------------- Event Binding --------------------------- */
  function bindEvents() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('brandHomeBtn').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('store');
    });

    // Hero arrows
    document.getElementById('heroPrev').addEventListener('click', () => {
      state.heroIndex = (state.heroIndex - 1 + Data.HERO_SLIDES.length) % Data.HERO_SLIDES.length;
      updateHeroSlide();
    });
    document.getElementById('heroNext').addEventListener('click', () => {
      state.heroIndex = (state.heroIndex + 1) % Data.HERO_SLIDES.length;
      updateHeroSlide();
    });

    // Search + Trie Autocomplete
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
      renderTrieAutocomplete(state.searchQuery);
      renderCatalog();
    });
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      state.searchQuery = '';
      clearSearchBtn.classList.add('hidden');
      document.getElementById('trieAutocomplete').classList.add('hidden');
      renderCatalog();
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-box-wrap')) {
        document.getElementById('trieAutocomplete').classList.add('hidden');
      }
    });

    // Price Filter + Presets
    document.getElementById('applyPriceBtn').addEventListener('click', () => {
      state.minPrice = document.getElementById('minPriceInput').value;
      state.maxPrice = document.getElementById('maxPriceInput').value;
      document.querySelectorAll('.preset-chip').forEach((c) => c.classList.remove('active'));
      renderCatalog();
    });

    document.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.minPrice = chip.dataset.min;
        state.maxPrice = chip.dataset.max;
        document.getElementById('minPriceInput').value = chip.dataset.min;
        document.getElementById('maxPriceInput').value = chip.dataset.max;
        document.querySelectorAll('.preset-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderCatalog();
      });
    });

    document.getElementById('sortSelect').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderCatalog();
    });

    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
      state.selectedCategory = 'all';
      state.searchQuery = '';
      state.minPrice = null;
      state.maxPrice = null;
      state.sortBy = 'featured';
      searchInput.value = '';
      clearSearchBtn.classList.add('hidden');
      document.getElementById('minPriceInput').value = '';
      document.getElementById('maxPriceInput').value = '';
      document.getElementById('sortSelect').value = 'featured';
      document.querySelectorAll('.preset-chip').forEach((c, idx) => c.classList.toggle('active', idx === 0));
      renderCategoryBar();
      renderCatalog();
    });

    // Cart Drawer & Promo
    document.getElementById('openCartBtn').addEventListener('click', openCartDrawer);
    document.getElementById('closeCartBtn').addEventListener('click', closeCartDrawer);
    document.getElementById('cartOverlay').addEventListener('click', closeCartDrawer);

    document.getElementById('applyPromoBtn').addEventListener('click', () => {
      const code = document.getElementById('promoCodeInput').value.trim().toUpperCase();
      if (!code) {
        state.promoCode = null;
        renderCart();
        return;
      }
      if (!Data.PROMO_CODES[code]) {
        showToast(`Invalid promo code "${code}". Try BANANA10 or STUDENT500.`, 'error');
        return;
      }
      state.promoCode = code;
      saveState();
      renderCart();
      showToast(`Promo code ${code} applied!`, 'success');
    });

    // Modals
    document.getElementById('closeProductModal').addEventListener('click', () => closeModal('productModal'));
    document.getElementById('productModal').addEventListener('click', (e) => {
      if (e.target.id === 'productModal') closeModal('productModal');
    });

    document.getElementById('proceedCheckoutBtn').addEventListener('click', openCheckoutModal);
    document.getElementById('closeCheckoutModal').addEventListener('click', () => closeModal('checkoutModal'));
    document.getElementById('checkoutModal').addEventListener('click', (e) => {
      if (e.target.id === 'checkoutModal') closeModal('checkoutModal');
    });
    document.getElementById('chkDelivery').addEventListener('change', updateCheckoutSummary);
    document.getElementById('checkoutForm').addEventListener('submit', handleCheckoutSubmit);

    // Order Lookup
    document.getElementById('orderLookupForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('orderLookupInput').value.trim().toUpperCase();
      const order = state.orderMap.get(id);
      renderOrderDetail(order);
    });

    // Admin Events
    document.getElementById('dispatchNextOrderBtn').addEventListener('click', dispatchNextOrder);
    document.getElementById('adminProductForm').addEventListener('submit', handleAdminProductSave);
    document.getElementById('adminCancelEditBtn').addEventListener('click', resetAdminForm);
    document.getElementById('resetDemoDataBtn').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      DSA.telemetry.clear();
      loadState();
      rebuildDataStructures();
      renderCategoryBar();
      renderCatalog();
      renderCart();
      updateNavOrderCount();
      renderAdminView();
      showToast('Demo catalog & queues reset to initial sample state.', 'info');
    });

    // DSA Lab Events (guarded if UI tab is omitted)
    const clearTelBtn = document.getElementById('clearTelemetryBtn');
    if (clearTelBtn) clearTelBtn.addEventListener('click', () => DSA.telemetry.clear());
    const runTestsBtn = document.getElementById('runTestsBtn');
    if (runTestsBtn) {
      runTestsBtn.addEventListener('click', () => {
        executeTestSuite();
        showToast('Executed all 12 DSA & validation test cases.', 'success');
      });
    }
    const testFilter = document.getElementById('testCategoryFilter');
    if (testFilter) testFilter.addEventListener('change', renderTestResults);

    DSA.telemetry.subscribe(() => {
      renderTelemetry();
    });
  }

  /* --------------------------- Bootstrap --------------------------- */
  function init() {
    loadState();
    rebuildDataStructures();
    bindEvents();
    renderHero();
    startHeroAutoplay();
    renderCategoryBar();
    renderCatalog();
    renderCart();
    updateNavOrderCount();
    renderTelemetry();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
