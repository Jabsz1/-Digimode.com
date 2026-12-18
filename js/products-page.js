/**
 * DIGI MODE — Products Catalogue & Directory Engine
 * Features: Sticky left category rail, expanding accordion, live search, 
 * deep-linking URL hash sync, scroll progress, and WhatsApp link generation.
 */

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('productsCatalogueApp')) return;
  initProductsApp();
});

function initProductsApp() {
  const productsData = typeof DIGI_PRODUCTS !== 'undefined' ? DIGI_PRODUCTS : (window.DIGI_PRODUCTS || []);
  const categoriesData = typeof DIGI_CATEGORIES !== 'undefined' ? DIGI_CATEGORIES : (window.DIGI_CATEGORIES || []);

  const state = {
    activeCategorySlug: 'tv-audio',
    activeSubcategorySlug: null,
    searchQuery: '',
    products: productsData,
    categories: categoriesData
  };

  const railListEl = document.getElementById('railCategoryList');
  const mainContentEl = document.getElementById('directoryContentArea');
  const searchInput = document.getElementById('catalogueSearchInput');
  const searchClearBtn = document.getElementById('searchClearBtn');
  const resultsCountEl = document.getElementById('resultsCountText');
  const progressBar = document.getElementById('catalogueProgressBar');

  // 1. Initial State from URL Hash
  const readHash = () => {
    const rawHash = window.location.hash.replace(/^#/, '').trim();
    if (!rawHash) return;

    // Check if hash matches a category slug
    const catMatch = state.categories.find(c => c.slug === rawHash);
    if (catMatch) {
      state.activeCategorySlug = catMatch.slug;
      state.activeSubcategorySlug = null;
      return;
    }

    // Check if hash matches a subcategory slug
    for (const cat of state.categories) {
      const subMatch = cat.subcategories.find(s => s.slug === rawHash);
      if (subMatch) {
        state.activeCategorySlug = cat.slug;
        state.activeSubcategorySlug = subMatch.slug;
        return;
      }
    }
  };

  readHash();

  // 2. Render Left Category Rail
  function renderRail() {
    if (!railListEl) return;
    railListEl.innerHTML = '';

    state.categories.forEach(cat => {
      const isCatActive = (cat.slug === state.activeCategorySlug) && !state.searchQuery;
      const catProductsCount = state.products.filter(p => p.categorySlug === cat.slug).length;

      const li = document.createElement('li');
      li.className = `rail-cat-item ${isCatActive ? 'is-active is-expanded' : ''}`;
      li.setAttribute('data-category-slug', cat.slug);

      // Main Category Trigger
      const catBtn = document.createElement('button');
      catBtn.className = 'rail-cat-btn';
      catBtn.type = 'button';
      catBtn.setAttribute('aria-expanded', isCatActive ? 'true' : 'false');
      catBtn.innerHTML = `
        <span class="rail-cat-name">${cat.name}</span>
        <svg class="rail-cat-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      `;

      catBtn.addEventListener('click', () => {
        state.searchQuery = '';
        if (searchInput) searchInput.value = '';
        if (searchClearBtn) searchClearBtn.classList.remove('is-visible');

        state.activeCategorySlug = cat.slug;
        state.activeSubcategorySlug = null;
        history.pushState(null, '', `#${cat.slug}`);
        renderRail();
        renderCatalogue();
      });

      // Subcategories List (Accordion Body)
      const subUl = document.createElement('ul');
      subUl.className = 'rail-subcat-list';

      // "All Subcategories" option
      const allSubLi = document.createElement('li');
      const allSubBtn = document.createElement('button');
      allSubBtn.className = `rail-subcat-btn ${isCatActive && !state.activeSubcategorySlug ? 'is-active' : ''}`;
      allSubBtn.type = 'button';
      allSubBtn.innerHTML = `<span>All in ${cat.name}</span> <span class="cat-strip-count">${catProductsCount}</span>`;
      allSubBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.activeCategorySlug = cat.slug;
        state.activeSubcategorySlug = null;
        history.pushState(null, '', `#${cat.slug}`);
        renderRail();
        renderCatalogue();
      });
      allSubLi.appendChild(allSubBtn);
      subUl.appendChild(allSubLi);

      cat.subcategories.forEach(sub => {
        const isSubActive = isCatActive && (state.activeSubcategorySlug === sub.slug);
        const subProductsCount = state.products.filter(p => p.categorySlug === cat.slug && p.subcategorySlug === sub.slug).length;

        const subLi = document.createElement('li');
        const subBtn = document.createElement('button');
        subBtn.className = `rail-subcat-btn ${isSubActive ? 'is-active' : ''}`;
        subBtn.type = 'button';
        subBtn.innerHTML = `<span>${sub.name}</span> <span class="cat-strip-count">${subProductsCount}</span>`;

        subBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.activeCategorySlug = cat.slug;
          state.activeSubcategorySlug = sub.slug;
          history.pushState(null, '', `#${sub.slug}`);
          renderRail();
          renderCatalogue();
        });

        subLi.appendChild(subBtn);
        subUl.appendChild(subLi);
      });

      li.appendChild(catBtn);
      li.appendChild(subUl);
      railListEl.appendChild(li);
    });
  }

  // 3. Render Product Card HTML
  // 4. Render Main Content (Categories / Subcategories OR Live Search)
  function renderCatalogue() {
    if (!mainContentEl) return;

    // A. Search Mode
    if (state.searchQuery.trim().length > 0) {
      const q = state.searchQuery.trim().toLowerCase();
      const filtered = state.products.filter(p => {
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.specs && p.specs.some(s => s.toLowerCase().includes(q)))
        );
      });

      if (resultsCountEl) {
        resultsCountEl.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? '' : 's'} matching "${state.searchQuery}"`;
      }

      if (filtered.length === 0) {
        mainContentEl.innerHTML = `
          <div class="empty-catalogue-state">
            <h3>No matching appliances found</h3>
            <p class="text-muted">We couldn't find any products matching "${window.DigiProductDetails.escapeHTML(state.searchQuery)}". Try a brand name like Samsung or LG, or general terms like TV, Oven, Blender.</p>
            <button class="btn btn-secondary btn-sm" id="resetSearchBtn">Clear Search Filter</button>
          </div>
        `;
        document.getElementById('resetSearchBtn')?.addEventListener('click', () => {
          state.searchQuery = '';
          if (searchInput) searchInput.value = '';
          if (searchClearBtn) searchClearBtn.classList.remove('is-visible');
          renderRail();
          renderCatalogue();
        });
        return;
      }

      mainContentEl.innerHTML = `
        <div class="category-banner">
          <h2 class="category-banner-title">Search Results</h2>
          <p class="category-banner-desc">Showing products across all ${state.categories.length} showroom categories.</p>
        </div>
        <div class="catalogue-grid">
          ${filtered.map(renderProductCard).join('')}
        </div>
      `;

      window.initScrollReveals?.();
      return;
    }

    // B. Category / Subcategory Mode
    const currentCat = state.categories.find(c => c.slug === state.activeCategorySlug) || state.categories[0];
    if (!currentCat) return;
    const catProducts = state.products.filter(p => p.categorySlug === currentCat.slug);

    if (resultsCountEl) {
      resultsCountEl.textContent = `Showing ${currentCat.name} (${catProducts.length} models)`;
    }

    // Determine subcategories to display
    const subcatsToDisplay = state.activeSubcategorySlug
      ? currentCat.subcategories.filter(s => s.slug === state.activeSubcategorySlug)
      : currentCat.subcategories;

    let subcatSectionsHtml = '';

    subcatsToDisplay.forEach(sub => {
      const subItems = state.products.filter(p => p.categorySlug === currentCat.slug && p.subcategorySlug === sub.slug);

      subcatSectionsHtml += `
        <section class="subcategory-group" id="${sub.slug}">
          <div class="subcategory-group-header">
            <div>
              <h3 class="subcategory-title">${sub.name}</h3>
              <span class="subcategory-count">${subItems.length} Models available</span>
            </div>
          </div>
          <div class="catalogue-grid">
            ${subItems.length ? subItems.map(renderProductCard).join('') : '<p>New products coming soon. Contact us for availability.</p>'}
          </div>
        </section>
      `;
    });

    const bannerImg = currentCat.image || '';
    const bannerStyle = bannerImg ? `style="background-image: url('${bannerImg}');"` : '';
    const bannerDesc = currentCat.description || 'Explore verified Sri Lankan inventory with manufacturer warranty and direct WhatsApp consultation.';

    mainContentEl.innerHTML = `
      <div class="category-banner ${bannerImg ? 'has-bg' : ''}" ${bannerStyle}>
        <div class="category-banner-overlay"></div>
        <div class="category-banner-content">
          <h2 class="category-banner-title">${currentCat.name}</h2>
          <p class="category-banner-desc">${bannerDesc}</p>
        </div>
      </div>
      ${subcatSectionsHtml}
    `;

    // Re-trigger scroll reveal for newly added elements
    if (typeof initScrollReveals === 'function') {
      initScrollReveals();
    }
  }

  // 5. Search Bar Handling
  let searchTimer;
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      state.searchQuery = e.target.value;
      if (searchClearBtn) {
        if (state.searchQuery.length > 0) {
          searchClearBtn.classList.add('is-visible');
        } else {
          searchClearBtn.classList.remove('is-visible');
        }
      }
      searchTimer=setTimeout(()=>{renderRail();renderCatalogue();},120);
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      state.searchQuery = '';
      if (searchInput) searchInput.value = '';
      searchClearBtn.classList.remove('is-visible');
      renderRail();
      renderCatalogue();
    });
  }

  // 6. Scroll Progress Bar
  const handleScrollProgress = () => {
    if (!progressBar) return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) {
      progressBar.style.width = '0%';
      return;
    }
    const scrolled = (window.scrollY / docHeight) * 100;
    progressBar.style.width = `${Math.min(100, Math.max(0, scrolled))}%`;
  };

  window.addEventListener('scroll', handleScrollProgress, { passive: true });
  handleScrollProgress();

  // 7. Listen to Popstate / Hashchange
  window.addEventListener('hashchange', () => {
    readHash();
    renderRail();
    renderCatalogue();
  });

  // Initial Run
  renderRail();
  renderCatalogue();
}
