/** Shared product detail dialog and payment presentation. */
(function (root) {
  'use strict';

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function formatPrice(value, decimals = 0) {
    if (!Number.isFinite(value) || value <= 0) return "Price on request";
    return `LKR ${Number(value).toLocaleString('en-LK', {
      minimumFractionDigits: decimals, maximumFractionDigits: decimals
    })}`;
  }

  // Calculate in cents; any rounding remainder goes into the final payment.
  function splitPayments(price) {
    if (!Number.isFinite(price) || price <= 0) return [];
    const total = Math.round(price * 100);
    const part = Math.floor(total / 3);
    return [part, part, total - part * 2].map(cents => cents / 100);
  }

  function paymentMarks() {
    return `<div class="payment-marks" aria-label="Payment options: Visa, Mastercard and Koko">
      <span class="payment-mark"><img src="assets/payments/visa.svg" alt="Visa" width="58" height="24"></span>
      <span class="payment-mark"><img src="assets/payments/mastercard.svg" alt="Mastercard" width="48" height="30"></span>
      <span class="payment-mark payment-mark-koko"><img src="assets/payments/koko.png" alt="Koko Sri Lanka" width="2000" height="1000"></span>
    </div>`;
  }

  const api = { escapeHTML, formatPrice, splitPayments, paymentMarks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root.document) return;
  root.DigiProductDetails = api;

  document.addEventListener('DOMContentLoaded', () => {
    const products = root.DIGI_PRODUCTS || [];

    const dialog = document.createElement('dialog');
    dialog.id = 'productDetailDialog';
    dialog.className = 'product-detail-dialog';
    dialog.setAttribute('aria-labelledby', 'detailProductName');
    document.body.appendChild(dialog);
    let opener = null;

    api.open = (id, trigger) => {
      const product = products.find(item => item.id === id);
      if (!product) return;
      opener = trigger || document.activeElement;
      const payments = splitPayments(product.price);
      const name = escapeHTML(product.name);
      const brand = escapeHTML(product.brand);
      const kokoUrl = getWhatsAppLink(`Hello Digi Mode,\n\nI'd like to enquire about ${product.brand} ${product.name}.\nListed price: ${formatPrice(product.price)}\nPreferred payment option: Koko (3 instalments).\nEstimated payments: ${payments.map(value => formatPrice(value, 2)).join(' + ')}.\n\nPlease confirm availability, Koko eligibility and payment details.`);

      dialog.innerHTML = `
        <header class="product-detail-topbar">
          <span class="detail-eyebrow">DIGI MODE <span aria-hidden="true">/</span> PRODUCT DETAILS</span>
          <button class="product-detail-close" type="button" aria-label="Close product details" autofocus>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
          </button>
        </header>
        <div class="product-detail-layout">
          <figure class="product-detail-visual">
            <span class="detail-brand">${brand}</span>
            <img src="${escapeHTML(product.image)}" alt="${brand} ${name}" width="800" height="600" class="product-detail-image">
            <div class="detail-visual-caption"><span>${escapeHTML(product.subcategory)}</span><span>Thoughtfully chosen.<br>For everyday living.</span></div>
          </figure>
          <div class="product-detail-content">
            <p class="detail-category">${escapeHTML(product.category)}</p>
            <h2 id="detailProductName">${name}</h2>
            <p class="detail-description">${escapeHTML(product.description)}</p>
            <section class="detail-features" aria-labelledby="detailFeaturesTitle">
              <h3 id="detailFeaturesTitle">At a glance</h3>
              <div class="detail-features-layout">
                <ul>${(product.specs || []).map(spec => `<li><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m4 10 4 4 8-8"/></svg>${escapeHTML(spec)}</li>`).join('')}</ul>
                <a class="btn btn-primary detail-feature-enquiry" href="${escapeHTML(getProductEnquiryUrl(product))}" target="_blank" rel="noopener noreferrer"><span>Enquire about this product</span><span aria-hidden="true">↗</span></a>
              </div>
            </section>
            <div class="detail-price-row"><div><span class="price-label">Catalogue price</span><p class="detail-price">${formatPrice(product.price)}</p></div><span class="detail-currency">Sri Lankan rupees</span></div>
            ${payments.length ? `<section class="detail-payments" aria-labelledby="detailPaymentsTitle">
              <div class="detail-payment-heading"><h3 id="detailPaymentsTitle">Payment options</h3>${paymentMarks()}</div>
              <div class="koko-plan">
                <div class="koko-plan-heading"><span class="koko-logo"><img src="assets/payments/koko.png" alt="Koko Sri Lanka" width="2000" height="1000"></span><div><h4>A little now. The rest later.</h4><p>Split your price into 3 interest-free payments.</p></div></div>
                <ol class="koko-instalments">${payments.map((amount, index) => `<li><span class="instalment-step">0${index + 1}</span><span class="instalment-label">${['Today', 'In 30 days', 'In 60 days'][index]}</span><strong>${formatPrice(amount, 2)}</strong></li>`).join('')}</ol>
                <p class="koko-terms">Estimated split, subject to your Koko limit and approval. Final payment may include a rounding adjustment. <a href="https://www.paykoko.com/terms" target="_blank" rel="noopener noreferrer">Koko terms apply<span class="sr-only"> (opens in a new tab)</span></a>.</p>
              </div>
            </section>
            <div class="detail-actions">
              <a class="detail-koko-enquiry" href="${escapeHTML(kokoUrl)}" target="_blank" rel="noopener noreferrer">Enquire with Koko <span aria-hidden="true">↗</span></a>
            </div>
            ` : ''}
            <p class="detail-enquiry-note">Our team will confirm availability, delivery and payment arrangements on WhatsApp.</p>
          </div>
        </div>`;
      if(window.renderDigiGallery)window.renderDigiGallery(dialog.querySelector('.product-detail-image'),product);else dialog.querySelector('.product-detail-image').addEventListener('error', event => handleImageError(event.target));
      dialog.querySelector('.product-detail-close').addEventListener('click', () => dialog.close());
      document.documentElement.classList.add('product-dialog-open');
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
    };

    // Native dialog handles Escape, focus containment and the inert background.
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('product-dialog-open');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    let backdropPointerDown = false;
    const isOutside = event => {
      const bounds = dialog.getBoundingClientRect();
      return event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
    };
    dialog.addEventListener('pointerdown', event => { backdropPointerDown = event.target === dialog && isOutside(event); });
    dialog.addEventListener('click', event => {
      if (backdropPointerDown && event.target === dialog && isOutside(event)) dialog.close();
      backdropPointerDown = false;
    });
    document.addEventListener('click', event => {
      const trigger = event.target.closest('[data-product-details]');
      if (trigger) api.open(trigger.dataset.productDetails, trigger);
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
