(() => {
  'use strict';

  const THEME_STORAGE_KEY = 'mg_portfolio_theme';
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /**
   * Vérifie qu'une URL externe utilise uniquement HTTP ou HTTPS.
   * @param {string} value
   * @returns {boolean}
   */
  function isSafeHttpUrl(value) {
    if (!value || typeof value !== 'string') {
      return false;
    }
    try {
      const parsed = new URL(value.trim(), window.location.origin);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  /**
   * Vérifie qu'un chemin d'image reste local et relatif au dossier images/.
   * @param {string} value
   * @returns {boolean}
   */
  function isSafeLocalImage(value) {
    if (!value || typeof value !== 'string') {
      return false;
    }
    const trimmed = value.trim();
    return /^images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp|svg)$/i.test(trimmed);
  }

  /**
   * Indique si l'utilisateur préfère réduire les animations.
   * @returns {boolean}
   */
  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  /* ==================== 1. THÈME CLAIR / SOMBRE ==================== */
  function initTheme() {
    const toggleBtn = document.getElementById('theme-toggle');
    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    if (!toggleBtn) {
      return;
    }

    function readSavedTheme() {
      try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        return stored === 'dark' || stored === 'light' ? stored : null;
      } catch {
        return null;
      }
    }

    function saveTheme(theme) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // Ignorer si le stockage local est bloqué par le navigateur
      }
    }

    function applyTheme(theme) {
      const isDark = theme === 'dark';
      root.setAttribute('data-theme', theme);
      toggleBtn.setAttribute('aria-pressed', String(isDark));
      toggleBtn.setAttribute(
        'aria-label',
        isDark ? 'Activer le mode clair' : 'Activer le mode sombre'
      );
      if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#071121' : '#0A1628');
      }
    }

    const systemPrefersDark =
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = readSavedTheme() || (systemPrefersDark ? 'dark' : 'light');
    applyTheme(initialTheme);

    toggleBtn.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      saveTheme(next);
    });
  }

  /* ==================== 2. NAVIGATION RESPONSIVE & ACTIVE ==================== */
  function initNavigation() {
    const menuBtn = document.getElementById('menu-toggle');
    const nav = document.querySelector('.site-nav');
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));

    if (!menuBtn || !nav) {
      return;
    }

    function setMenuOpen(isOpen) {
      nav.classList.toggle('is-open', isOpen);
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      menuBtn.setAttribute(
        'aria-label',
        isOpen ? 'Fermer le menu de navigation' : 'Ouvrir le menu de navigation'
      );
    }

    menuBtn.addEventListener('click', () => {
      const isCurrentlyOpen = menuBtn.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isCurrentlyOpen);
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        setMenuOpen(false);
      });
    });

    document.addEventListener('click', (event) => {
      if (
        menuBtn.getAttribute('aria-expanded') === 'true' &&
        !nav.contains(event.target) &&
        !menuBtn.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        menuBtn.focus();
      }
    });

    // Mise en évidence de la section visible
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    if ('IntersectionObserver' in window && sections.length > 0) {
      const sectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              return;
            }
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              const targetHref = link.getAttribute('href');
              link.classList.toggle('is-active', targetHref === `#${id}`);
            });
          });
        },
        {
          rootMargin: '-35% 0px -55% 0px',
          threshold: 0
        }
      );

      sections.forEach((section) => sectionObserver.observe(section));
    }
  }

  /* ==================== 3. RETOUR EN HAUT ==================== */
  function initBackToTop() {
    const backToTopBtn = document.getElementById('back-to-top');
    if (!backToTopBtn) {
      return;
    }

    function updateVisibility() {
      const shouldShow = window.scrollY > 380;
      backToTopBtn.hidden = !shouldShow;
    }

    window.addEventListener('scroll', updateVisibility, { passive: true });
    updateVisibility();

    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    });
  }

  /* ==================== 4. ANIMATIONS AU DÉFILEMENT ==================== */
  function initScrollReveal() {
    const revealItems = Array.from(document.querySelectorAll('.reveal'));
    if (revealItems.length === 0) {
      return;
    }

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      revealItems.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: '0px 0px -60px 0px',
        threshold: 0.08
      }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* ==================== 5. GALERIE PORTFOLIO INTERACTIVE ==================== */
  function initPortfolio() {
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
    const projectCards = Array.from(document.querySelectorAll('.project-card'));
    const emptyNotice = document.getElementById('portfolio-empty');

    const modal = document.getElementById('project-modal');
    const modalClose = document.getElementById('modal-close');
    const modalImage = document.getElementById('modal-image');
    const modalCategory = document.getElementById('modal-category');
    const modalTitle = document.getElementById('modal-title');
    const modalSummary = document.getElementById('modal-summary');
    const modalTechList = document.getElementById('modal-tech-list');
    const modalLink = document.getElementById('modal-link');
    const modalNoLink = document.getElementById('modal-no-link');
    const modalContactCta = document.getElementById('modal-contact-cta');

    let lastTriggerBtn = null;

    function applyFilter(category) {
      let visibleCount = 0;

      projectCards.forEach((card) => {
        const cardCategory = card.dataset.category || '';
        const matches = category === 'all' || cardCategory === category;
        card.classList.toggle('is-hidden', !matches);
        if (matches) {
          card.classList.add('is-visible');
          visibleCount += 1;
        }
      });

      if (emptyNotice) {
        emptyNotice.hidden = visibleCount > 0;
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.dataset.filter || 'all';
        filterButtons.forEach((otherBtn) => {
          const isCurrent = otherBtn === btn;
          otherBtn.classList.toggle('is-active', isCurrent);
          otherBtn.setAttribute('aria-pressed', String(isCurrent));
        });
        applyFilter(selected);
      });
    });

    function clearElementChildren(element) {
      while (element.firstChild) {
        element.removeChild(element.firstChild);
      }
    }

    function openProjectModal(card, triggerBtn) {
      if (!modal || !modalTitle || !modalSummary || !modalTechList) {
        return;
      }

      lastTriggerBtn = triggerBtn;

      const title = card.dataset.projectTitle || 'Projet';
      const category = card.dataset.projectCategory || '';
      const summary = card.dataset.projectSummary || '';
      const imageSrc = card.dataset.projectImage || '';
      const imageAlt = card.dataset.projectAlt || title;
      const techRaw = card.dataset.projectTech || '';
      const projectUrl = card.dataset.projectUrl || '';

      if (modalCategory) {
        modalCategory.textContent = category;
      }
      modalTitle.textContent = title;
      modalSummary.textContent = summary;

      if (modalImage && isSafeLocalImage(imageSrc)) {
        modalImage.src = imageSrc;
        modalImage.alt = imageAlt;
      }

      clearElementChildren(modalTechList);
      techRaw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .forEach((tech) => {
          const li = document.createElement('li');
          li.textContent = tech;
          modalTechList.appendChild(li);
        });

      if (modalLink && modalNoLink) {
        if (isSafeHttpUrl(projectUrl)) {
          modalLink.href = projectUrl.trim();
          modalLink.hidden = false;
          modalNoLink.hidden = true;
        } else {
          modalLink.removeAttribute('href');
          modalLink.hidden = true;
          modalNoLink.hidden = false;
        }
      }

      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (modalClose) {
        modalClose.focus();
      }
    }

    function closeProjectModal() {
      if (!modal || modal.hidden) {
        return;
      }
      modal.hidden = true;
      document.body.style.overflow = '';
      if (lastTriggerBtn && typeof lastTriggerBtn.focus === 'function') {
        lastTriggerBtn.focus();
      }
      lastTriggerBtn = null;
    }

    projectCards.forEach((card) => {
      const detailBtn = card.querySelector('.project-detail-btn');
      if (detailBtn) {
        detailBtn.addEventListener('click', () => openProjectModal(card, detailBtn));
      }
    });

    if (modalClose) {
      modalClose.addEventListener('click', closeProjectModal);
    }

    if (modalContactCta) {
      modalContactCta.addEventListener('click', closeProjectModal);
    }

    if (modal) {
      modal.addEventListener('click', (event) => {
        if (event.target === modal) {
          closeProjectModal();
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && modal && !modal.hidden) {
        closeProjectModal();
      }
    });
  }

  /* ==================== 6. FORMULAIRE DE CONTACT FRONTEND ==================== */
  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) {
      return;
    }

    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    const serviceInput = document.getElementById('contact-service');
    const messageInput = document.getElementById('contact-message');
    const messageCounter = document.getElementById('message-counter');

    const errorName = document.getElementById('error-name');
    const errorEmail = document.getElementById('error-email');
    const errorService = document.getElementById('error-service');
    const errorMessage = document.getElementById('error-message');

    const statusBox = document.getElementById('form-status');
    const statusText = document.getElementById('form-status-text');
    const statusActions = document.getElementById('form-status-actions');
    const mailtoLink = document.getElementById('mailto-generated-link');
    const copyBtn = document.getElementById('copy-message-btn');
    const directEmailEl = document.getElementById('direct-email-link');

    let latestFormattedMessage = '';

    function getTargetEmail() {
      if (directEmailEl && directEmailEl.getAttribute('href')) {
        const href = directEmailEl.getAttribute('href');
        if (href.startsWith('mailto:')) {
          return href.slice('mailto:'.length).trim();
        }
      }
      return 'contact@mahamadou-gassama.example';
    }

    function setFieldError(input, errorEl, message) {
      if (!input || !errorEl) {
        return;
      }
      errorEl.textContent = message;
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }

    function validateName() {
      const value = nameInput ? nameInput.value.trim() : '';
      if (value.length < 2) {
        setFieldError(nameInput, errorName, 'Veuillez saisir un nom complet (au moins 2 caractères).');
        return false;
      }
      if (value.length > 80) {
        setFieldError(nameInput, errorName, 'Le nom ne doit pas dépasser 80 caractères.');
        return false;
      }
      setFieldError(nameInput, errorName, '');
      return true;
    }

    function validateEmail() {
      const value = emailInput ? emailInput.value.trim() : '';
      if (!value || !EMAIL_REGEX.test(value)) {
        setFieldError(emailInput, errorEmail, 'Veuillez saisir une adresse e-mail valide.');
        return false;
      }
      setFieldError(emailInput, errorEmail, '');
      return true;
    }

    function validateService() {
      const value = serviceInput ? serviceInput.value.trim() : '';
      if (!value) {
        setFieldError(serviceInput, errorService, 'Veuillez sélectionner une prestation.');
        return false;
      }
      setFieldError(serviceInput, errorService, '');
      return true;
    }

    function validateMessage() {
      const value = messageInput ? messageInput.value.trim() : '';
      if (value.length < 15) {
        setFieldError(
          messageInput,
          errorMessage,
          'Veuillez décrire votre besoin en au moins 15 caractères.'
        );
        return false;
      }
      if (value.length > 1500) {
        setFieldError(
          messageInput,
          errorMessage,
          'Votre message ne doit pas dépasser 1500 caractères.'
        );
        return false;
      }
      setFieldError(messageInput, errorMessage, '');
      return true;
    }

    function updateCounter() {
      if (messageInput && messageCounter) {
        const len = messageInput.value.length;
        messageCounter.textContent = `${len} / 1500`;
      }
    }

    if (messageInput) {
      messageInput.addEventListener('input', () => {
        updateCounter();
        if (messageInput.getAttribute('aria-invalid') === 'true') {
          validateMessage();
        }
      });
      updateCounter();
    }

    if (nameInput) {
      nameInput.addEventListener('blur', validateName);
    }
    if (emailInput) {
      emailInput.addEventListener('blur', validateEmail);
    }
    if (serviceInput) {
      serviceInput.addEventListener('change', validateService);
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const isNameValid = validateName();
      const isEmailValid = validateEmail();
      const isServiceValid = validateService();
      const isMessageValid = validateMessage();

      if (!isNameValid || !isEmailValid || !isServiceValid || !isMessageValid) {
        if (statusBox && statusText && statusActions) {
          statusBox.hidden = false;
          statusBox.classList.add('is-error');
          statusText.textContent = 'Merci de corriger les champs signalés avant de poursuivre.';
          statusActions.hidden = true;
        }
        return;
      }

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const service = serviceInput.value.trim();
      const message = messageInput.value.trim();

      latestFormattedMessage = [
        `Bonjour Mahamadou Gassama,`,
        ``,
        `Nom : ${name}`,
        `E-mail : ${email}`,
        `Prestation souhaitée : ${service}`,
        ``,
        `Message :`,
        message
      ].join('\n');

      const subject = `Demande de devis / contact — ${service}`;
      const mailtoHref = `mailto:${encodeURIComponent(getTargetEmail())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(latestFormattedMessage)}`;

      if (mailtoLink) {
        mailtoLink.setAttribute('href', mailtoHref);
      }

      if (statusBox && statusText && statusActions) {
        statusBox.hidden = false;
        statusBox.classList.remove('is-error');
        statusText.textContent =
          'Votre message a été validé localement dans le navigateur. Aucun serveur backend n\'étant connecté à ce site statique, choisissez ci-dessous d\'ouvrir votre messagerie ou de copier le message pour l\'envoyer.';
        statusActions.hidden = false;
      }
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        if (!latestFormattedMessage) {
          return;
        }
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(latestFormattedMessage);
            copyBtn.textContent = 'Message copié !';
            window.setTimeout(() => {
              copyBtn.textContent = 'Copier le message';
            }, 2500);
          } else {
            copyBtn.textContent = 'Copie non supportée par ce navigateur';
          }
        } catch {
          copyBtn.textContent = 'Impossible de copier automatiquement';
        }
      });
    }
  }

  /* ==================== 7. ANNÉE DYNAMIQUE DU PIED DE PAGE ==================== */
  function initFooterYear() {
    const yearEl = document.getElementById('current-year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* ==================== INITIALISATION ==================== */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavigation();
    initBackToTop();
    initScrollReveal();
    initPortfolio();
    initContactForm();
    initFooterYear();
  });
})();
