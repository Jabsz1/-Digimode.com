/**
 * DIGI MODE — Core Client Interactions
 * Navigation, Theme Toggle, Scroll Reveals (IntersectionObserver), Mobile Drawer
 */

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll("[data-whatsapp]").forEach(a=>a.href=getWhatsAppLink(a.dataset.message || ""));
  document.querySelectorAll(".nav-link,.mobile-menu-link").forEach(a=>{if(new URL(a.href).pathname.replace(/^\/$/,"/index.html")===location.pathname.replace(/^\/$/,"/index.html")){a.classList.add("is-active");a.setAttribute("aria-current","page");}});
  initStickyHeader();
  initThemeToggle();
  initScrollReveals();
  initMobileNavigation();
  initContactForm();
  initHeroCarousel();
});

/**
 * 1. Sticky Header Condensation (> 80px scroll)
 */
function initStickyHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const handleScroll = () => {
    if (window.scrollY > 80) {
      header.classList.add('is-sticky');
    } else {
      header.classList.remove('is-sticky');
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();
}

/**
 * 2. Theme Toggle (Porcelain & Jade <-> Midnight & Brass)
 */
function initThemeToggle() {
  const toggleButtons = document.querySelectorAll('.theme-toggle-btn');
  const root = document.documentElement;

  const updateButtonsAria = (isDark) => {
    toggleButtons.forEach(btn => {
      btn.setAttribute('aria-label', isDark ? 'Switch to Porcelain & Jade theme' : 'Switch to Midnight & Brass theme');
      btn.setAttribute('title', isDark ? 'Switch to Porcelain & Jade theme' : 'Switch to Midnight & Brass theme');
    });
  };

  const isDarkCurrent = root.getAttribute('data-theme') === 'dark';
  updateButtonsAria(isDarkCurrent);

  toggleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const currentlyDark = root.getAttribute('data-theme') === 'dark';
      const newTheme = currentlyDark ? 'light' : 'dark';

      if (newTheme === 'dark') {
        root.setAttribute('data-theme', 'dark');
        try { localStorage.setItem('digimode-theme', 'dark'); } catch {}
        updateButtonsAria(true);
      } else {
        root.removeAttribute('data-theme');
        try { localStorage.setItem('digimode-theme', 'light'); } catch {}
        updateButtonsAria(false);
      }

      window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: newTheme } }));
    });
  });
}

/**
 * 3. Scroll Reveals via IntersectionObserver (threshold: 0.15, runs once)
 */
function initScrollReveals() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal, .reveal-scale').forEach(el => {
      el.classList.add('is-revealed');
    });
    return;
  }

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -40px 0px'
  });

  document.querySelectorAll('.reveal, .reveal-scale').forEach(el => {
    revealObserver.observe(el);
  });
}

/**
 * 4. Fullscreen Mobile Navigation Overlay
 */
function initMobileNavigation() {
  const toggleBtn = document.querySelector('.mobile-toggle');
  const closeBtn = document.querySelector('.mobile-menu-close');
  const overlay = document.querySelector('.mobile-menu-overlay');
  const menuLinks = document.querySelectorAll('.mobile-menu-link');

  if (!toggleBtn || !overlay) return;

  const openMenu = () => {
    overlay.inert = false;
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    toggleBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  };

  const closeMenu = () => {
    overlay.classList.remove('is-open');
    overlay.inert = true;
    overlay.setAttribute('aria-hidden', 'true');
    toggleBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    toggleBtn.focus();
  };

  overlay.inert = true;
  toggleBtn.addEventListener('click', openMenu);
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);

  menuLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && overlay.classList.contains('is-open')) { const items = [...overlay.querySelectorAll('a[href],button:not([disabled])')]; const first=items[0],last=items.at(-1); if(e.shiftKey && (document.activeElement===first || !overlay.contains(document.activeElement))){e.preventDefault();last?.focus();} else if(!e.shiftKey && (document.activeElement===last || !overlay.contains(document.activeElement))){e.preventDefault();first?.focus();} }
    if (e.key === 'Escape' && overlay.classList.contains('is-open')) {
      closeMenu();
    }
  });
}

/**
 * 5. Contact Form to WhatsApp Transmitter
 */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('input',e=>e.target.setCustomValidity?.(''));
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = form.querySelector('[name="name"]')?.value || '';
    const phone = form.querySelector('[name="phone"]')?.value || '';
    const category = form.querySelector('[name="category"]')?.value || '';
    const message = form.querySelector('[name="message"]')?.value || '';

    const phoneField=form.querySelector('[name=phone]'); const nameField=form.querySelector('[name=name]');
    if(!name.trim()){nameField.setCustomValidity('Enter your name');nameField.reportValidity();return;}
    if(!/^(?:0|\+94|94)7\d{8}$/.test(phone.replace(/[\s-]/g,''))){phoneField.setCustomValidity('Enter a valid Sri Lankan mobile number');phoneField.reportValidity();return;}
    const whatsappUrl = getContactEnquiryUrl({ name, phone, category, message });
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  });
}

/**
 * 6. Hero 6 Best-Selling Products Carousel
 */
function initHeroCarousel() {
  const carousel = document.getElementById('heroCarousel');
  if (!carousel) return;

  const slides = Array.from(carousel.querySelectorAll('.hero-slide'));
  const dots = Array.from(carousel.querySelectorAll('.hero-dot'));
  const prevBtn = carousel.querySelector('#heroPrevBtn');
  const nextBtn = carousel.querySelector('#heroNextBtn');
  const pillText = carousel.querySelector('#heroPillText');
  const badgeTag = carousel.querySelector('#heroBadgeTag');
  const badgeTitle = carousel.querySelector('#heroBadgeTitle');
  const badgePrice = carousel.querySelector('#heroBadgePrice');
  const badgeLink = carousel.querySelector('#heroBadgeLink');

  if (slides.length === 0) return;

  let currentIndex = -1;
  let autoPlayTimer = null;
  let paused = false;
  const pause=document.createElement("button");pause.type="button";pause.className="btn btn-secondary btn-sm";pause.textContent="Pause";carousel.querySelector(".hero-carousel-controls")?.append(pause);pause.onclick=()=>{paused=!paused;pause.textContent=paused?"Play":"Pause";paused?stopAutoPlay():startAutoPlay();};
  const ROTATE_INTERVAL = 4200; // 4.2 seconds

  function updateSlide(newIndex) {
    if (newIndex === currentIndex && slides[currentIndex].classList.contains('is-active')) return;

    // Remove active from previous
    slides[currentIndex]?.classList.remove('is-active');
    const prevLink = slides[currentIndex]?.querySelector('.hero-slide-link');
    if (prevLink) prevLink.setAttribute('tabindex', '-1');

    if (dots[currentIndex]) {
      dots[currentIndex].classList.remove('is-active');
      dots[currentIndex].setAttribute('aria-selected', 'false');
    }

    // Set new index
    currentIndex = (newIndex + slides.length) % slides.length;
    const activeSlide = slides[currentIndex];

    // Activate new
    activeSlide.classList.add('is-active');
    const activeLink = activeSlide.querySelector('.hero-slide-link');
    if (activeLink) activeLink.setAttribute('tabindex', '0');

    if (dots[currentIndex]) {
      dots[currentIndex].classList.add('is-active');
      dots[currentIndex].setAttribute('aria-selected', 'true');
    }

    // Read slide data
    const brand = activeSlide.dataset.brand || '';
    const category = activeSlide.dataset.category || '';
    const title = activeSlide.dataset.title || '';
    const price = activeSlide.dataset.price || '';
    const link = activeSlide.dataset.link || 'products.html';

    // Update Pill
    if (pillText) {
      pillText.textContent = `Best Seller ${currentIndex + 1} of ${slides.length}`;
    }

    // Update Bottom Floating Card with subtle micro-transition
    if (badgeTag) badgeTag.textContent = `${brand} · ${category}`;
    if (badgeTitle) badgeTitle.textContent = title;
    if (badgePrice) badgePrice.textContent = price;
    if (badgeLink) {
      badgeLink.href = link;
      badgeLink.setAttribute('aria-label', `Explore ${title} - ${price}`);
    }
  }

  function startAutoPlay() {
    if (paused) return;
    stopAutoPlay();
    autoPlayTimer = setInterval(() => {
      updateSlide(currentIndex + 1);
    }, ROTATE_INTERVAL);
  }

  function stopAutoPlay() {
    if (autoPlayTimer) {
      clearInterval(autoPlayTimer);
      autoPlayTimer = null;
    }
  }

  // Navigation button listeners
  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      updateSlide(currentIndex - 1);
      stopAutoPlay();
      startAutoPlay();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      updateSlide(currentIndex + 1);
      stopAutoPlay();
      startAutoPlay();
    });
  }

  // Dot click listeners
  dots.forEach((dot, idx) => {
    dot.addEventListener('click', (e) => {
      e.preventDefault();
      updateSlide(idx);
      stopAutoPlay();
      startAutoPlay();
    });
  });

  // Pause on hover & focus
  carousel.addEventListener('mouseenter', stopAutoPlay);
  carousel.addEventListener('mouseleave', startAutoPlay);
  carousel.addEventListener('focusin', stopAutoPlay);
  carousel.addEventListener('focusout', startAutoPlay);

  // Keyboard navigation when focused inside carousel
  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      updateSlide(currentIndex - 1);
      stopAutoPlay();
      startAutoPlay();
    } else if (e.key === 'ArrowRight') {
      updateSlide(currentIndex + 1);
      stopAutoPlay();
      startAutoPlay();
    }
  });

  // Simple touch swipe support for mobile
  let touchStartX = 0;
  carousel.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
    stopAutoPlay();
  }, { passive: true });

  carousel.addEventListener('touchend', (e) => {
    const touchEndX = e.changedTouches[0].screenX;
    const diff = touchEndX - touchStartX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        updateSlide(currentIndex - 1);
      } else {
        updateSlide(currentIndex + 1);
      }
    }
    startAutoPlay();
  }, { passive: true });

  // Start auto-rotation
  updateSlide(0);
  startAutoPlay();
}
