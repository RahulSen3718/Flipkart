document.addEventListener('DOMContentLoaded', () => {
  let cart = [];
  let wishlist = new Set();
  let currentQvProduct = null;

  const cartCountBadges = document.querySelectorAll('.cart-count-badge');
  const wishlistCountBadges = document.querySelectorAll('.wishlist-count-badge');
  const cartItemsContainer = document.getElementById('cartItemsList');
  const cartTotalPriceEl = document.getElementById('cartTotalPrice');
  const cartTotalDiscountEl = document.getElementById('cartTotalDiscount');
  const cartFinalAmountEl = document.getElementById('cartFinalAmount');
  const searchInputs = document.querySelectorAll('.fk-search-input');
  const searchButtons = document.querySelectorAll('.fk-search-btn');
  const productCards = document.querySelectorAll('.fk-product-card');
  const toastContainer = document.getElementById('fkToastContainer');
  const filterPills = document.querySelectorAll('.fk-filter-pill');

  const qvModalEl = document.getElementById('fkQuickViewModal');
  const qvModal = qvModalEl && typeof bootstrap !== 'undefined' ? new bootstrap.Modal(qvModalEl) : null;
  const qvModalImg = document.getElementById('qvModalImg');
  const qvModalTitle = document.getElementById('qvModalTitle');
  const qvModalRating = document.getElementById('qvModalRating');
  const qvModalReviews = document.getElementById('qvModalReviews');
  const qvModalCurrentPrice = document.getElementById('qvModalCurrentPrice');
  const qvModalOriginalPrice = document.getElementById('qvModalOriginalPrice');
  const qvModalDiscount = document.getElementById('qvModalDiscount');
  const qvModalDiscountPercent = document.getElementById('qvModalDiscountPercent');
  const qvAddToCartBtn = document.getElementById('qvAddToCartBtn');
  const qvBuyNowBtn = document.getElementById('qvBuyNowBtn');
  const qvPincodeCheckBtn = document.getElementById('qvPincodeCheckBtn');
  const qvPincodeInput = document.getElementById('qvPincodeInput');
  const qvDeliveryEstimate = document.getElementById('qvDeliveryEstimate');

  function showToast(message, icon = 'fa-solid fa-circle-check', color = '#1a56db') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'fk-toast';
    toast.style.borderLeft = `4px solid ${color}`;
    toast.innerHTML = `<i class="${icon}" style="color: ${color};"></i> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }

  // Helper: Format Rupee
  function formatRupee(amount) {
    return '₹' + amount.toLocaleString('en-IN');
  }

  // Helper: Parse Price Integer
  function parsePrice(priceStr) {
    if (!priceStr) return 0;
    return parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
  }

  document.querySelectorAll('.fk-wishlist-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const card = btn.closest('.fk-product-card');
      const title = card?.getAttribute('data-title') || card?.querySelector('.fk-product-title')?.innerText || 'Product';
      const productId = btn.dataset.id || title;

      if (wishlist.has(productId)) {
        wishlist.delete(productId);
        btn.classList.remove('active');
        btn.innerHTML = '<i class="fa-regular fa-heart"></i>';
        showToast(`Removed from Wishlist`, 'fa-solid fa-heart-crack', '#ef4444');
      } else {
        wishlist.add(productId);
        btn.classList.add('active');
        btn.innerHTML = '<i class="fa-solid fa-heart"></i>';
        showToast(`Added to Wishlist!`, 'fa-solid fa-heart', '#ef4444');
      }

      wishlistCountBadges.forEach(b => {
        b.innerText = wishlist.size;
        b.style.display = wishlist.size > 0 ? 'flex' : 'none';
      });
    });
  });

  function updateCartUI() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);

    cartCountBadges.forEach(b => {
      b.innerText = totalCount;
      b.style.display = totalCount > 0 ? 'flex' : 'none';
    });

    if (cartItemsContainer) {
      if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
          <div class="text-center py-5 text-muted">
            <i class="fa-solid fa-cart-shopping fa-3x mb-3" style="color: #cbd5e1;"></i>
            <h5 class="fw-bold text-dark">Your bag is empty!</h5>
            <p class="small text-secondary">Explore deals and add products to get started.</p>
          </div>
        `;
        if (cartTotalPriceEl) cartTotalPriceEl.innerText = '₹0';
        if (cartTotalDiscountEl) cartTotalDiscountEl.innerText = '- ₹0';
        if (cartFinalAmountEl) cartFinalAmountEl.innerText = '₹0';
        return;
      }

      let subtotal = 0;
      let totalOriginal = 0;

      cartItemsContainer.innerHTML = cart.map((item, index) => {
        subtotal += item.price * item.qty;
        const orig = item.originalPrice || Math.round(item.price * 1.35);
        totalOriginal += orig * item.qty;

        return `
          <div class="fk-cart-item">
            <img src="${item.img}" alt="${item.title}" class="fk-cart-item-img">
            <div class="fk-cart-item-details">
              <h6 class="mb-1 text-dark" style="font-size: 13px; font-weight: 700; line-height: 1.3;">${item.title}</h6>
              <div class="mb-2">
                <span class="fw-bold text-dark" style="font-size: 14px;">${formatRupee(item.price)}</span>
                ${item.originalPrice ? `<span class="text-muted text-decoration-line-through small ms-1" style="font-size: 12px;">${formatRupee(item.originalPrice)}</span>` : ''}
              </div>
              <div class="d-flex align-items-center justify-content-between">
                <div class="d-flex align-items-center gap-2">
                  <button class="fk-qty-btn cart-qty-minus" data-index="${index}" aria-label="Decrease quantity">-</button>
                  <span class="fw-bold px-1" style="font-size: 13px;">${item.qty}</span>
                  <button class="fk-qty-btn cart-qty-plus" data-index="${index}" aria-label="Increase quantity">+</button>
                </div>
                <button class="text-danger border-0 bg-transparent small fw-bold cart-remove-btn" data-index="${index}">
                  <i class="fa-regular fa-trash-can"></i> REMOVE
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');

      const discount = Math.max(0, Math.round(totalOriginal - subtotal));
      if (cartTotalPriceEl) cartTotalPriceEl.innerText = formatRupee(totalOriginal);
      if (cartTotalDiscountEl) cartTotalDiscountEl.innerText = `- ${formatRupee(discount)}`;
      if (cartFinalAmountEl) cartFinalAmountEl.innerText = formatRupee(subtotal);

      // Listeners inside cart drawer
      cartItemsContainer.querySelectorAll('.cart-qty-plus').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.index, 10);
          cart[idx].qty += 1;
          updateCartUI();
        });
      });

      cartItemsContainer.querySelectorAll('.cart-qty-minus').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.index, 10);
          if (cart[idx].qty > 1) {
            cart[idx].qty -= 1;
          } else {
            cart.splice(idx, 1);
          }
          updateCartUI();
        });
      });

      cartItemsContainer.querySelectorAll('.cart-remove-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.index, 10);
          const removed = cart.splice(idx, 1);
          showToast(`Removed from Cart`, 'fa-solid fa-trash', '#64748b');
          updateCartUI();
        });
      });
    }
  }

  function addProductToCart(product) {
    const existingIndex = cart.findIndex(item => item.title === product.title);
    if (existingIndex > -1) {
      cart[existingIndex].qty += 1;
    } else {
      cart.push({
        title: product.title,
        price: product.price,
        originalPrice: product.originalPrice > product.price ? product.originalPrice : null,
        img: product.img,
        qty: 1
      });
    }
    showToast(`Added to Cart: ${product.title.substring(0, 22)}...`, 'fa-solid fa-cart-arrow-down', '#16a34a');
    updateCartUI();
  }

  // Add to Cart Button Handlers on Cards
  document.querySelectorAll('.fk-add-cart-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const card = btn.closest('.fk-product-card');
      if (!card) return;

      const title = card.getAttribute('data-title') || card.querySelector('.fk-product-title')?.innerText.trim() || 'Flipkart Product';
      const priceStr = card.getAttribute('data-price') || card.querySelector('.fk-current-price')?.innerText || '0';
      const originalPriceStr = card.getAttribute('data-original-price') || card.querySelector('.fk-original-price')?.innerText || '';
      const img = card.getAttribute('data-img') || card.querySelector('.fk-product-img-wrap img')?.getAttribute('src') || 'images/fk-default.png';

      const price = parsePrice(priceStr);
      const originalPrice = parsePrice(originalPriceStr);

      addProductToCart({ title, price, originalPrice, img });

      // Button state animation
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Added';
      btn.classList.add('in-cart');
      setTimeout(() => {
        btn.innerHTML = '<i class="fa-solid fa-cart-shopping"></i> Add to Cart';
        btn.classList.remove('in-cart');
      }, 1400);
    });
  });

  // Open Cart Trigger
  document.querySelectorAll('.open-cart-trigger').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const cartEl = document.getElementById('fkCartOffcanvas');
      if (cartEl && typeof bootstrap !== 'undefined') {
        const cartModal = bootstrap.Offcanvas.getOrCreateInstance(cartEl);
        cartModal.show();
      }
    });
  });

  // Checkout Button
  const checkoutBtn = document.getElementById('fkCheckoutBtn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (cart.length === 0) {
        showToast('Your cart is empty! Add products first.', 'fa-solid fa-triangle-exclamation', '#ff6b00');
      } else {
        showToast('Order Placed Successfully! Thank you for shopping with Flipkart.', 'fa-solid fa-bag-shopping', '#16a34a');
        cart = [];
        updateCartUI();
        const cartEl = document.getElementById('fkCartOffcanvas');
        if (cartEl && typeof bootstrap !== 'undefined') {
          const cartModal = bootstrap.Offcanvas.getInstance(cartEl);
          if (cartModal) cartModal.hide();
        }
      }
    });
  }

  function openQuickView(card) {
    if (!card || !qvModal) return;

    const title = card.getAttribute('data-title') || card.querySelector('.fk-product-title')?.innerText.trim() || 'Product Details';
    const priceStr = card.getAttribute('data-price') || card.querySelector('.fk-current-price')?.innerText || '0';
    const originalPriceStr = card.getAttribute('data-original-price') || card.querySelector('.fk-original-price')?.innerText || '';
    const img = card.getAttribute('data-img') || card.querySelector('.fk-product-img-wrap img')?.getAttribute('src') || 'images/fk-default.png';
    const rating = card.getAttribute('data-rating') || card.querySelector('.fk-rating-badge')?.innerText.trim().split(' ')[0] || '4.3';
    const reviews = card.getAttribute('data-reviews') || card.querySelector('.fk-rating-count')?.innerText || '(1,250)';
    const discount = card.getAttribute('data-discount') || card.querySelector('.fk-discount-tag')?.innerText || 'Offer';

    const price = parsePrice(priceStr);
    const originalPrice = parsePrice(originalPriceStr);

    currentQvProduct = { title, price, originalPrice, img };

    if (qvModalImg) qvModalImg.src = img;
    if (qvModalTitle) qvModalTitle.innerText = title;
    if (qvModalRating) qvModalRating.innerHTML = `${rating} <i class="fa-solid fa-star"></i>`;
    if (qvModalReviews) qvModalReviews.innerText = `${reviews} Ratings & Reviews`;
    if (qvModalCurrentPrice) qvModalCurrentPrice.innerText = formatRupee(price);
    if (qvModalOriginalPrice) {
      qvModalOriginalPrice.innerText = originalPrice ? formatRupee(originalPrice) : '';
      qvModalOriginalPrice.style.display = originalPrice ? 'inline' : 'none';
    }
    if (qvModalDiscount) qvModalDiscount.innerText = discount;
    if (qvModalDiscountPercent) {
      if (originalPrice && originalPrice > price) {
        const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
        qvModalDiscountPercent.innerText = `${pct}% off`;
        qvModalDiscountPercent.style.display = 'inline';
      } else {
        qvModalDiscountPercent.style.display = 'none';
      }
    }

    qvModal.show();
  }

  document.querySelectorAll('.fk-quickview-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const card = btn.closest('.fk-product-card');
      openQuickView(card);
    });
  });

  document.querySelectorAll('.fk-winter-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.fk-quickview-btn') || e.target.closest('.fk-wishlist-btn') || e.target.closest('.fk-add-cart-btn')) return;
      openQuickView(card);
    });
  });

  document.querySelectorAll('.fk-winter-arrow-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('Exploring Winter Collection...', 'fa-solid fa-snowflake', '#1a56db');
      const firstCard = document.querySelector('.fk-winter-card');
      if (firstCard) openQuickView(firstCard);
    });
  });

  // Modal actions
  if (qvAddToCartBtn) {
    qvAddToCartBtn.addEventListener('click', () => {
      if (currentQvProduct) {
        addProductToCart(currentQvProduct);
        qvModal.hide();
      }
    });
  }

  if (qvBuyNowBtn) {
    qvBuyNowBtn.addEventListener('click', () => {
      if (currentQvProduct) {
        addProductToCart(currentQvProduct);
        qvModal.hide();
        const cartEl = document.getElementById('fkCartOffcanvas');
        if (cartEl && typeof bootstrap !== 'undefined') {
          const cartModal = bootstrap.Offcanvas.getOrCreateInstance(cartEl);
          cartModal.show();
        }
      }
    });
  }

  if (qvPincodeCheckBtn && qvPincodeInput && qvDeliveryEstimate) {
    qvPincodeCheckBtn.addEventListener('click', () => {
      const pin = qvPincodeInput.value.trim();
      if (/^\d{6}$/.test(pin)) {
        qvDeliveryEstimate.innerHTML = `<i class="fa-solid fa-check text-success"></i> Free Delivery to <strong>${pin}</strong> by Tomorrow!`;
        qvDeliveryEstimate.className = 'small text-success fw-semibold ms-1';
        showToast(`Delivery available for ${pin}`, 'fa-solid fa-truck', '#16a34a');
      } else {
        qvDeliveryEstimate.innerHTML = `<i class="fa-solid fa-circle-exclamation text-danger"></i> Please enter valid 6-digit PIN`;
        qvDeliveryEstimate.className = 'small text-danger fw-semibold ms-1';
      }
    });
  }

  if (filterPills.length > 0) {
    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');

        const filterType = pill.getAttribute('data-filter') || 'all';

        productCards.forEach(card => {
          const price = parsePrice(card.getAttribute('data-price') || card.querySelector('.fk-current-price')?.innerText);
          const rating = parseFloat(card.getAttribute('data-rating') || card.querySelector('.fk-rating-badge')?.innerText || '0');
          const category = card.getAttribute('data-category') || '';
          const discountStr = card.getAttribute('data-discount') || card.querySelector('.fk-discount-tag')?.innerText || '0';
          const discountPct = parsePrice(discountStr);

          let visible = true;

          switch (filterType) {
            case 'top-rated':
              visible = rating >= 4.3;
              break;
            case 'under-1000':
              visible = price <= 1000;
              break;
            case 'discount-50':
              visible = discountPct >= 50;
              break;
            case 'electronics':
              visible = category === 'electronics';
              break;
            case 'fashion':
              visible = category === 'fashion';
              break;
            case 'lifestyle':
              visible = category === 'lifestyle';
              break;
            case 'all':
            default:
              visible = true;
              break;
          }

          card.style.display = visible ? 'flex' : 'none';
        });

        // Hide sections that have 0 visible cards
        document.querySelectorAll('.fk-section-card').forEach(section => {
          const visibleCards = section.querySelectorAll('.fk-product-card:not([style*="display: none"])');
          if (filterType !== 'all' && visibleCards.length === 0) {
            section.style.display = 'none';
          } else {
            section.style.display = 'block';
          }
        });
      });
    });
  }

  function performSearch(query) {
    const term = query.toLowerCase().trim();

    productCards.forEach(card => {
      const title = (card.getAttribute('data-title') || card.querySelector('.fk-product-title')?.innerText || '').toLowerCase();

      if (!term || title.includes(term)) {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });

    document.querySelectorAll('.fk-section-card').forEach(section => {
      const visibleCards = section.querySelectorAll('.fk-product-card:not([style*="display: none"])');
      if (term && visibleCards.length === 0) {
        section.style.display = 'none';
      } else {
        section.style.display = 'block';
      }
    });
  }

  searchInputs.forEach(input => {
    input.addEventListener('input', (e) => {
      performSearch(e.target.value);
      searchInputs.forEach(other => {
        if (other !== input) other.value = input.value;
      });
    });

    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        performSearch(input.value);
      }
    });
  });

  searchButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const input = btn.closest('.fk-search-box')?.querySelector('.fk-search-input');
      if (input) performSearch(input.value);
    });
  });

  document.querySelectorAll('.fk-cat-item').forEach(cat => {
    cat.addEventListener('click', () => {
      const catName = cat.querySelector('.fk-cat-label')?.innerText.toLowerCase() || '';

      if (catName.includes('electronic') || catName.includes('mobile')) {
        const target = document.getElementById('electronicsSection');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (catName.includes('toy') || catName.includes('beauty') || catName.includes('food') || catName.includes('grocery')) {
        const target = document.getElementById('toysFoodSection');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (catName.includes('fashion') || catName.includes('winter')) {
        const target = document.getElementById('winterSection');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        searchInputs.forEach(i => i.value = catName);
        performSearch(catName);
      }

      showToast(`Browsing ${cat.querySelector('.fk-cat-label')?.innerText}`, 'fa-solid fa-tags', '#1a56db');
    });
  });

  updateCartUI();
});
