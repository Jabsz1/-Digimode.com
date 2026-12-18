  function renderProductCard(p) {
    const { escapeHTML, formatPrice, paymentMarks } = window.DigiProductDetails;
    const name = escapeHTML(p.name);
    const formattedPrice = formatPrice(p.price);

    const whatsappLink = getProductEnquiryUrl(p);
    const specsList = (p.specs || []).slice(0, 3)
      .map(spec => `<li class="product-spec-item">${escapeHTML(spec)}</li>`)
      .join('');

    return `
      <article class="product-card reveal" data-id="${escapeHTML(p.id)}" data-category="${escapeHTML(p.category)}" data-subcategory="${escapeHTML(p.subcategory)}">
        <button class="product-img-wrap product-img-trigger" type="button" data-product-details="${escapeHTML(p.id)}" aria-label="View details for ${escapeHTML(p.brand)} ${name}" aria-haspopup="dialog">
          <img 
            src="${escapeHTML(p.media?.find(m=>m.kind==='image')?.card||p.image)}"
            class="fit-${p.imageFit==='cover'?'cover':'contain'}"
            ${p.media?.find(m=>m.kind==='image')&&p.media.find(m=>m.kind==='image').id!=='legacy'?`srcset="${escapeHTML(p.media.find(m=>m.kind==='image').thumb)} 320w, ${escapeHTML(p.media.find(m=>m.kind==='image').card)} 720w" sizes="(max-width: 600px) 50vw, 320px"`: ''} 
            alt="${name} by ${escapeHTML(p.brand)}"
            width="400" 
            height="300" 
            loading="lazy" 
             
          />
          <span class="product-brand-tag">${escapeHTML(p.brand)}</span>
        </button>
        <div class="product-body">
          <span class="product-category-sub">${escapeHTML(p.category)} › ${escapeHTML(p.subcategory)}</span>
          <h3 class="product-title"><button type="button" class="product-title-trigger" data-product-details="${escapeHTML(p.id)}" aria-haspopup="dialog">${name}</button></h3>
          <a href="/product/${encodeURIComponent(p.id)}">Product page</a><ul class="product-specs" aria-label="Product highlights">${specsList}</ul>
          <div class="product-footer">
            <div class="product-price">
              <span class="price-label">Catalogue Price</span>
              <span class="price-amount">${formattedPrice}</span>
            </div>
            <a 
              href="${escapeHTML(whatsappLink)}" 
              target="_blank" 
              rel="noopener noreferrer" 
              class="btn btn-outline-whatsapp btn-sm"
              aria-label="Enquire about ${name} on WhatsApp"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;">
                <path d="M17.472 14.382c-.301-.15-1.78-.879-2.056-.98-.276-.1-.477-.15-.678.15-.201.3-.777.98-.953 1.181-.176.2-.351.226-.652.075-.301-.15-1.27-.468-2.42-1.493-.894-.798-1.497-1.784-1.673-2.085-.176-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.176.201-.301.301-.502.1-.2.05-.376-.025-.526-.075-.15-.678-1.635-.929-2.239-.244-.588-.493-.509-.678-.518-.176-.008-.376-.01-.577-.01s-.527.075-.803.376c-.276.3-1.054 1.03-1.054 2.512s1.079 2.913 1.23 3.114c.15.2 2.122 3.24 5.14 4.544.718.31 1.279.496 1.716.635.722.23 1.379.197 1.899.12.579-.087 1.78-.727 2.031-1.43.251-.703.251-1.305.176-1.43-.076-.126-.277-.201-.578-.352z"/>
              </svg>
              Enquire
            </a>
          </div>
          ${Number.isFinite(p.price) && p.price > 0 ? `<div class="product-card-payment">
            ${paymentMarks()}
            <p>With Koko: <strong>3 × approx. ${formatPrice(p.price / 3, 2)}</strong></p>
          </div>
        ` : ''}
        </div>
      </article>
    `;
  }

