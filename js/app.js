/* ==========================================================================
   NovaDM — Detección de OS, Pestañas, Presentación Autoplay, Scroll-Reveal y Lightbox
   ========================================================================== */

(function () {
  "use strict";

  const PLATFORMS = ["windows", "android", "ios"];

  const PLATFORM_CONFIG = {
    windows: {
      badge: "Detectamos que estás en Windows",
      ctaLabel: "Descargar NovaDM para Windows",
      ctaHref: "https://github.com/dannyreboleon15-wq/Novadm/releases/tag/v1.3.5",
      ctaIcon: "assets/icons/icon-windows.svg",
      external: true,
      meta: "Windows 10 / 11 · Versión v1.3.5 · Extensión Chrome & Edge + Video tutorial",
    },
    android: {
      badge: "Detectamos que estás en Android",
      ctaLabel: "Descargar NovaDM para Android (APK)",
      ctaHref: "https://github.com/dannyreboleon15-wq/NovaDM-Android-Releases/releases/tag/v2.3.0",
      ctaIcon: "assets/icons/icon-android.svg",
      external: true,
      meta: "Android · Versión v2.3.0 · Actualizaciones automáticas dentro de la app",
    },
    ios: {
      badge: "Detectamos que estás en iPhone (iOS)",
      ctaLabel: "Configurar NovaDM en iPhone (iOS)",
      ctaHref: "#guia-activa",
      ctaIcon: "assets/icons/icon-ios.svg",
      external: false,
      meta: "iPhone (iOS) · Compatible con Instagram, Facebook, TikTok y YouTube",
    },
    other: {
      badge: "Elige tu dispositivo para descargar",
    },
  };

  let revealObserver = null;
  let showcaseController = null;

  function detectOS() {
    const ua = navigator.userAgent || "";
    const platform =
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      "";
    const maxTouchPoints = navigator.maxTouchPoints || 0;

    if (/android/i.test(ua)) {
      return { tab: "android", detected: "android" };
    }

    const isIOS =
      /iPad|iPhone|iPod/i.test(ua) ||
      (/Mac/i.test(platform) && maxTouchPoints > 1);

    if (isIOS) {
      return { tab: "ios", detected: "ios" };
    }

    if (/Win/i.test(platform) || /Windows/i.test(ua)) {
      return { tab: "windows", detected: "windows" };
    }

    return { tab: "windows", detected: "other" };
  }

  function getUrlRequestedPlatform() {
    const params = new URLSearchParams(window.location.search);
    const q = (params.get("os") || "").toLowerCase();
    if (PLATFORMS.includes(q)) return q;

    const hash = window.location.hash.replace("#", "").toLowerCase();
    if (PLATFORMS.includes(hash)) return hash;

    return null;
  }

  function initScrollReveal() {
    const elements = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -32px 0px",
      }
    );

    elements.forEach((el) => {
      if (!el.closest("[hidden]")) {
        revealObserver.observe(el);
      }
    });
  }

  function observePanelReveals(panel) {
    if (!panel) return;
    const reveals = panel.querySelectorAll(".reveal");
    reveals.forEach((el) => {
      el.classList.remove("is-visible");
      if (revealObserver) {
        revealObserver.observe(el);
      } else {
        el.classList.add("is-visible");
      }
    });
  }

  function syncHeroCta(platformKey) {
    const cfg = PLATFORM_CONFIG[platformKey] || PLATFORM_CONFIG.windows;
    const heroBtn = document.getElementById("hero-primary-cta");
    const heroIcon = document.getElementById("hero-cta-icon");
    const heroLabel = document.getElementById("hero-cta-label");
    const heroMeta = document.getElementById("hero-meta-text");
    const navCta = document.getElementById("nav-download-cta");

    if (heroBtn) {
      heroBtn.href = cfg.ctaHref;
      if (cfg.external) {
        heroBtn.setAttribute("target", "_blank");
        heroBtn.setAttribute("rel", "noopener noreferrer");
      } else {
        heroBtn.removeAttribute("target");
        heroBtn.removeAttribute("rel");
      }
    }

    if (heroIcon) heroIcon.src = cfg.ctaIcon;
    if (heroLabel) heroLabel.textContent = cfg.ctaLabel;
    if (heroMeta) heroMeta.textContent = cfg.meta;

    if (navCta) {
      navCta.href = cfg.external ? cfg.ctaHref : "#guia-activa";
      if (cfg.external) {
        navCta.setAttribute("target", "_blank");
        navCta.setAttribute("rel", "noopener noreferrer");
      } else {
        navCta.removeAttribute("target");
        navCta.removeAttribute("rel");
      }
    }
  }

  function pauseAllVideos() {
    document.querySelectorAll("video").forEach((video) => {
      if (!video.paused) {
        video.pause();
      }
    });
  }

  /**
   * Presentación automática en video para la vista previa de PC:
   * - Se reproduce automáticamente (en silencio y en bucle) al estar visible en pantalla.
   * - Pausa automáticamente al salir de pantalla o cambiar de pestaña.
   * - Cambiar de módulo en el dock cambia y reproduce de inmediato.
   */
  function initVideoShowcase() {
    const frame = document.querySelector("[data-showcase]");
    if (!frame) return null;

    const video = frame.querySelector("[data-showcase-video]");
    const titleEl = frame.querySelector("[data-showcase-title]");
    const togglePlayBtn = frame.querySelector("[data-toggle-play]");
    const playStateLabel = frame.querySelector("[data-play-state-label]");
    const fullscreenBtn = frame.querySelector("[data-toggle-fullscreen]");
    const dockButtons = Array.from(frame.querySelectorAll("[data-dock-btn]"));

    if (!video) return null;

    let userPaused = false;

    function updatePlayLabel() {
      if (!playStateLabel) return;
      playStateLabel.textContent = video.paused ? "Reproducir" : "Pausar";
    }

    function safeAutoPlay() {
      if (userPaused) return;
      if (frame.closest("[hidden]")) return;
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          updatePlayLabel();
        });
      }
    }

    video.addEventListener("play", updatePlayLabel);
    video.addEventListener("pause", updatePlayLabel);

    if (togglePlayBtn) {
      togglePlayBtn.addEventListener("click", () => {
        if (video.paused) {
          userPaused = false;
          safeAutoPlay();
        } else {
          userPaused = true;
          video.pause();
        }
      });
    }

    if (fullscreenBtn) {
      fullscreenBtn.addEventListener("click", () => {
        if (video.requestFullscreen) {
          video.requestFullscreen();
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      });
    }

    dockButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        dockButtons.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");

        const newTitle = btn.dataset.title || "";
        const newPoster = btn.dataset.poster || "";
        const newVideoSrc = btn.dataset.video || "";

        if (titleEl) titleEl.textContent = newTitle;
        video.poster = newPoster;

        const sourceEl = video.querySelector("source");
        if (sourceEl && newVideoSrc) {
          sourceEl.src = newVideoSrc;
          video.load();
        }

        userPaused = false;
        safeAutoPlay();
      });
    });

    // Reproducción automática al bajar y ver la vista previa en pantalla
    if ("IntersectionObserver" in window) {
      const videoObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              safeAutoPlay();
            } else if (!video.paused) {
              video.pause();
            }
          });
        },
        { threshold: 0.25 }
      );
      videoObserver.observe(frame);
    }

    return { safeAutoPlay };
  }

  function initTabs() {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
    const badgeText = document.getElementById("os-badge-text");

    function activateTab(platformKey, options) {
      const opts = options || {};
      const valid = PLATFORMS.includes(platformKey) ? platformKey : "windows";

      pauseAllVideos();
      document.body.setAttribute("data-platform", valid);
      syncHeroCta(valid);

      tabs.forEach((tab) => {
        const active = tab.dataset.target === valid;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
      });

      let activePanel = null;
      panels.forEach((panel) => {
        const isTarget = panel.id === "panel-" + valid;
        panel.hidden = !isTarget;
        if (isTarget) activePanel = panel;
      });

      observePanelReveals(activePanel);

      if (valid === "windows" && showcaseController) {
        showcaseController.safeAutoPlay();
      }

      if (opts.updateHash && window.history && window.history.replaceState) {
        window.history.replaceState(null, "", "#" + valid);
      }
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        activateTab(tab.dataset.target, { updateHash: true });
      });

      tab.addEventListener("keydown", (event) => {
        let next = null;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        if (next !== null) {
          event.preventDefault();
          activateTab(tabs[next].dataset.target, { updateHash: true });
          tabs[next].focus();
        }
      });
    });

    window.addEventListener("hashchange", () => {
      const requested = getUrlRequestedPlatform();
      if (requested) activateTab(requested, { updateHash: false });
    });

    const osInfo = detectOS();
    const urlPlatform = getUrlRequestedPlatform();

    if (badgeText) {
      badgeText.textContent =
        (PLATFORM_CONFIG[osInfo.detected] && PLATFORM_CONFIG[osInfo.detected].badge) ||
        PLATFORM_CONFIG.other.badge;
    }

    activateTab(urlPlatform || osInfo.tab, { updateHash: false });
  }

  function initAccordions() {
    document.querySelectorAll("[data-accordion]").forEach((acc) => {
      const trigger = acc.querySelector(".accordion-trigger");
      const body = acc.querySelector(".accordion-body");
      if (!trigger || !body) return;

      trigger.addEventListener("click", () => {
        const expanded = trigger.getAttribute("aria-expanded") === "true";
        trigger.setAttribute("aria-expanded", String(!expanded));
        body.hidden = expanded;
      });
    });
  }

  function initCopyButtons() {
    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const value = btn.getAttribute("data-copy");
        if (!value) return;

        let ok = false;
        if (navigator.clipboard && window.isSecureContext) {
          try {
            await navigator.clipboard.writeText(value);
            ok = true;
          } catch (_) {
            ok = false;
          }
        }

        if (!ok) {
          const area = document.createElement("textarea");
          area.value = value;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          try {
            ok = document.execCommand("copy");
          } catch (_) {
            ok = false;
          }
          document.body.removeChild(area);
        }

        if (ok) {
          const label = btn.querySelector(".copy-label");
          const prev = label ? label.textContent : btn.textContent;
          btn.classList.add("is-copied");
          if (label) label.textContent = "¡Copiado!";
          else btn.textContent = "¡Copiado!";

          window.setTimeout(() => {
            btn.classList.remove("is-copied");
            if (label) label.textContent = prev;
            else btn.textContent = prev;
          }, 1800);
        }
      });
    });
  }

  function initCardSpotlight() {
    if (!window.matchMedia("(pointer: fine)").matches) return;

    document.querySelectorAll(".spotlight-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", event.clientX - rect.left + "px");
        card.style.setProperty("--my", event.clientY - rect.top + "px");
      });
    });
  }

  function initLightbox() {
    const modal = document.getElementById("lightbox");
    const modalImg = document.getElementById("lightbox-img");
    const modalCap = document.getElementById("lightbox-caption");
    if (!modal || !modalImg || !modalCap) return;

    function openLightbox(src, caption) {
      modalImg.src = src;
      modalImg.alt = caption || "Vista ampliada";
      modalCap.textContent = caption || "";
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
      modal.hidden = true;
      modalImg.src = "";
      document.body.style.overflow = "";
    }

    document.querySelectorAll("[data-lightbox-src]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        openLightbox(
          trigger.getAttribute("data-lightbox-src"),
          trigger.getAttribute("data-lightbox-caption")
        );
      });
    });

    modal.querySelectorAll("[data-lightbox-close]").forEach((closer) => {
      closer.addEventListener("click", closeLightbox);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) {
        closeLightbox();
      }
    });
  }

  /**
   * Reproductor del video tutorial de instalación (bajo demanda con audio)
   */
  function initTutorialPlayer() {
    const video = document.getElementById("pc-tutorial-video");
    const overlay = document.querySelector("[data-tutorial-overlay]");
    const actionBtn = document.querySelector("[data-tutorial-play-btn]");
    if (!video) return;

    function startTutorial() {
      // Pausa cualquier vista previa en segundo plano para ahorrar recursos
      document.querySelectorAll("[data-showcase-video]").forEach((v) => {
        if (!v.paused) v.pause();
      });

      if (overlay) overlay.classList.add("is-hidden");
      video.muted = false;
      video.play().catch(() => {
        if (overlay) overlay.classList.remove("is-hidden");
      });
    }

    if (overlay) {
      overlay.addEventListener("click", startTutorial);
    }

    if (actionBtn) {
      actionBtn.addEventListener("click", () => {
        video.scrollIntoView({ behavior: "smooth", block: "center" });
        startTutorial();
      });
    }

    video.addEventListener("play", () => {
      if (overlay) overlay.classList.add("is-hidden");
    });

    video.addEventListener("ended", () => {
      if (overlay) overlay.classList.remove("is-hidden");
    });
  }

  /**
   * Animación de carga inicial rápida y fluida con respaldo de seguridad
   */
  function initPreloader() {
    const preloader = document.getElementById("preloader");
    if (!preloader) {
      document.body.classList.remove("is-loading");
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dismissed = false;

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      preloader.classList.add("is-done");
      document.body.classList.remove("is-loading");
      window.setTimeout(() => {
        if (preloader.parentNode) {
          preloader.remove();
        }
      }, 540);
    }

    if (reducedMotion) {
      dismiss();
      return;
    }

    // Mínimo breve para lucir la barra de carga sin hacer esperar al usuario
    const minDelay = window.setTimeout(dismiss, 720);

    // Respaldo absoluto para que nunca pueda quedar bloqueada
    window.setTimeout(() => {
      window.clearTimeout(minDelay);
      dismiss();
    }, 1800);
  }

  /**
   * Movimiento parallax suave en los signos de descarga del fondo al hacer scroll
   * (se suma a la animación continua CSS de flote y balanceo)
   */
  function initBackgroundParallax() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const wrappers = Array.from(document.querySelectorAll(".bg-dl-wrap"));
    if (!wrappers.length) return;

    let targetY = window.scrollY || 0;
    let currentY = targetY;
    let rafId = null;

    function render() {
      currentY += (targetY - currentY) * 0.09;

      wrappers.forEach((wrap) => {
        const speed = parseFloat(wrap.dataset.speed || "0.2");
        const rotSpeed = parseFloat(wrap.dataset.rotSpeed || "0.015");
        const offsetY = Math.max(-260, Math.min(260, -currentY * speed));
        const offsetRot = Math.max(-28, Math.min(28, currentY * rotSpeed));
        wrap.style.transform =
          "translate3d(0, " + offsetY.toFixed(1) + "px, 0) rotate(" + offsetRot.toFixed(2) + "deg)";
      });

      if (Math.abs(targetY - currentY) > 0.25) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    }

    function onScroll() {
      targetY = window.scrollY || 0;
      if (!rafId) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    render();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPreloader();
    initBackgroundParallax();
    initScrollReveal();
    showcaseController = initVideoShowcase();
    initTutorialPlayer();
    initTabs();
    initAccordions();
    initCopyButtons();
    initCardSpotlight();
    initLightbox();
  });
})();
