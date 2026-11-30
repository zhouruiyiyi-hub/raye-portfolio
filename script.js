/* Pages inside ja/ (and later zh/) set <html data-root="../"> so script-built image paths still resolve. 2026-11-30 */
const SITE_ROOT = document.documentElement.dataset.root || "";
/* Japanese pages: works that have a Japanese name (only Rite of Rain → 祈雨). 2026-11-30 */
const IS_JA = document.documentElement.lang === "ja";
const workName = (name) => (IS_JA && name === "Rite of Rain" ? "祈雨" : name);
const body = document.body;
const homeView = document.querySelector("[data-home-view]");
const homeSurface = document.querySelector(".home-surface");
const mixCanvas = document.querySelector(".mix-canvas");
const projectWorld = document.querySelector(".project-world");
const casePage = document.querySelector("[data-case-page]");
const workSwitcher = document.querySelector("[data-work-switcher]");
const artworkMenu = document.querySelector(".artwork-menu");
const menuToggle = document.querySelector("[data-menu-toggle]");
const openButtons = document.querySelectorAll("[data-open-projects]");
const closeButton = document.querySelector("[data-close-projects]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const touchVisualMode = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
// Colour-flow look: phones, plus narrow windows (so Safari's responsive mode shows the phone version).
const flowMobile = touchVisualMode || window.matchMedia("(max-width: 780px)").matches;
const mobileWorkMode = window.matchMedia("(max-width: 1024px), (hover: none) and (pointer: coarse)").matches;
const internalTransitionStorageKey = "portfolio-internal-transition";
const supportsCrossDocumentViewTransitions =
  reduceMotion === false &&
  touchVisualMode === false &&
  "onpageswap" in window &&
  "onpagereveal" in window &&
  window.CSS?.supports("view-transition-name", "internal-atmosphere");

let hasInternalArrival = false;
let internalArrivalMode = "";

try {
  internalArrivalMode = window.sessionStorage.getItem(internalTransitionStorageKey) || "";
  hasInternalArrival = ["view", "fallback", "1"].includes(internalArrivalMode);
  if (hasInternalArrival) {
    window.sessionStorage.removeItem(internalTransitionStorageKey);
    body.classList.add("is-internal-arrival");
    if (internalArrivalMode === "view") {
      document.documentElement.classList.add("is-internal-navigation");
    }
  }
} catch (error) {
  hasInternalArrival = false;
  internalArrivalMode = "";
}

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    document.documentElement.classList.add("home-opening-ready");
  });
});

let targetX = 0;
let targetY = 0;
let currentX = 0;
let currentY = 0;
let movingTimer = 0;
let lastTrailTime = 0;
let mixTrails = [];
// Idle flow (2026-11): when the mouse is still, the home colours keep drifting.
let lastPointerActivity = -Infinity;
const IDLE_FLOW_DELAY = 1200;
const isIdleFlow = (time) => flowMobile || time - lastPointerActivity > IDLE_FLOW_DELAY;
let lastPointerX = window.innerWidth * 0.5;
let lastPointerY = window.innerHeight * 0.5;

const updateLookTarget = (event) => {
  if (reduceMotion) return;
  if (touchVisualMode && event.pointerType && event.pointerType !== "mouse") return;

  const x = event.clientX / window.innerWidth - 0.5;
  const y = event.clientY / window.innerHeight - 0.5;
  targetX = x;
  targetY = y;
  lastPointerActivity = performance.now();

  body.classList.add("is-moving");
  window.clearTimeout(movingTimer);
  movingTimer = window.setTimeout(() => {
    body.classList.remove("is-moving");
  }, 420);

  if (mixCanvas && performance.now() - lastTrailTime > 42) {
    const moveX = event.clientX - lastPointerX;
    const moveY = event.clientY - lastPointerY;
    const velocity = Math.min(Math.hypot(moveX, moveY), 260);

    lastTrailTime = performance.now();
    mixTrails.push({
      x: event.clientX,
      y: event.clientY,
      previousX: lastPointerX,
      previousY: lastPointerY,
      age: 0,
      life: 2600 + Math.random() * 1000,
      radius: Math.min(window.innerWidth, window.innerHeight) * (0.32 + Math.random() * 0.16),
      length: Math.max(90, velocity * 1.35),
      angle: Math.atan2(moveY || 1, moveX || 1),
      driftX: (Math.random() - 0.5) * 0.6,
      driftY: (Math.random() - 0.5) * 0.44,
      colorIndex: Math.floor(Math.random() * 3),
    });

    lastPointerX = event.clientX;
    lastPointerY = event.clientY;

    if (mixTrails.length > 42) {
      mixTrails = mixTrails.slice(-42);
    }
  }
};

const createMixField = () => {
  if (!mixCanvas || reduceMotion) return;

  const context = mixCanvas.getContext("2d", { alpha: true });
  let width = 0;
  let height = 0;
  let ratio = 1;
  let lastTime = performance.now();
  let lastAutoTrailTime = performance.now();
  const autoSeed = Math.random() * Math.PI * 2;
  let lastVisibilityCheck = 0;
  let canvasHidden = false;

  const colors = [
    [91, 197, 230],
    [236, 170, 215],
    [248, 205, 165],
  ];

  const resize = () => {
    // Soft gradient blobs look the same at low resolution; drawing at full
    // device resolution was the main cause of stutter (2026-11 perf fix).
    ratio = Math.min(window.devicePixelRatio || 1, 2) * 0.5;
    width = window.innerWidth;
    height = window.innerHeight;
    mixCanvas.width = Math.floor(width * ratio);
    mixCanvas.height = Math.floor(height * ratio);
    mixCanvas.style.width = `${width}px`;
    mixCanvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const drawGradientBlob = (x, y, radius, color, alpha) => {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`);
    gradient.addColorStop(0.34, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha * 0.42})`);
    gradient.addColorStop(0.72, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha * 0.12})`);
    gradient.addColorStop(1, `rgba(${color[0]}, ${color[1]}, ${color[2]}, 0)`);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  };

  const drawGradientWake = (trail, color, alpha, scale = 1) => {
    context.save();
    context.translate(trail.x, trail.y);
    context.rotate(trail.angle);
    context.scale(1 + (trail.length / 280) * scale, 0.66);

    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, trail.radius);
    gradient.addColorStop(0, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`);
    gradient.addColorStop(0.32, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha * 0.46})`);
    gradient.addColorStop(0.72, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha * 0.1})`);
    gradient.addColorStop(1, `rgba(${color[0]}, ${color[1]}, ${color[2]}, 0)`);

    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, trail.radius, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };

  const draw = (time) => {
    if (time - lastVisibilityCheck > 120) {
      lastVisibilityCheck = time;
      canvasHidden = document.hidden || getComputedStyle(mixCanvas).opacity === "0";
    }
    if (canvasHidden) {
      lastTime = time;
      requestAnimationFrame(draw);
      return;
    }
    const delta = Math.min(time - lastTime, 48);
    lastTime = time;
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "source-over";

    const ambient = [
      { x: 0.24, y: 0.3, r: 0.34, color: colors[0], phase: 0 },
      { x: 0.43, y: 0.72, r: 0.3, color: colors[1], phase: 1.7 },
      { x: 0.64, y: 0.48, r: 0.32, color: colors[2], phase: 3.2 },
    ];

    ambient.forEach((blob) => {
      const mobileBoost = flowMobile ? 1.58 : 1;
      const x = width * blob.x + Math.sin(time * 0.00086 + blob.phase) * width * (flowMobile ? 0.18 : 0.075);
      const y = height * blob.y + Math.cos(time * 0.00074 + blob.phase) * height * (flowMobile ? 0.16 : 0.075);
      const radius = Math.min(width, height) * (blob.r + Math.sin(time * 0.00072 + blob.phase) * (flowMobile ? 0.075 : 0.035));
      drawGradientBlob(x, y, radius, blob.color, 0.26 * mobileBoost);
    });

    if (isIdleFlow(time) && time - lastAutoTrailTime > (flowMobile ? 400 : 650)) {
      const phase = time * 0.00078 + autoSeed;
      const x = width * (0.5 + Math.sin(phase) * 0.46 + Math.sin(phase * 0.43) * 0.13);
      const y = height * (0.52 + Math.cos(phase * 0.82) * 0.39 + Math.sin(phase * 0.31) * 0.11);
      const previousX = width * (0.5 + Math.sin(phase - 0.72) * 0.46);
      const previousY = height * (0.52 + Math.cos((phase - 0.72) * 0.82) * 0.39);

      mixTrails.push({
        x,
        y,
        previousX,
        previousY,
        age: 0,
        life: 4300 + Math.random() * 1400,
        radius: Math.min(width, height) * (0.62 + Math.random() * 0.18),
        length: Math.max(220, Math.hypot(x - previousX, y - previousY) * 1.16),
        angle: Math.atan2(y - previousY || 1, x - previousX || 1),
        driftX: (Math.random() - 0.5) * 0.42,
        driftY: (Math.random() - 0.5) * 0.34,
        colorIndex: Math.floor(Math.random() * 3),
        auto: true,
      });

      lastAutoTrailTime = time;
      if (mixTrails.length > 58) {
        mixTrails = mixTrails.slice(-58);
      }
    }

    context.globalCompositeOperation = "lighter";
    mixTrails = mixTrails.filter((trail) => {
      trail.age += delta;
      trail.x += trail.driftX * delta;
      trail.y += trail.driftY * delta;
      const progress = trail.age / trail.life;
      if (progress >= 1) return false;

      const easeOut = 1 - Math.pow(progress, 2);
      trail.radius *= 1 + progress * 0.0009;
      const radius = trail.radius * (1 + progress * 0.32);
      // Auto trails fade in instead of popping in at full strength (removes white flashes).
      const fadeIn = trail.auto ? Math.min(1, trail.age / 900) : 1;
      const softIn = fadeIn * fadeIn * (3 - 2 * fadeIn);
      const alpha = (flowMobile ? 0.62 : trail.auto ? 0.3 : 0.3) * easeOut * softIn;
      drawGradientWake(trail, colors[trail.colorIndex], alpha, flowMobile ? 1.42 : 1);
      drawGradientBlob(
        trail.x + Math.cos(trail.angle + Math.PI * 0.55) * radius * 0.18,
        trail.y + Math.sin(trail.angle + Math.PI * 0.55) * radius * 0.18,
        radius * 0.62,
        colors[(trail.colorIndex + 1) % colors.length],
        alpha * (flowMobile ? 1 : 0.68)
      );
      return true;
    });

    requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener("resize", resize, { passive: true });
  requestAnimationFrame(draw);
};

const animateLook = () => {
  if (flowMobile && homeSurface && !reduceMotion) {
    const time = performance.now();
    targetX = Math.sin(time * 0.00068) * 0.42 + Math.sin(time * 0.00031 + 1.4) * 0.2;
    targetY = Math.cos(time * 0.00058 + 0.7) * 0.34 + Math.sin(time * 0.00036) * 0.15;
  }

  const speed = flowMobile ? 0.072 : (body.classList.contains("is-moving") ? 0.095 : 0.035);
  currentX += (targetX - currentX) * speed;
  currentY += (targetY - currentY) * speed;

  const surfaceX = `${(-currentX * 38).toFixed(2)}px`;
  const surfaceY = `${(-currentY * 22).toFixed(2)}px`;
  const projectX = `${(-currentX * 32).toFixed(2)}px`;
  const projectY = `${(-currentY * 18).toFixed(2)}px`;

  if (homeSurface) {
    homeSurface.style.setProperty("--look-x", surfaceX);
    homeSurface.style.setProperty("--look-y", surfaceY);
    homeSurface.style.setProperty("--mix-x", `${((targetX + 0.5) * 100).toFixed(1)}%`);
    homeSurface.style.setProperty("--mix-y", `${((targetY + 0.5) * 100).toFixed(1)}%`);
    homeSurface.style.setProperty("--project-bloom-x", `${((currentX + 0.5) * 100).toFixed(1)}%`);
    homeSurface.style.setProperty("--project-bloom-y", `${((currentY + 0.5) * 100).toFixed(1)}%`);
  }

  if (projectWorld) {
    projectWorld.style.setProperty("--project-x", projectX);
    projectWorld.style.setProperty("--project-y", projectY);
  }

  if (casePage || workSwitcher) {
    body.style.setProperty("--case-x", `${(currentX * 26).toFixed(2)}px`);
    body.style.setProperty("--case-y", `${(currentY * 16).toFixed(2)}px`);
  }

  requestAnimationFrame(animateLook);
};

const mixLayer = document.querySelector(".mix-transition");
const projectForeground = () => [...document.querySelectorAll("#projects .projects-emerge")];

let homeProjectsTransitioning = false;
let homeProjectsColorTimers = [];

if (body.classList.contains("is-projects") && mixLayer) {
  mixLayer.classList.add("is-active", "is-settled", "is-projects-background");
  projectForeground().forEach((element) => element.classList.add("is-surfacing"));
}

const clearHomeProjectsColorTransition = () => {
  homeProjectsColorTimers.forEach((timer) => window.clearTimeout(timer));
  homeProjectsColorTimers = [];
  homeProjectsTransitioning = false;
  document.documentElement.classList.remove("home-content-leaving", "home-projects-transitioning");

  mixLayer?.classList.remove("is-active", "is-flowing", "is-settled", "is-projects-background");
  projectForeground().forEach((element) => element.classList.remove("is-surfacing"));
};

const historyForeground = () =>
  document.querySelectorAll(
    ".site-shell, .works-shell, .case-shell, .kinetic-case-shell, .snow-shell, .case-page .topline, .works-page .topline"
  );

const clearHistoryForegroundOverrides = () => {
  historyForeground().forEach((element) => {
    element.style.removeProperty("opacity");
    element.style.removeProperty("filter");
    element.style.removeProperty("transform");
    void element.offsetWidth;
  });
};

let historyVisualTransition = null;
let lastHistoryVisualTransitionAt = -Infinity;

const playHistoryRestoreTransition = () => {
  if (reduceMotion || typeof body.animate !== "function") return;

  const now = window.performance.now();
  if (now - lastHistoryVisualTransitionAt < 400) return;
  lastHistoryVisualTransitionAt = now;

  historyVisualTransition?.cancel();
  historyVisualTransition = body.animate(
    [
      { opacity: 0.9, filter: "blur(1.5px)" },
      { opacity: 1, filter: "blur(0px)" },
    ],
    {
      duration: 150,
      easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
    }
  );
};

const restoreStableHistoryState = () => {
  body.classList.remove(
    "is-page-exiting",
    "is-entering",
    "is-projects-entry",
    "is-work-changing",
    "is-work-settling",
    "is-internal-transition-out",
    "is-internal-arrival",
    "is-internal-settling"
  );
  document.documentElement.classList.remove(
    "home-content-leaving",
    "home-projects-transitioning",
    "is-internal-navigation"
  );

  historyForeground().forEach((element) => {
    element.getAnimations().forEach((animation) => animation.cancel());
    element.style.setProperty("opacity", "1", "important");
    element.style.setProperty("filter", "none", "important");
    // The top bar's transform is driven by the headroom behaviour; don't lock it.
    if (element.matches(".topline")) element.style.removeProperty("transform");
    else element.style.setProperty("transform", "none", "important");
  });

  document.querySelectorAll(".work-fly-image, .work-transition-canvas").forEach((element) => element.remove());
  document.querySelector("[data-work-switcher]")?.style.removeProperty("--work-copy-shift");
  document.querySelector("[data-work-link]")?.classList.remove("is-revealing");
  playHistoryRestoreTransition();

  if (!homeView) return;

  clearHomeProjectsColorTransition();

  if (window.location.hash === "#projects") {
    body.classList.remove("is-about", "is-contact");
    body.classList.add("is-projects");
    mixLayer?.classList.add("is-active", "is-settled", "is-projects-background");
    projectForeground().forEach((element) => element.classList.add("is-surfacing"));
  } else if (window.location.hash === "#about") {
    showAbout();
  } else if (window.location.hash === "#contact") {
    showContact();
  } else {
    showHome();
  }
};

window.addEventListener("pageshow", (event) => {
  const hasRestoredTransitionState =
    body.classList.contains("is-page-exiting") ||
    body.classList.contains("is-internal-transition-out") ||
    body.classList.contains("is-internal-settling") ||
    body.classList.contains("is-work-changing") ||
    body.classList.contains("is-work-settling") ||
    document.documentElement.classList.contains("is-internal-navigation") ||
    document.documentElement.classList.contains("home-projects-transitioning") ||
    document.documentElement.classList.contains("home-content-leaving");

  const navigationEntry = window.performance.getEntriesByType("navigation")[0];
  const isHistoryNavigation = navigationEntry?.type === "back_forward";

  if (!event.persisted && !isHistoryNavigation && !hasRestoredTransitionState) return;
  restoreStableHistoryState();
});

window.addEventListener("popstate", () => {
  window.requestAnimationFrame(restoreStableHistoryState);
});

window.addEventListener("pagereveal", (event) => {
  if (!document.documentElement.classList.contains("is-internal-navigation")) return;

  const finish = () => {
    document.documentElement.classList.remove("is-internal-navigation");
    body.classList.remove("is-internal-arrival", "is-internal-settling");
  };

  if (event.viewTransition) {
    event.viewTransition.finished.finally(finish);
  } else {
    window.setTimeout(finish, 850);
  }
});

const openProjects = (event) => {
  if (event) event.preventDefault();
  if (body.classList.contains("is-projects") || homeProjectsTransitioning) return;

  const startsFromHome =
    !body.classList.contains("is-about") &&
    !body.classList.contains("is-contact");

  body.classList.remove("is-about", "is-contact");

  if (reduceMotion || !startsFromHome || !mixLayer) {
    clearHomeProjectsColorTransition();
    body.classList.add("is-projects");
    window.history.pushState(null, "", "#projects");
    return;
  }

  homeProjectsTransitioning = true;
  document.documentElement.classList.add("home-projects-transitioning");
  projectForeground().forEach((element) => element.classList.remove("is-surfacing"));
  mixLayer.classList.remove("is-settled", "is-projects-background");
  mixLayer.classList.add("is-active");

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      mixLayer.classList.add("is-flowing");
    });
  });

  homeProjectsColorTimers.push(
    window.setTimeout(() => {
      document.documentElement.classList.add("home-content-leaving");
    }, 360)
  );

  homeProjectsColorTimers.push(
    window.setTimeout(() => {
      body.classList.add("is-projects");
      window.history.pushState(null, "", "#projects");
    }, 820)
  );

  homeProjectsColorTimers.push(
    window.setTimeout(() => {
      projectForeground().forEach((element, index) => {
        homeProjectsColorTimers.push(
          window.setTimeout(() => {
            element.classList.add("is-surfacing");
          }, index * 55)
        );
      });
    }, 930)
  );

  homeProjectsColorTimers.push(
    window.setTimeout(() => {
      mixLayer.classList.add("is-settled");
      mixLayer.classList.remove("is-flowing");
    }, 1540)
  );

  homeProjectsColorTimers.push(
    window.setTimeout(() => {
      mixLayer.classList.add("is-projects-background");
      document.documentElement.classList.remove("home-content-leaving", "home-projects-transitioning");
      homeProjectsTransitioning = false;
      homeProjectsColorTimers = [];
    }, 1680)
  );
};

const closeProjects = () => {
  markQuickReturn();
  clearHomeProjectsColorTransition();
  body.classList.remove("is-projects");
  body.classList.remove("is-about", "is-contact");
  window.history.pushState(null, "", "#home");
};

const showAbout = () => {
  body.classList.remove("is-projects", "is-projects-entry", "is-contact");
  body.classList.add("is-about");
};

const showContact = () => {
  body.classList.remove("is-projects", "is-projects-entry", "is-about");
  body.classList.add("is-contact");
};

let quickReturnTimer = 0;
const markQuickReturn = () => {
  // Returning home should feel immediate (2026-11): shorten the exit transitions.
  if (!body.classList.contains("is-projects") && !body.classList.contains("is-about") && !body.classList.contains("is-contact")) return;
  document.documentElement.classList.add("is-quick-return");
  window.clearTimeout(quickReturnTimer);
  quickReturnTimer = window.setTimeout(() => document.documentElement.classList.remove("is-quick-return"), 650);
};

const showHome = () => {
  markQuickReturn();
  // Also retire the Projects colour background; after a refresh on #projects it was
  // left running behind the home page, doubling the heavy blurred layers (slow in Safari).
  if (body.classList.contains("is-projects")) clearHomeProjectsColorTransition();
  body.classList.remove("is-projects", "is-projects-entry", "is-about", "is-contact");
};

const setupCaseReveals = () => {
  const revealItems = document.querySelectorAll("[data-reveal]");
  if (!revealItems.length) return;

  const showHashTarget = () => {
    if (!window.location.hash) return;
    const target = document.querySelector(window.location.hash);
    if (target && target.matches("[data-reveal]")) {
      target.classList.add("is-visible");
    }
  };

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      rootMargin: "0px 0px -16% 0px",
      threshold: 0.18,
    }
  );

  revealItems.forEach((item) => observer.observe(item));
  showHashTarget();
  window.addEventListener("hashchange", showHashTarget);
};

const setupCaseNavigation = () => {
  const sectionLinks = document.querySelectorAll(".case-section-nav a");
  if (!sectionLinks.length) return;

  const sections = Array.from(sectionLinks)
    .map((link) => {
      const section = document.querySelector(link.getAttribute("href"));
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  const setActive = (activeSection) => {
    sections.forEach(({ link, section }) => {
      link.classList.toggle("is-active", section === activeSection);
    });
  };

  const updateActiveFromScroll = () => {
    const marker = window.innerHeight * 0.38;
    const active = sections
      .slice()
      .reverse()
      .find(({ section }) => section.getBoundingClientRect().top <= marker);

    if (active) {
      setActive(active.section);
    }
  };

  sectionLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      window.history.replaceState(null, "", link.getAttribute("href"));
      setActive(target);
    });
  });

  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visibleEntry) {
          setActive(visibleEntry.target);
        }
      },
      {
        rootMargin: "-32% 0px -52% 0px",
        threshold: [0.12, 0.28, 0.44],
      }
    );

    sections.forEach(({ section }) => navObserver.observe(section));
  }

  window.addEventListener("scroll", updateActiveFromScroll, { passive: true });

  if (window.location.hash) {
    const initialTarget = document.querySelector(window.location.hash);
    if (initialTarget) {
      window.setTimeout(() => {
        initialTarget.scrollIntoView({ behavior: "auto", block: "start" });
        setActive(initialTarget);
        updateActiveFromScroll();
      }, 180);
    }
  }

  window.addEventListener("hashchange", () => {
    const target = document.querySelector(window.location.hash);
    if (!target || !sections.some(({ section }) => section === target)) return;
    setActive(target);
    window.setTimeout(updateActiveFromScroll, 180);
  });

  updateActiveFromScroll();
};

const setupPageTransitions = () => {
  let internalPageTransitioning = false;

  if (
    hasInternalArrival &&
    internalArrivalMode === "view" &&
    supportsCrossDocumentViewTransitions
  ) {
    body.classList.remove("is-entering", "is-internal-arrival");
  } else if (hasInternalArrival && reduceMotion === false) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        body.classList.add("is-internal-settling");
        body.classList.remove("is-entering", "is-internal-arrival");
        window.setTimeout(() => {
          body.classList.remove("is-internal-settling");
        }, 500);
      });
    });
  } else if (body.classList.contains("is-entering")) {
    window.setTimeout(() => {
      body.classList.remove("is-entering");
    }, reduceMotion ? 0 : 80);
  }

  if (body.classList.contains("is-projects-entry")) {
    window.setTimeout(() => {
      body.classList.remove("is-projects-entry");
    }, reduceMotion ? 0 : 80);
  }

  document.querySelectorAll('a[href$=".html"], a[href*=".html#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.target && link.target !== "_self") return;
      if (internalPageTransitioning) {
        event.preventDefault();
        return;
      }

      const href = link.getAttribute("href");
      if (!href) return;

      const destination = new URL(href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (destination.href === window.location.href) return;

      if (destination.pathname === window.location.pathname && destination.hash) {
        event.preventDefault();
        window.history.pushState(null, "", destination.hash);
        window.dispatchEvent(new Event("hashchange"));
        return;
      }

      event.preventDefault();
      clearHistoryForegroundOverrides();
      internalPageTransitioning = true;

      // Opening Creative Works from a link = a fresh visit: start at work 01, even if
      // iOS Safari shows its cached copy of the list (2026-11-30). Back keeps position.
      if (/personal-works\.html$/.test(destination.pathname) && !destination.searchParams.has("work")) {
        try { window.sessionStorage.setItem("works-fresh", "1"); } catch (error) {}
      }

      if (reduceMotion === false) {
        const transitionMode = supportsCrossDocumentViewTransitions ? "view" : "fallback";
        try {
          window.sessionStorage.setItem(internalTransitionStorageKey, transitionMode);
        } catch (error) {
          // Navigation still works when session storage is unavailable.
        }
        if (transitionMode === "view") {
          document.documentElement.classList.add("is-internal-navigation");
        }
      }

      body.classList.add("is-page-exiting", "is-internal-transition-out");
      window.setTimeout(() => {
        window.location.href = destination.href;
      }, reduceMotion ? 0 : supportsCrossDocumentViewTransitions ? 120 : 300);
    });
  });
};

const setupWorkSwitcher = () => {
  if (!workSwitcher) return;

  const works = [
    {
      id: "rite-of-rain",
      title: workName("Rite of Rain"),
      meta: "2025 - kinetic installation / rain-making apparatus",
      image: SITE_ROOT + "assets/rite-of-rain/cover.jpg",
      href: "project-display.html",
      alt: "Rite of Rain installation with rain-like glass beads and cast hands inside an acrylic display case.",
    },
    {
      id: "reflection",
      title: "Reflection",
      meta: "2024 - performance installation / frame / transparency",
      image: SITE_ROOT + "assets/reflection/cover1.jpg",
      href: "project-reflection.html",
      alt: "Reflection installation with projected image, viewer silhouette and translucent colored frames in space.",
    },
    {
      id: "due-to",
      title: "DUE TO",
      meta: "2024 - collaborative installation / influence / relation",
      image: SITE_ROOT + "assets/due-to/surface-view.jpg",
      href: "project-due-to.html",
      alt: "Blue translucent forms arranged across the top and underside of the DUE TO installation.",
    },
    {
      id: "paper-cube",
      title: "Paper Cube",
      meta: "2021 - product design / paper / modular play",
      image: SITE_ROOT + "assets/paper-cube/hero.jpg",
      href: "project-paper-cube.html",
      alt: "Paper Cube modules arranged into small standing forms on a white background.",
    },
    {
      id: "me-we",
      title: "ME&WE",
      meta: "2023 - collaborative performance / self and others",
      image: SITE_ROOT + "assets/me-we/cover.jpg",
      href: "project-me-we.html",
      alt: "ME&WE performer wearing mirrored and sensory-organ stickers during the participatory performance.",
    },
    {
      id: "seed",
      title: "SEED",
      meta: "2021 - handcrafted object / material / character making",
      image: SITE_ROOT + "assets/seed/cover.jpg",
      href: "project-seed.html",
      alt: "SEED handcrafted character family arranged together in a small imagined world.",
    },
    {
      id: "soft-armor",
      title: "Soft Armor",
      meta: "2023 - wearable object / soft protection / HOLIC",
      image: SITE_ROOT + "assets/holic/cover.jpg",
      href: "project-holic.html",
      alt: "Soft Armor wearable object covering the face and head in pale pink and blue textures.",
    },
  ];

  renderMobileWorksList(workSwitcher, works);

  const initialWorkId = new URLSearchParams(window.location.search).get("work");
  const initialWorkIndex = works.findIndex((work) => work.id === initialWorkId);
  let activeIndex = initialWorkIndex >= 0 ? initialWorkIndex : 0;
  let isTransitioning = false;
  let transitionTimers = [];
  let wheelDelta = 0;
  let wheelGestureLocked = false;
  let wheelReleaseTimer = 0;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchLastX = 0;
  let touchLastY = 0;
  let touchStartedAt = 0;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerLastX = 0;
  let pointerLastY = 0;
  let pointerStartedAt = 0;
  let pointerSwipeActive = false;
  const title = workSwitcher.querySelector("[data-work-title]");
  const meta = workSwitcher.querySelector("[data-work-meta]");
  const counter = workSwitcher.querySelector("[data-work-counter]");
  const range = workSwitcher.querySelector("[data-work-range]");
  const mainLink = workSwitcher.querySelector("[data-work-link]");
  const mainImage = workSwitcher.querySelector("[data-work-image]");
  const workIndex = workSwitcher.querySelector("[data-work-index]");
  const previewItems = {
    previous: workSwitcher.querySelector('[data-work-preview="previous"]'),
    next: workSwitcher.querySelector('[data-work-preview="next"]'),
  };
  let revealCanvas = null;
  let revealContext = null;
  let revealBuffer = null;
  let revealBufferContext = null;
  let revealWidth = 0;
  let revealHeight = 0;
  let revealRatio = 1;
  let revealFrame = 0;
  let lastRevealTime = 0;
  let revealTrails = [];

  const wrapIndex = (index) => (index + works.length) % works.length;

  const syncWorkUrl = () => {
    const work = works[activeIndex];
    if (!work || !window.history?.replaceState) return;
    const url = new URL(window.location.href);
    url.searchParams.set("work", work.id);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const clearTransitionTimers = () => {
    transitionTimers.forEach((timer) => window.clearTimeout(timer));
    transitionTimers = [];
  };

  const coverImageRect = (image, width, height) => {
    const imageWidth = image.naturalWidth || width;
    const imageHeight = image.naturalHeight || height;
    const imageRatio = imageWidth / imageHeight;
    const frameRatio = width / height;

    if (imageRatio > frameRatio) {
      const sourceHeight = imageHeight;
      const sourceWidth = sourceHeight * frameRatio;
      return {
        sx: (imageWidth - sourceWidth) / 2,
        sy: 0,
        sw: sourceWidth,
        sh: sourceHeight,
      };
    }

    const sourceWidth = imageWidth;
    const sourceHeight = sourceWidth / frameRatio;
    return {
      sx: 0,
      sy: (imageHeight - sourceHeight) / 2,
      sw: sourceWidth,
      sh: sourceHeight,
    };
  };

  const resizeRevealCanvas = () => {
    if (!mainLink || !revealCanvas || !revealBuffer || !revealContext || !revealBufferContext) return;
    const rect = mainLink.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    if (width === revealWidth && height === revealHeight && ratio === revealRatio) return;

    revealWidth = width;
    revealHeight = height;
    revealRatio = ratio;
    revealCanvas.width = Math.floor(width * ratio);
    revealCanvas.height = Math.floor(height * ratio);
    revealBuffer.width = revealCanvas.width;
    revealBuffer.height = revealCanvas.height;
    revealContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    revealBufferContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const clearRevealLayer = () => {
    revealTrails = [];
    if (mainLink) mainLink.classList.remove("is-revealing");
    if (revealContext) revealContext.clearRect(0, 0, revealWidth, revealHeight);
  };

  const drawRevealImage = (context, alpha = 1, x = revealWidth * 0.5, y = revealHeight * 0.5, scale = 1.035) => {
    if (!mainImage.complete || !mainImage.naturalWidth) return;
    const source = coverImageRect(mainImage, revealWidth, revealHeight);
    const drawWidth = revealWidth * scale;
    const drawHeight = revealHeight * scale;
    const offsetX = (revealWidth - drawWidth) / 2 + (revealWidth * 0.5 - x) * 0.026;
    const offsetY = (revealHeight - drawHeight) / 2 + (revealHeight * 0.5 - y) * 0.026;
    context.save();
    context.globalAlpha = alpha;
    context.filter = "blur(8px) contrast(1.04) saturate(1.34)";
    context.drawImage(
      mainImage,
      source.sx,
      source.sy,
      source.sw,
      source.sh,
      offsetX,
      offsetY,
      drawWidth,
      drawHeight
    );

    context.globalCompositeOperation = "source-atop";
    context.globalAlpha = alpha * 0.16;
    context.filter = "blur(18px)";
    context.fillStyle = "rgba(123, 205, 221, 0.5)";
    context.fillRect(x - revealWidth * 0.22, y - revealHeight * 0.28, revealWidth * 0.42, revealHeight * 0.48);
    context.fillStyle = "rgba(222, 139, 185, 0.38)";
    context.fillRect(x + revealWidth * 0.02, y - revealHeight * 0.08, revealWidth * 0.38, revealHeight * 0.42);
    context.restore();
  };

  const drawRevealFrame = (time) => {
    if (!revealContext || !revealBufferContext || !revealCanvas) return;
    resizeRevealCanvas();
    const delta = Math.min(time - lastRevealTime, 48);
    lastRevealTime = time;

    revealContext.clearRect(0, 0, revealWidth, revealHeight);

    revealTrails = revealTrails.filter((trail) => {
      trail.age += delta;
      return trail.age < trail.life;
    });

    if (!revealTrails.length || document.body.classList.contains("is-work-changing")) {
      clearRevealLayer();
      revealFrame = 0;
      return;
    }

    mainLink.classList.add("is-revealing");

    revealTrails.forEach((trail) => {
      const progress = trail.age / trail.life;
      const strength = Math.pow(1 - progress, 1.45);
      const radius = trail.radius * (1 + progress * 0.32);
      const driftX = Math.cos(trail.angle) * progress * 28;
      const driftY = Math.sin(trail.angle) * progress * 18;
      const x = trail.x + driftX;
      const y = trail.y + driftY;

      revealBufferContext.clearRect(0, 0, revealWidth, revealHeight);
      drawRevealImage(revealBufferContext, 0.82 * strength, x, y, 1.035 + progress * 0.018);

      revealBufferContext.save();
      revealBufferContext.globalCompositeOperation = "destination-in";
      let gradient = revealBufferContext.createRadialGradient(x, y, radius * 0.12, x, y, radius);
      gradient.addColorStop(0, `rgba(0, 0, 0, ${0.86 * strength})`);
      gradient.addColorStop(0.46, `rgba(0, 0, 0, ${0.58 * strength})`);
      gradient.addColorStop(0.82, `rgba(0, 0, 0, ${0.12 * strength})`);
      gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
      revealBufferContext.fillStyle = gradient;
      revealBufferContext.fillRect(0, 0, revealWidth, revealHeight);
      revealBufferContext.restore();

      revealContext.save();
      revealContext.globalCompositeOperation = "source-over";
      revealContext.drawImage(revealBuffer, 0, 0, revealWidth, revealHeight);
      revealContext.restore();
    });

    revealFrame = requestAnimationFrame(drawRevealFrame);
  };

  const updateMainReveal = (event) => {
    if (!mainLink || !revealCanvas || reduceMotion || document.body.classList.contains("is-work-changing")) return;
    resizeRevealCanvas();
    const rect = mainLink.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = Math.max(0, Math.min(revealWidth, event.clientX - rect.left));
    const y = Math.max(0, Math.min(revealHeight, event.clientY - rect.top));
    const previous = revealTrails[revealTrails.length - 1];
    const moveX = previous ? x - previous.x : 0;
    const moveY = previous ? y - previous.y : 0;
    const distance = Math.hypot(moveX, moveY);

    if (previous && distance < 10 && previous.age < 80) return;

    revealTrails.push({
      x,
      y,
      age: 0,
      life: 620,
      radius: Math.min(revealWidth, revealHeight) * (0.24 + Math.min(distance, 120) / 840),
      angle: Math.atan2(moveY || 1, moveX || 1),
    });

    if (revealTrails.length > 10) {
      revealTrails = revealTrails.slice(-10);
    }

    if (!revealFrame) {
      lastRevealTime = performance.now();
      revealFrame = requestAnimationFrame(drawRevealFrame);
    }
  };

  const setupMainReveal = () => {
    if (!mainLink || reduceMotion) return;
    revealCanvas = document.createElement("canvas");
    revealCanvas.className = "work-reveal-canvas";
    revealCanvas.setAttribute("aria-hidden", "true");
    revealContext = revealCanvas.getContext("2d", { alpha: true });
    revealBuffer = document.createElement("canvas");
    revealBufferContext = revealBuffer.getContext("2d", { alpha: true });
    mainLink.appendChild(revealCanvas);
    resizeRevealCanvas();
  };

  const updateIndex = (selectedIndex = activeIndex) => {
    if (!workIndex) return;
    workIndex.querySelectorAll("[data-index-button]").forEach((button) => {
      const isActive = Number(button.dataset.indexButton) === selectedIndex;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  };

  const setProgressIndicator = (index) => {
    const indicatorIndex = wrapIndex(index);
    const progressText = `${String(indicatorIndex + 1).padStart(2, "0")} / ${String(works.length).padStart(2, "0")}`;
    counter.textContent = progressText;
    if (range) range.textContent = progressText;
    workSwitcher.style.setProperty("--progress-top", `${14 + (indicatorIndex / (works.length - 1)) * 72}%`);
    updateIndex(indicatorIndex);
  };

  const buildIndex = () => {
    if (!workIndex) return;
    workIndex.innerHTML = "";
    works.forEach((work, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "works-index__button";
      button.dataset.indexButton = String(index);
      button.dataset.title = work.title; // shown next to the tick on desktop (2026-11-30)
      button.setAttribute("aria-label", `Show work ${String(index + 1).padStart(2, "0")}: ${work.title}`);
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        const rawDirection = index > activeIndex ? 1 : -1;
        changeWork(rawDirection, index, { direct: true });
      });
      workIndex.appendChild(button);
    });
  };

  const setPreview = (type, workIndex) => {
    const item = previewItems[type];
    if (!item) return;
    const work = works[workIndex];
    const label = item.querySelector("[data-preview-label]");
    const image = item.querySelector("[data-preview-image]");
    label.textContent = `${type === "previous" ? "Previous" : "Next"}: ${work.title}`;
    image.src = work.image;
    image.alt = "";
    item.dataset.workIndex = String(workIndex);
    item.setAttribute(
      "aria-label",
      `${type === "previous" ? "Show previous work" : "Show next work"}: ${work.title}`
    );
  };

  const renderWork = (nextIndex) => {
    clearRevealLayer();
    activeIndex = wrapIndex(nextIndex);
    const work = works[activeIndex];
    const previousIndex = wrapIndex(activeIndex - 1);
    const nextWorkIndex = wrapIndex(activeIndex + 1);

    title.textContent = work.title;
    meta.textContent = work.meta;
    setProgressIndicator(activeIndex);
    mainImage.src = work.image;
    mainImage.alt = work.alt;
    mainLink.href = work.href;
    mainLink.toggleAttribute("aria-disabled", work.href === "#");
    syncWorkUrl();

    setPreview("previous", previousIndex);
    setPreview("next", nextWorkIndex);
  };

  const preloadImage = (src) =>
    new Promise((resolve) => {
      const image = new Image();
      image.onload = resolve;
      image.onerror = resolve;
      image.src = src;
    });

  const animateWorkChange = (direction, targetIndex, options = {}) => {
    const nextIndex = wrapIndex(targetIndex);
    if (nextIndex === activeIndex) return;
    isTransitioning = true;
    clearTransitionTimers();

    const direct = Boolean(options.direct);
    const sourceType = direction < 0 ? "previous" : "next";
    const sourceImage = previewItems[sourceType]?.querySelector("[data-preview-image]");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!mainImage || reduceMotion || (!direct && !sourceImage)) {
      renderWork(targetIndex);
      isTransitioning = false;
      return;
    }

    const sourceRect = sourceImage?.getBoundingClientRect();
    const targetRect = mainLink.getBoundingClientRect();
    const targetWork = works[nextIndex];
    setProgressIndicator(nextIndex);
    const createFlyImage = (src) => {
      const fly = document.createElement("div");
      const flyImage = document.createElement("img");
      fly.className = "work-fly-image work-fly-image--incoming";
      flyImage.src = src;
      flyImage.alt = "";
      fly.appendChild(flyImage);
      document.body.appendChild(fly);
      return fly;
    };
    const applyRect = (element, rect) => {
      Object.assign(element.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    };

    const runCanvasTransition = () => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = targetRect.width;
      const height = targetRect.height;
      const oldAsset = new Image();
      const newAsset = new Image();
      const duration = 1120;

      canvas.className = "work-transition-canvas";
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      applyRect(canvas, targetRect);
      document.body.appendChild(canvas);

      oldAsset.src = mainImage.currentSrc || mainImage.src;
      newAsset.src = targetWork.image;

      const ease = (value) => {
        const clamped = Math.max(0, Math.min(1, value));
        return clamped * clamped * (3 - 2 * clamped);
      };
      const coverRect = (image) => {
        const imageWidth = image.naturalWidth || width;
        const imageHeight = image.naturalHeight || height;
        const imageRatio = imageWidth / imageHeight;
        const frameRatio = width / height;

        if (imageRatio > frameRatio) {
          const sourceHeight = imageHeight;
          const sourceWidth = sourceHeight * frameRatio;
          return {
            sx: (imageWidth - sourceWidth) / 2,
            sy: 0,
            sw: sourceWidth,
            sh: sourceHeight,
          };
        }

        const sourceWidth = imageWidth;
        const sourceHeight = sourceWidth / frameRatio;
        return {
          sx: 0,
          sy: (imageHeight - sourceHeight) / 2,
          sw: sourceWidth,
          sh: sourceHeight,
        };
      };

      const drawCover = (image, alpha, blur, scale = 1, offsetX = 0, offsetY = 0, blendMode = "source-over") => {
        if (!image.complete && image !== mainImage) return;
        const source = coverRect(image);
        const drawWidth = width * scale;
        const drawHeight = height * scale;

        context.save();
        context.globalAlpha = alpha;
        context.globalCompositeOperation = blendMode;
        context.filter = `blur(${blur.toFixed(2)}px) contrast(0.94) saturate(0.96)`;
        context.drawImage(
          image,
          source.sx,
          source.sy,
          source.sw,
          source.sh,
          (width - drawWidth) / 2 + offsetX,
          (height - drawHeight) / 2 + offsetY,
          drawWidth,
          drawHeight
        );
        context.restore();
      };

      const drawSoftBlob = (x, y, radiusX, radiusY, color, alpha) => {
        context.save();
        context.translate(x, y);
        context.scale(radiusX / radiusY, 1);
        const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radiusY);
        gradient.addColorStop(0, `rgba(${color}, ${alpha})`);
        gradient.addColorStop(0.38, `rgba(${color}, ${alpha * 0.46})`);
        gradient.addColorStop(0.76, `rgba(${color}, ${alpha * 0.12})`);
        gradient.addColorStop(1, `rgba(${color}, 0)`);
        context.fillStyle = gradient;
        context.beginPath();
        context.arc(0, 0, radiusY, 0, Math.PI * 2);
        context.fill();
        context.restore();
      };

      const incoming = !direct && sourceRect ? createFlyImage(targetWork.image) : null;
      if (incoming) {
        applyRect(incoming, sourceRect);
        incoming.animate(
          [
            {
              left: `${sourceRect.left}px`,
              top: `${sourceRect.top}px`,
              width: `${sourceRect.width}px`,
              height: `${sourceRect.height}px`,
              opacity: 0.2,
              filter: "contrast(0.82) saturate(0.8) blur(0px)",
            },
            {
              left: `${targetRect.left}px`,
              top: `${targetRect.top}px`,
              width: `${targetRect.width}px`,
              height: `${targetRect.height}px`,
              opacity: 0,
              filter: "contrast(0.9) saturate(0.9) blur(24px)",
            },
          ],
          {
            duration: 760,
            easing: "cubic-bezier(0.2, 0.8, 0.18, 1)",
            fill: "forwards",
          }
        );
      }

      clearRevealLayer();
      document.body.classList.add("is-work-changing");
      workSwitcher.style.setProperty("--work-copy-shift", direction < 0 ? "10px" : "-10px");

      let rendered = false;
      const startedAt = performance.now();
      const draw = (time) => {
        const progress = Math.min((time - startedAt) / duration, 1);
        const early = ease(Math.min(progress / 0.62, 1));
        const late = ease(Math.max((progress - 0.18) / 0.82, 0));
        const wave = Math.sin(progress * Math.PI);
        const directionSign = direction < 0 ? -1 : 1;

        context.clearRect(0, 0, width, height);
        context.globalCompositeOperation = "source-over";
        context.filter = "none";
        context.globalAlpha = 1;
        context.fillStyle = `rgba(251, 249, 245, ${(0.18 * wave).toFixed(3)})`;
        context.fillRect(0, 0, width, height);

        drawCover(
          oldAsset,
          Math.max(0, 1 - early) * 0.84,
          1 + early * 22,
          1 + early * 0.035,
          directionSign * early * 26,
          -early * 10
        );

        drawCover(
          newAsset,
          late,
          (1 - late) * 24,
          1.035 - late * 0.035,
          -directionSign * (1 - late) * 28,
          (1 - late) * 12
        );

        context.save();
        context.globalCompositeOperation = "screen";
        context.filter = `blur(${(20 + wave * 14).toFixed(2)}px) saturate(${(1.04 + wave * 0.22).toFixed(2)})`;
        drawSoftBlob(width * (0.3 + directionSign * wave * 0.04), height * 0.4, width * 0.48, height * 0.32, "129, 218, 244", 0.2 * wave);
        drawSoftBlob(width * (0.66 - directionSign * wave * 0.05), height * 0.62, width * 0.42, height * 0.3, "244, 162, 201", 0.18 * wave);
        context.restore();

        context.save();
        context.globalCompositeOperation = "screen";
        drawCover(
          oldAsset,
          0.07 * wave,
          18,
          1.08,
          -directionSign * wave * 44,
          wave * 16,
          "lighter"
        );
        drawCover(
          newAsset,
          0.09 * wave,
          16,
          1.06,
          directionSign * wave * 38,
          -wave * 14,
          "lighter"
        );
        context.restore();

        if (!rendered && progress > 0.56) {
          renderWork(nextIndex);
          rendered = true;
        }

        if (progress < 1) {
          requestAnimationFrame(draw);
          return;
        }

        if (!rendered) {
          renderWork(nextIndex);
          rendered = true;
        }

        document.body.classList.add("is-work-settling");
        document.body.classList.remove("is-work-changing");
        requestAnimationFrame(() => {
          if (incoming) incoming.remove();
          canvas.remove();
          requestAnimationFrame(() => {
            document.body.classList.remove("is-work-settling");
            isTransitioning = false;
          });
        });
      };

      requestAnimationFrame(draw);
    };

    runCanvasTransition();
    return;
  };

  const changeWork = async (direction, targetIndex = activeIndex + direction, options = {}) => {
    const nextIndex = wrapIndex(targetIndex);

    if (isTransitioning || nextIndex === activeIndex) return;

    isTransitioning = true;
    await preloadImage(works[nextIndex].image);

    const distance = Math.abs(nextIndex - activeIndex);
    const shouldUseDirectTransition = options.direct || (distance !== 1 && distance !== works.length - 1);
    animateWorkChange(direction, nextIndex, {
      ...options,
      direct: shouldUseDirectTransition,
    });
  };

  workSwitcher.addEventListener(
    "wheel",
    (event) => {
      if (mobileWorkMode) return;
      event.preventDefault();
      window.clearTimeout(wheelReleaseTimer);
      wheelReleaseTimer = window.setTimeout(() => {
        wheelGestureLocked = false;
        wheelDelta = 0;
      }, 190);

      if (isTransitioning || wheelGestureLocked || Math.abs(event.deltaY) < 5) return;

      wheelDelta += event.deltaY;
      if (Math.abs(wheelDelta) < 48) return;

      wheelGestureLocked = true;
      const direction = wheelDelta > 0 ? 1 : -1;
      wheelDelta = 0;
      changeWork(direction);
    },
    { passive: false }
  );

  workSwitcher.addEventListener(
    "touchstart",
    (event) => {
      if (mobileWorkMode) return;
      const touch = event.touches[0];
      if (!touch) return;
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      touchLastX = touch.clientX;
      touchLastY = touch.clientY;
      touchStartedAt = performance.now();
      updateLookTarget(touch);
    },
    { passive: true }
  );

  workSwitcher.addEventListener(
    "touchmove",
    (event) => {
      if (mobileWorkMode) return;
      const touch = event.touches[0];
      if (!touch) return;
      touchLastX = touch.clientX;
      touchLastY = touch.clientY;
      updateLookTarget(touch);
    },
    { passive: true }
  );

  workSwitcher.addEventListener(
    "touchend",
    () => {
      if (mobileWorkMode) return;
      if (isTransitioning) return;
      const deltaX = touchLastX - touchStartX;
      const deltaY = touchLastY - touchStartY;
      const distanceX = Math.abs(deltaX);
      const distanceY = Math.abs(deltaY);
      const elapsed = Math.max(1, performance.now() - touchStartedAt);
      const velocity = Math.max(distanceX, distanceY) / elapsed;

      if (Math.max(distanceX, distanceY) < 46 && velocity < 0.34) return;

      const direction = distanceY >= distanceX
        ? (deltaY < 0 ? 1 : -1)
        : (deltaX < 0 ? 1 : -1);
      changeWork(direction);
    },
    { passive: true }
  );

  workSwitcher.addEventListener(
    "pointerdown",
    (event) => {
      if (mobileWorkMode) return;
      if (event.pointerType === "mouse") return;
      pointerSwipeActive = true;
      pointerStartX = event.clientX;
      pointerStartY = event.clientY;
      pointerLastX = event.clientX;
      pointerLastY = event.clientY;
      pointerStartedAt = performance.now();
    },
    { passive: true }
  );

  workSwitcher.addEventListener(
    "pointermove",
    (event) => {
      if (mobileWorkMode) return;
      if (!pointerSwipeActive || event.pointerType === "mouse") return;
      pointerLastX = event.clientX;
      pointerLastY = event.clientY;
    },
    { passive: true }
  );

  workSwitcher.addEventListener(
    "pointerup",
    (event) => {
      if (mobileWorkMode) return;
      if (!pointerSwipeActive || event.pointerType === "mouse") return;
      pointerSwipeActive = false;
      if (isTransitioning) return;

      const deltaX = pointerLastX - pointerStartX;
      const deltaY = pointerLastY - pointerStartY;
      const distanceX = Math.abs(deltaX);
      const distanceY = Math.abs(deltaY);
      const elapsed = Math.max(1, performance.now() - pointerStartedAt);
      const velocity = Math.max(distanceX, distanceY) / elapsed;

      if (Math.max(distanceX, distanceY) < 46 && velocity < 0.34) return;

      const direction = distanceY >= distanceX
        ? (deltaY < 0 ? 1 : -1)
        : (deltaX < 0 ? 1 : -1);
      changeWork(direction);
    },
    { passive: true }
  );

  workSwitcher.addEventListener(
    "pointercancel",
    () => {
      if (mobileWorkMode) return;
      pointerSwipeActive = false;
    },
    { passive: true }
  );

  workSwitcher.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      changeWork(1);
    }

    if (event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      changeWork(-1);
    }
  });

  Object.values(previewItems).forEach((item) => {
    if (!item) return;
    item.addEventListener("click", (event) => {
      event.preventDefault();
      changeWork(item.dataset.workPreview === "previous" ? -1 : 1);
    });
  });

  if (mainLink) {
    setupMainReveal();
    if (!mobileWorkMode) {
      mainLink.addEventListener("pointermove", updateMainReveal, { passive: true });
    }
    mainLink.addEventListener("blur", clearRevealLayer);

    mainLink.addEventListener("click", (event) => {
      if (mainLink.getAttribute("href") !== "#") return;
      event.preventDefault();
    });
  }

  buildIndex();
  renderWork(activeIndex);
};

openButtons.forEach((button) => {
  button.addEventListener("click", openProjects);
});

if (menuToggle && artworkMenu) {
  menuToggle.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const isOpen = artworkMenu.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", (event) => {
    if (!artworkMenu.contains(event.target)) {
      artworkMenu.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      artworkMenu.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });
}

if (homeView) {
  homeView.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) return;
    openProjects(event);
  });
}

if (closeButton) {
  closeButton.addEventListener("click", closeProjects);
}

window.addEventListener("pointermove", updateLookTarget, { passive: true });
window.addEventListener("pointerdown", updateLookTarget, { passive: true });

if (window.location.hash === "#projects") {
  body.classList.add("is-projects");
} else if (window.location.hash === "#about") {
  showAbout();
} else if (window.location.hash === "#contact") {
  showContact();
}

window.addEventListener("hashchange", () => {
  if (window.location.hash === "#projects") {
    body.classList.remove("is-about", "is-contact");
    body.classList.add("is-projects");
  } else if (window.location.hash === "#about") {
    showAbout();
  } else if (window.location.hash === "#contact") {
    showContact();
  } else {
    showHome();
  }
});

if (!reduceMotion) {
  createMixField();
  requestAnimationFrame(animateLook);
}

const setupKineticCasePage = () => {
  const kineticCasePage = document.querySelector('[data-kinetic-case-page]');
  if (!kineticCasePage) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 780px)').matches;
  const gsapReady = window.gsap && window.ScrollTrigger;
  const sections = Array.from(document.querySelectorAll('[data-kinetic-case-section]'));
  const progressLinks = Array.from(document.querySelectorAll('.kinetic-case-progress a'));
  const heroField = document.querySelector('[data-kinetic-case-hero-field]');
  const exploreButton = document.querySelector('[data-kinetic-case-explore]');
  const networkField = document.querySelector('[data-kinetic-case-network]');
  const processField = document.querySelector('[data-kinetic-case-process-system]');
  const roleBranches = Array.from(document.querySelectorAll('.kinetic-case-role-branch'));
  const roleNodes = Array.from(document.querySelectorAll('.kinetic-case-role-node'));
  const contributionSteps = Array.from(document.querySelectorAll('.kinetic-case-steps article'));
  const outcomeImage = document.querySelector('[data-kinetic-case-outcome-image]');
  const outcomeNodes = Array.from(document.querySelectorAll('.kinetic-case-outcome-field span'));

  const seeded = (index) => {
    const value = Math.sin(index * 12.9898) * 43758.5453;
    return value - Math.floor(value);
  };

  const createKineticCaseHeroCanvas = (field) => {
    if (!field) return null;

    const canvas = document.createElement('canvas');
    canvas.className = 'kinetic-case-hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;

    field.replaceChildren(canvas);

    // Phone (2026-11-29): composed for a tall, full-bleed field — denser,
    // smaller particles and one broad arc, instead of a squeezed desktop wave.
    const particleCount = isMobile ? 140 : 176;
    const mobileSizeScale = isMobile ? 0.6 : 1;
    const spring = isMobile ? 0.032 : 0.028;
    const friction = isMobile ? 0.89 : 0.91;

    let width = 1;
    let height = 1;
    let ratio = 1;
    let particles = [];

    let raf = 0;
    let visible = true;
    let lastTime = performance.now();

    const bornAt = performance.now();

    let exiting = false;
    let exitStartedAt = 0;
    let glowSprite = null;

    const pointer = {
      active: false,
      x: 0,
      y: 0,
    };

    const clamp01 = (value) => Math.max(0, Math.min(1, value));

    const smoothstep = (value) => {
      const t = clamp01(value);
      return t * t * (3 - 2 * t);
    };

    const createGlowSprite = () => {
      const spriteSize = 96;
      const sprite = document.createElement('canvas');
      sprite.width = spriteSize;
      sprite.height = spriteSize;

      const spriteCtx = sprite.getContext('2d', { alpha: true });
      if (!spriteCtx) return null;

      const radius = spriteSize / 2;
      const gradient = spriteCtx.createRadialGradient(
        radius,
        radius,
        0,
        radius,
        radius,
        radius
      );

      gradient.addColorStop(0, 'rgba(52, 105, 188, 0.22)');
      gradient.addColorStop(0.3, 'rgba(72, 125, 196, 0.10)');
      gradient.addColorStop(0.65, 'rgba(92, 143, 212, 0.035)');
      gradient.addColorStop(1, 'rgba(92, 143, 212, 0)');

      spriteCtx.fillStyle = gradient;
      spriteCtx.fillRect(0, 0, spriteSize, spriteSize);

      return sprite;
    };

    const getWaveY = (particle, time, exitProgress = 0) => {
      const nx = particle.nx;
      const depth = particle.depth || 1;

      // One broad primary wave.
      // Keep frequency intentionally low so it never looks
      // like a stock chart / narrow sine line.
      const phase = time * 0.00036 + (particle.phaseOffset || 0);

      const centerY =
        height *
        ((isMobile ? 0.58 : 0.5) + Math.sin(phase * 0.42) * 0.008);

      const primary =
        Math.sin(nx * Math.PI * (isMobile ? 1.45 : 1.72) + phase + (isMobile ? 0.55 : 0.3)) *
        height *
        ((isMobile ? 0.17 : 0.13) + exitProgress * 0.018) * depth;

      // Very weak secondary movement only to remove
      // mathematical stiffness.
      const secondary =
        Math.sin(
          nx * Math.PI * 3.2 -
          phase * 0.52 -
          0.6
        ) *
        height *
        0.024 * depth;

      // Fixed thickness around the shared wave.
      // This is what makes the particles a wave FIELD,
      // rather than points sitting on one thin curve.
      const centerDensity =
        1 - Math.abs(nx - 0.5) * 2;

      const bandWidth =
        height *
        (0.112 + centerDensity * 0.048) *
        (isMobile ? 0.78 : 1);

      // EXPLORE transition:
      // central region is gently pulled downward.
      const downwardFlow =
        exitProgress *
        height *
        (0.08 + centerDensity * 0.20);

      return (
        centerY +
        primary +
        secondary +
        particle.band * bandWidth +
        downwardFlow
      );
    };

    const buildParticles = () => {
      particles = Array.from(
        { length: particleCount },
        (_, index) => {
          const order =
            particleCount === 1
              ? 0.5
              : index / (particleCount - 1);

          // Spread across almost the whole field.
          // Do NOT concentrate everything in the center.
          const nx = isMobile
            ? 0.02 + order * 0.96
            : 0.035 + order * 0.93;

          const rawBand =
            (seeded(index + 211) - 0.5) * 2;

          const band =
            Math.sign(rawBand) *
            Math.pow(Math.abs(rawBand), 1.25);

          const layerSeed = seeded(index + 337);
          const depthLayer =
            layerSeed > 0.68
              ? 1
              : layerSeed > 0.34
                ? 0
                : -1;

          const depth =
            depthLayer === 1
              ? 1.08
              : depthLayer === -1
                ? 0.86
                : 0.98;

          const lineStart =
            height *
            (0.02 + seeded(index + 911) * 0.12);

          const lineAlpha =
            0.42 + seeded(index + 1013) * 0.58;

          const lineScale = isMobile
            ? 0.84 + seeded(index + 1231) * 0.16
            : 0.66 + seeded(index + 1231) * 0.34;

          const phaseOffset =
            (depthLayer * 0.22) +
            (seeded(index + 1511) - 0.5) * 0.18;

          const blue =
            seeded(index + 703) > 0.80;

          const baseSize =
            2.3 +
            seeded(index + 419) * 2.4 +
            (blue ? 0.35 : 0);

          const size =
            baseSize *
            mobileSizeScale *
            (depthLayer === 1
              ? 1.12
              : depthLayer === -1
                ? 0.78
                : 0.94);

          const particle = {
            nx,
            band,
            blue,
            size,
            depth,
            depthLayer,
            lineStart,
            lineAlpha,
            lineScale,
            phaseOffset,

            x: nx * width,
            y: 0,

            vx: 0,
            vy: 0,

            anchorX: nx * width,
          };

          const targetY =
            getWaveY(particle, bornAt, 0);

          particle.x =
            particle.anchorX;

          particle.y =
            targetY;

          particle.vx = 0;
          particle.vy = 0;

          return particle;
        }
      );
    };

    const resize = () => {
      // Layout size, not getBoundingClientRect(): the field may still be
      // scaled by its entrance animation when this first runs (2026-11-29).
      const nextWidth =
        Math.max(1, Math.round(field.clientWidth));

      const nextHeight =
        Math.max(1, Math.round(field.clientHeight));

      const previousWidth = width;
      const previousHeight = height;

      width = nextWidth;
      height = nextHeight;

      ratio = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      canvas.width =
        Math.floor(width * ratio);

      canvas.height =
        Math.floor(height * ratio);

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(
        ratio,
        0,
        0,
        ratio,
        0,
        0
      );

      if (!particles.length) {
        buildParticles();
        return;
      }

      const scaleX =
        previousWidth > 1
          ? width / previousWidth
          : 1;

      const scaleY =
        previousHeight > 1
          ? height / previousHeight
          : 1;

      particles.forEach((particle) => {
        particle.x *= scaleX;
        particle.y *= scaleY;
        particle.vx = 0;
        particle.vy = 0;
        particle.anchorX =
          particle.nx * width;
      });
    };

    const paint = (alpha = 1) => {
      ctx.clearRect(
        0,
        0,
        width,
        height
      );

      if (alpha <= 0.001) return;

      ctx.save();

      // Vertical suspension lines.
      // One line per particle.
      // Never connect particle to particle.
      ctx.strokeStyle =
        'rgba(31, 28, 25, 0.72)';

      ctx.lineWidth = 0.65;

      particles.forEach((particle) => {
        const endY =
          particle.lineStart +
          (particle.y - particle.lineStart) *
            particle.lineScale;

        ctx.globalAlpha =
          0.13 * alpha * particle.lineAlpha;

        ctx.beginPath();

        ctx.moveTo(
          particle.anchorX,
          particle.lineStart
        );

        ctx.lineTo(
          particle.x,
          endY
        );

        ctx.stroke();
      });

      // Soft blue halos.
      // Cached sprite avoids per-particle gradients.
      ctx.globalAlpha =
        0.95 * alpha;

      particles.forEach((particle) => {
        if (
          !particle.blue ||
          !glowSprite
        ) {
          return;
        }

        const glowSize =
          particle.size *
          (particle.depthLayer === 1
            ? 8.0
            : particle.depthLayer === -1
              ? 5.8
              : 6.8);

        ctx.drawImage(
          glowSprite,
          particle.x - glowSize / 2,
          particle.y - glowSize / 2,
          glowSize,
          glowSize
        );
      });

      // Dark particles.
      ctx.globalAlpha =
        0.68 * alpha;

      ctx.fillStyle =
        'rgba(39, 43, 45, 1)';

      ctx.beginPath();

      particles.forEach((particle) => {
        if (particle.blue) return;

        const particleAlpha =
          particle.depthLayer === 1
            ? 0.82
            : particle.depthLayer === -1
              ? 0.42
              : 0.62;

        ctx.globalAlpha =
          particleAlpha * alpha;

        ctx.beginPath();

        ctx.moveTo(
          particle.x +
            particle.size,
          particle.y
        );

        ctx.arc(
          particle.x,
          particle.y,
          particle.size,
          0,
          Math.PI * 2
        );

        ctx.fill();
      });

      // Blue particles.
      ctx.globalAlpha =
        0.96 * alpha;

      ctx.fillStyle =
        'rgba(32, 84, 158, 1)';

      ctx.beginPath();

      particles.forEach((particle) => {
        if (!particle.blue) return;

        const particleAlpha =
          particle.depthLayer === 1
            ? 0.98
            : particle.depthLayer === -1
              ? 0.58
              : 0.82;

        ctx.globalAlpha =
          particleAlpha * alpha;

        ctx.beginPath();

        ctx.moveTo(
          particle.x +
            particle.size,
          particle.y
        );

        ctx.arc(
          particle.x,
          particle.y,
          particle.size,
          0,
          Math.PI * 2
        );

        ctx.fill();
      });

      ctx.restore();
    };

    const updateParticles = (
      time,
      frame,
      exitProgress
    ) => {
      const damping =
        Math.pow(friction, frame);

      particles.forEach((particle) => {
        particle.anchorX =
          particle.nx * width;

        let targetX =
          particle.anchorX;

        let targetY =
          getWaveY(
            particle,
            time,
            exitProgress
          );

        // Desktop mouse proximity:
        // subtle displacement only.
        // Do not create explosion or large magnetic motion.
        if (
          pointer.active &&
          !isMobile &&
          !exiting
        ) {
          const dx =
            targetX - pointer.x;

          const dy =
            targetY - pointer.y;

          const distance =
            Math.hypot(dx, dy);

          const radius =
            Math.min(
              130,
              width * 0.11
            );

          if (
            distance > 0 &&
            distance < radius
          ) {
            const strength =
              Math.pow(
                1 - distance / radius,
                1.6
              );

            targetX +=
              (dx / distance) *
              strength *
              5;

            targetY +=
              (dy / distance) *
              strength *
              11;
          }
        }

        // Spring physics.
        // Particles continuously chase the moving target.
        particle.vx +=
          (targetX - particle.x) *
          spring *
          frame;

        particle.vy +=
          (targetY - particle.y) *
          spring *
          frame;

        particle.vx *= damping;
        particle.vy *= damping;

        particle.x +=
          particle.vx * frame;

        particle.y +=
          particle.vy * frame;
      });
    };

    const drawStatic = () => {
      const time = performance.now();

      particles.forEach((particle) => {
        particle.anchorX =
          particle.nx * width;

        particle.x =
          particle.anchorX;

        particle.y =
          getWaveY(
            particle,
            time,
            0
          );

        particle.vx = 0;
        particle.vy = 0;
      });

      paint(1);
    };

    const draw = (time) => {
      raf = 0;

      if (!visible) return;

      const frame =
        Math.min(
          Math.max(
            (time - lastTime) /
              16.667,
            0.2
          ),
          2
        );

      lastTime = time;

      const introProgress =
        smoothstep(
          (time - bornAt - 70) /
            1200
        );

      const exitProgress =
        exiting
          ? smoothstep(
              (time -
                exitStartedAt) /
                900
            )
          : 0;

      const exitFade =
        1 -
        clamp01(
          (exitProgress - 0.58) /
            0.42
        ) *
          0.72;

      updateParticles(
        time,
        frame,
        exitProgress
      );

      paint(
        introProgress *
          exitFade
      );

      raf =
        requestAnimationFrame(draw);
    };

    const schedule = () => {
      if (
        reduceMotion ||
        !visible ||
        raf
      ) {
        return;
      }

      lastTime =
        performance.now();

      raf =
        requestAnimationFrame(draw);
    };

    if (!isMobile) {
      field.addEventListener(
        'pointermove',
        (event) => {
          const rect =
            field.getBoundingClientRect();

          pointer.x =
            event.clientX -
            rect.left;

          pointer.y =
            event.clientY -
            rect.top;

          pointer.active = true;
        },
        { passive: true }
      );

      field.addEventListener(
        'pointerleave',
        () => {
          pointer.active = false;
        },
        { passive: true }
      );
    }

    let observer = null;

    if (
      'IntersectionObserver' in window &&
      !reduceMotion
    ) {
      observer =
        new IntersectionObserver(
          ([entry]) => {
            visible =
              Boolean(
                entry &&
                entry.isIntersecting
              );

            if (visible) {
              schedule();
            }
          },
          {
            rootMargin:
              '16% 0px 16% 0px',
          }
        );

      observer.observe(field);
    }

    const exit = () => {
      if (
        exiting ||
        reduceMotion
      ) {
        return;
      }

      exiting = true;
      exitStartedAt =
        performance.now();

      pointer.active = false;

      visible = true;
      schedule();
    };

    const reset = () => {
      exiting = false;
      exitStartedAt = 0;

      const time =
        performance.now();

      particles.forEach(
        (particle) => {
          particle.anchorX =
            particle.nx * width;

          particle.x =
            particle.anchorX;

          particle.y =
            getWaveY(
              particle,
              time,
              0
            );

          particle.vx = 0;
          particle.vy = 0;
        }
      );

      if (reduceMotion) {
        paint(1);
      }
    };

    resize();
    glowSprite = createGlowSprite();

    if (reduceMotion) {
      drawStatic();
    } else {
      schedule();
    }

    window.addEventListener(
      'resize',
      () => {
        resize();

        if (reduceMotion) {
          drawStatic();
        }
      },
      { passive: true }
    );

    // The phone layout is applied after this canvas is created, so also follow
    // the field's own size changes, not only window resizes (2026-11-29).
    if ('ResizeObserver' in window) {
      let lastW = width;
      let lastH = height;
      new ResizeObserver(() => {
        if (field.clientWidth === lastW && field.clientHeight === lastH) return;
        resize();
        lastW = width;
        lastH = height;
        if (reduceMotion) drawStatic();
      }).observe(field);
    }

    return {
      exit,
      reset,
    };
  };

  const pct = (value) => `${value.toFixed(3)}%`;
  const viewportPoint = ([x, y]) => ({ x: (window.innerWidth * x) / 100, y: (window.innerHeight * y) / 100 });
  const cubic = (a, b, c, d, t) => {
    const mt = 1 - t;
    return mt * mt * mt * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t * t * t * d;
  };
  const addCurvedMove = (tl, node, points, at, duration, vars = {}) => {
    const proxy = { t: 0 };
    tl.to(proxy, {
      t: 1,
      duration,
      ease: vars.ease || 'power1.inOut',
      onStart: () => gsap.set(node, { autoAlpha: vars.alphaStart ?? 1, scale: vars.scaleStart ?? 1 }),
      onUpdate: () => {
        const [p0, p1, p2, p3] = points.map(viewportPoint);
        const x = cubic(p0.x, p1.x, p2.x, p3.x, proxy.t);
        const y = cubic(p0.y, p1.y, p2.y, p3.y, proxy.t);
        gsap.set(node, { x, y, scale: vars.scaleEnd ? vars.scaleStart + (vars.scaleEnd - vars.scaleStart) * proxy.t : vars.scaleStart ?? 1 });
      },
    }, at);
    return tl;
  };

  if (heroField) heroField.innerHTML = '';

  const heroMotion = createKineticCaseHeroCanvas(heroField);

  if (networkField) networkField.innerHTML = '';
  if (processField) processField.innerHTML = '';

  const stage = document.createElement('div');
  stage.className = 'kinetic-case-continuity-layer kinetic-case-continuity-layer--outcome';
  stage.setAttribute('aria-hidden', 'true');
  stage.innerHTML = '<div class="kinetic-case-install-lines"></div>';
  kineticCasePage.appendChild(stage);

  const installLinesLayer = stage.querySelector('.kinetic-case-install-lines');

  const networkItems = (() => {
    if (!networkField) return { nodes: [], lines: [] };
    const count = isMobile ? 48 : 132;
    const nodes = Array.from({ length: count }, (_, index) => {
      const order = index / (count - 1);
      const radial = seeded(index + 3);
      const angle = seeded(index + 18) * Math.PI * 2;
      const spread = 12 + radial * 43;
      const x = 50 + Math.cos(angle) * spread + Math.sin(order * 8) * 11;
      const y = 50 + Math.sin(angle) * spread * 0.72 + Math.cos(order * 12) * 8;
      const node = document.createElement('span');
      node.className = 'kinetic-case-network-node';
      node.style.setProperty('--x', pct(Math.max(4, Math.min(96, x))));
      node.style.setProperty('--y', pct(Math.max(8, Math.min(90, y))));
      node.style.setProperty('--size', `${(4.2 + seeded(index + 7) * 4.8).toFixed(2)}px`);
      node.style.setProperty('--node-color', index % 7 === 0 ? 'rgba(35, 83, 139, 0.88)' : 'rgba(31, 28, 25, 0.72)');
      networkField.appendChild(node);
      return { node, x, y, order };
    });

    const lines = nodes.slice(0, isMobile ? 36 : 100).map((from, index) => {
      const to = nodes[(index * 7 + 19) % nodes.length];
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const line = document.createElement('span');
      line.className = 'kinetic-case-network-line';
      line.style.setProperty('--x', pct(Math.max(4, Math.min(96, from.x))));
      line.style.setProperty('--y', pct(Math.max(8, Math.min(90, from.y))));
      line.style.setProperty('--w', pct(Math.hypot(dx, dy)));
      line.style.setProperty('--r', `${Math.atan2(dy, dx)}rad`);
      networkField.appendChild(line);
      return { line, order: index / Math.max(1, nodes.length - 1) };
    });
    return { nodes, lines };
  })();

  const processItems = (() => {
    if (!processField) return { points: [], lines: [] };
    const points = [];
    const lines = [];
    for (let group = 0; group < 6; group += 1) {
      const baseX = 5 + group * 17.3;
      const count = 4 + group;
      for (let i = 0; i < count; i += 1) {
        const point = document.createElement('span');
        point.className = 'kinetic-case-process-point';
        const x = baseX + (i % 3) * (2.6 + group * 0.2);
        const y = 30 + Math.floor(i / 3) * 11 + seeded(group * 33 + i) * 6;
        point.style.setProperty('--x', pct(x));
        point.style.setProperty('--y', pct(y));
        point.style.setProperty('--size', `${(5.2 + group * 0.42).toFixed(2)}px`);
        point.style.setProperty('--node-color', i % 4 === 0 ? 'rgba(35, 83, 139, 0.82)' : 'rgba(31, 28, 25, 0.72)');
        processField.appendChild(point);
        points.push({ point, group, order: i / Math.max(count - 1, 1) });
      }
      if (group < 5) {
        const line = document.createElement('span');
        line.className = 'kinetic-case-process-line';
        line.style.setProperty('--x', pct(baseX + 7.6));
        line.style.setProperty('--y', pct(40 + group * 1.4));
        line.style.setProperty('--w', pct(13.5));
        line.style.setProperty('--r', `${(-0.1 + group * 0.035).toFixed(3)}rad`);
        processField.appendChild(line);
        lines.push({ line, group });
      }
    }
    return { points, lines };
  })();

  const installLines = Array.from({ length: isMobile ? 18 : 52 }, (_, index) => {
    const line = document.createElement('span');
    line.className = 'kinetic-case-install-line';
    line.style.setProperty('--x', pct(8 + (index / 51) * 84));
    line.style.setProperty('--h', `${(18 + seeded(index + 50) * 54).toFixed(2)}vh`);
    installLinesLayer.appendChild(line);
    return line;
  });

  const setResolved = () => {
    document.body.classList.remove('kinetic-case-preload');
    kineticCasePage.classList.add('kinetic-case-gsap-ready');
    document.querySelectorAll('.kinetic-case-intro-copy, .kinetic-case-intro-meta, .kinetic-case-role-heading, .kinetic-case-role-node, .kinetic-case-role-node em, .kinetic-case-role-node b, .kinetic-case-role-node strong, .kinetic-case-role-node small, .kinetic-case-body-copy, .kinetic-case-challenge-copy, .kinetic-case-challenge-line, .kinetic-case-handnote, .kinetic-case-outcome-copy, .kinetic-case-outcome-ending, .kinetic-case-outcome-detail').forEach((node) => {
      node.style.opacity = 1;
      node.style.transform = 'none';
    });
    if (outcomeImage) {
      outcomeImage.style.clipPath = 'inset(0% 0% 0% 0%)';
      outcomeImage.style.transform = 'none';
      outcomeImage.style.setProperty('--kinetic-case-outcome-line-scale', '1');
      outcomeImage.style.setProperty('--kinetic-case-outcome-line-opacity', '1');
    }
    outcomeNodes.forEach((node) => {
      node.style.top = '50%';
      node.style.transform = 'translateY(0px)';
      node.style.setProperty('--vline-opacity', '0.62');
    });
    networkItems.nodes.forEach(({ node }) => node.style.setProperty('--node-opacity', '0.72'));
    networkItems.lines.forEach(({ line }) => {
      line.style.setProperty('--line-opacity', '0.48');
      line.style.setProperty('--line-scale', '1');
    });
    processItems.points.forEach(({ point }) => point.style.setProperty('--process-opacity', '0.72'));
    processItems.lines.forEach(({ line }) => {
      line.style.setProperty('--process-opacity', '0.54');
      line.style.setProperty('--process-line-scale', '1');
    });
    roleBranches.forEach((branch) => {
      branch.style.strokeDashoffset = 0;
    });
    roleNodes.forEach((node) => {
      node.style.opacity = 1;
      node.style.transform = 'translate(-50%, -50%) scale(1)';
    });
    document.querySelectorAll('.kinetic-case-role-node em, .kinetic-case-role-node b, .kinetic-case-role-node strong, .kinetic-case-role-node small').forEach((node) => {
      node.style.opacity = 1;
      node.style.transform = 'none';
    });
    const steps = document.querySelector('.kinetic-case-steps');
    if (steps) {
      steps.style.setProperty('--kinetic-case-sequence-scale', '1');
      steps.style.setProperty('--kinetic-case-sequence-opacity', '1');
    }
  };

  const roleTarget = document.getElementById('kinetic-case-role');

  if (exploreButton && roleTarget) {
    exploreButton.addEventListener(
      'click',
      () => {
        heroMotion?.exit();

        window.setTimeout(
          () => {
            roleTarget.scrollIntoView({
              behavior:
                reduceMotion
                  ? 'auto'
                  : 'smooth',
              block: 'start',
            });
          },
          reduceMotion ? 0 : 180
        );

        // Reset off-screen so if the user
        // later scrolls back upward,
        // Hero returns to its normal idle state.
        window.setTimeout(
          () => {
            heroMotion?.reset();
          },
          reduceMotion ? 0 : 1300
        );
      }
    );
  }

  if (!gsapReady || reduceMotion || isMobile) {
    setResolved();
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  kineticCasePage.classList.add('kinetic-case-gsap-ready');

  const sectionById = (id) => document.getElementById(id);
  const intro = sectionById('kinetic-case-intro');
  const role = sectionById('kinetic-case-role');
  const challenge = sectionById('kinetic-case-challenge');
  const contribution = sectionById('kinetic-case-contribution');
  const outcome = sectionById('kinetic-case-outcome');

  const completedTimelines = new WeakSet();
  const playOnceOnEnter = (timeline, triggerElement, start = 'top 62%') => {
    if (!timeline || !triggerElement) return;
    timeline.pause(0);
    ScrollTrigger.create({
      trigger: triggerElement,
      start,
      once: true,
      onEnter: () => {
        if (completedTimelines.has(timeline)) return;
        timeline.play(0);
        completedTimelines.add(timeline);
      },
    });
  };

  const autoPlayed = new WeakSet();
  const playSceneEntry = (section) => {
    if (!section || autoPlayed.has(section) || section === intro || section === role || section === challenge || section === contribution || section === outcome) return;
    autoPlayed.add(section);
    const localNodes = section.querySelectorAll('.kinetic-case-network-node, .kinetic-case-process-point');
    gsap.timeline()
      .fromTo(section.querySelectorAll('.case-kicker, h2, strong'), { opacity: 0.55, filter: 'blur(5px)' }, { opacity: 1, filter: 'blur(0px)', duration: 1.1, ease: 'power2.out' }, 0)
      .fromTo(localNodes, { scale: 0.72 }, { scale: 1, duration: 1.8, stagger: { each: 0.01, from: 'random' }, ease: 'sine.inOut' }, 0.1);
  };

  sections.forEach((section, index) => {
    ScrollTrigger.create({
      trigger: section,
      start: 'top 68%',
      onEnter: () => playSceneEntry(section),
    });

    ScrollTrigger.create({
      trigger: section,
      start: 'top center',
      end: 'bottom center',
      onToggle: (self) => {
        if (!self.isActive) return;
        progressLinks.forEach((link, linkIndex) => link.classList.toggle('is-active', linkIndex === Math.min(index, progressLinks.length - 1)));
      },
    });
  });

  gsap.set(installLines, { autoAlpha: 0, scaleY: 0, transformOrigin: '50% 0%' });
  gsap.set('.kinetic-case-intro-copy, .kinetic-case-intro-meta, .kinetic-case-scroll-note', { autoAlpha: 0, y: 30 });
  gsap.set('.kinetic-case-letter-grid span', { autoAlpha: 0, filter: 'blur(9px)' });
  gsap.set('.kinetic-case-letter-grid span:nth-child(1)', { x: '-4vw', y: '1vh', scale: 0.9 });
  gsap.set('.kinetic-case-letter-grid span:nth-child(2)', { x: '-1vw', y: '0vh', scale: 0.9 });
  gsap.set('.kinetic-case-letter-grid span:nth-child(3)', { x: '4vw', y: '0vh', scale: 0.9 });

  document.body.classList.remove('kinetic-case-preload');

  const openingTl =
    gsap.timeline({
      delay: 0.18,
    });

  openingTl
    .to(
      '.kinetic-case-letter-grid span',
      {
        autoAlpha: 1,
        filter: 'blur(0px)',
        duration: 0.78,
        stagger: 0.1,
        ease: 'power2.out',
      },
      0
    )
    .to(
      '.kinetic-case-intro-copy',
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.56,
        ease: 'power2.out',
      },
      0.48
    )
    .to(
      '.kinetic-case-intro-meta, .kinetic-case-scroll-note',
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.5,
        ease: 'power2.out',
      },
      0.7
    );


  gsap.set('.kinetic-case-role-heading', { autoAlpha: 0, y: 28 });
  gsap.set('.kinetic-case-body-copy', { autoAlpha: 0, y: 28 });
  gsap.set(roleBranches, { strokeDasharray: 1200, strokeDashoffset: 1200 });
  gsap.set(roleNodes, { autoAlpha: 0, scale: 0.68 });
  gsap.set('.kinetic-case-role-node b, .kinetic-case-role-node strong, .kinetic-case-role-node small', { autoAlpha: 0, y: 8 });

  const lockRoleResolved = () => {
    gsap.set('.kinetic-case-role-heading, .kinetic-case-body-copy, .kinetic-case-role-node, .kinetic-case-role-node b, .kinetic-case-role-node strong, .kinetic-case-role-node small', { autoAlpha: 1, clearProps: 'filter' });
    gsap.set('.kinetic-case-role-heading, .kinetic-case-body-copy, .kinetic-case-role-node b, .kinetic-case-role-node strong, .kinetic-case-role-node small', { y: 0 });
    gsap.set(roleNodes, { scale: 1 });
    gsap.set(roleBranches, { strokeDashoffset: 0 });
  };

  const roleTl = gsap.timeline({ paused: true, onComplete: lockRoleResolved });
  roleTl
    .to('.kinetic-case-role-heading', { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' }, 0)
    .to('.kinetic-case-body-copy', { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' }, 0.16)
    .to(roleBranches, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut' }, 0.28);

  ['test', 'source', 'assemble', 'deliver', 'install'].forEach((targetClass, index) => {
    const t = 0.42 + index * 0.22;
    roleTl
      .to(`.kinetic-case-role-node--${targetClass}`, { autoAlpha: 1, scale: 1, duration: 0.36, ease: 'power2.out' }, t)
      .to(`.kinetic-case-role-node--${targetClass} b, .kinetic-case-role-node--${targetClass} strong, .kinetic-case-role-node--${targetClass} small`, { autoAlpha: 1, y: 0, duration: 0.34, stagger: 0.045, ease: 'power2.out' }, t + 0.08);
  });

  playOnceOnEnter(roleTl, document.querySelector('.kinetic-case-role-network--flow') || role, 'top 62%');

  gsap.set('.kinetic-case-challenge-copy strong, .kinetic-case-challenge-copy p, .kinetic-case-challenge-line, .kinetic-case-challenge .kinetic-case-handnote, .kinetic-case-challenge .kinetic-case-handwriting', { autoAlpha: 0 });
  networkItems.nodes.forEach(({ node }) => gsap.set(node, { '--node-opacity': 0, '--node-scale': 0.5, '--network-shift-x': '0px', '--network-shift-y': '0px' }));
  networkItems.lines.forEach(({ line }) => gsap.set(line, { '--line-opacity': 0, '--line-scale': 0 }));

  const challengeTl = gsap.timeline({ paused: true });

  challengeTl
    .to('.kinetic-case-challenge-copy strong', { autoAlpha: 1, y: 0, scale: 1, duration: 0.2, ease: 'power2.out' }, 0.1)
    .to('.kinetic-case-challenge-copy p', { autoAlpha: 1, duration: 0.14, stagger: 0.04 }, 0.22)
    .to(networkItems.nodes.slice(0, 28).map((item) => item.node), { '--node-opacity': 0.72, '--node-scale': 1, duration: 0.22, stagger: { each: 0.01, from: 'center' } }, 0.28)
    .to(networkItems.nodes.map((item) => item.node), { '--node-opacity': 0.72, '--node-scale': 1, duration: 0.42, stagger: { each: 0.004, from: 'center' }, ease: 'sine.out' }, 0.46)
    .to(networkItems.nodes.map((item, index) => item.node), { '--network-shift-x': (index) => `${Math.sin(index * 0.9) * 52}px`, '--network-shift-y': (index) => `${Math.cos(index * 0.7) * 34}px`, duration: 0.28, ease: 'sine.inOut' }, 0.56)
    .to(networkItems.lines.map((item) => item.line), { '--line-opacity': 0.58, '--line-scale': 1, duration: 0.36, stagger: { each: 0.003, from: 'center' } }, 0.64)
    .to(networkItems.nodes.slice(60, 88).map((item, index) => item.node), { '--network-shift-x': (index) => `${Math.sin(index) * 96}px`, '--network-shift-y': (index) => `${Math.cos(index * 0.4) * 52}px`, duration: 0.26, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0.76)
    .to('.kinetic-case-challenge-line, .kinetic-case-challenge .kinetic-case-handnote, .kinetic-case-challenge .kinetic-case-handwriting', { autoAlpha: 1, duration: 0.18, stagger: 0.04 }, 0.86)
    .to('.kinetic-case-handwriting path', { strokeDashoffset: 0, duration: 0.22, ease: 'none' }, 0.88);

  gsap.set('.kinetic-case-contribution-head', { autoAlpha: 0, y: 36 });
  gsap.set('.kinetic-case-steps', { '--kinetic-case-sequence-scale': 0, '--kinetic-case-sequence-opacity': 0.88 });
  gsap.set(contributionSteps, { autoAlpha: 0, y: 24, scale: 0.96 });
  processItems.points.forEach(({ point }) => gsap.set(point, { '--process-opacity': 0, '--process-scale': 0.58, '--process-y': '30px' }));
  processItems.lines.forEach(({ line }) => gsap.set(line, { '--process-opacity': 0, '--process-line-scale': 0 }));

  const contributionTl = gsap.timeline({ paused: true });

  contributionTl
    .to(networkItems.lines.map((item) => item.line), { '--line-opacity': 0.12, '--line-scale': 0.28, duration: 0.16 }, 0)
    .to(networkItems.nodes.map((item, index) => item.node), { '--node-opacity': (index) => (index % 6 === 0 ? 0.42 : 0.06), '--network-shift-x': '0px', '--network-shift-y': '0px', duration: 0.2 }, 0)
    .to('.kinetic-case-contribution-head', { autoAlpha: 1, y: 0, duration: 0.14 }, 0.04)
    .to('.kinetic-case-steps', { '--kinetic-case-sequence-opacity': 1, duration: 0.08 }, 0.08);

  contributionSteps.forEach((step, index) => {
    const t = 0.14 + index * 0.13;
    contributionTl
      .to(step, { autoAlpha: 1, y: 0, scale: 1, duration: 0.11, ease: 'power2.out' }, t)
      .to('.kinetic-case-steps', { '--kinetic-case-sequence-scale': index / 5, duration: 0.09, ease: 'none' }, t + 0.07);
    if (index > 0) {
      contributionTl.to(contributionSteps[index - 1], { autoAlpha: 0.72, duration: 0.08 }, t + 0.02);
    }
  });

  contributionTl
    .to('.kinetic-case-steps', { '--kinetic-case-sequence-scale': 1, duration: 0.12, ease: 'none' }, 0.88)
    .to(contributionSteps, { autoAlpha: 1, scale: 1, duration: 0.14, stagger: 0.018 }, 0.9);

  gsap.set('.kinetic-case-outcome-copy, .kinetic-case-outcome-ending, .kinetic-case-outcome-detail', { autoAlpha: 0, y: 28 });
  if (outcomeImage) gsap.set(outcomeImage, { clipPath: 'inset(0% 45% 0% 45%)', scale: 1.05, '--kinetic-case-outcome-line-scale': 0, '--kinetic-case-outcome-line-opacity': 0 });
  gsap.set(outcomeNodes, { y: (index) => `${Math.sin(index * 0.74) * 18}px`, '--vline-opacity': 1 });

  const outcomeTl = gsap.timeline({ paused: true });

  outcomeTl
    .to(processItems.points.map((item) => item.point), { '--process-opacity': 0.16, duration: 0.12 }, 0)
    .to(processItems.lines.map((item) => item.line), { '--process-opacity': 0.12, duration: 0.12 }, 0)
    .to(installLines, { autoAlpha: 0.42, scaleY: 1, duration: 0.75, stagger: { each: 0.006, from: 'center' }, ease: 'sine.inOut' }, 0.1)
    .to(installLines, { y: (index) => `${Math.sin(index * 0.4) * 22}px`, duration: 0.9, ease: 'sine.inOut' }, 0.25)
    .to(outcomeImage, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.1, ease: 'power3.out' }, 0.18)
    .to(outcomeNodes, { top: '50%', y: 0, duration: 1.85, stagger: { each: 0.045, from: 'center' }, ease: 'power2.inOut' }, 0.42)
    .to(outcomeImage, { '--kinetic-case-outcome-line-scale': 1, '--kinetic-case-outcome-line-opacity': 1, duration: 1.25, ease: 'power2.inOut' }, 0.86)
    .to(outcomeNodes.filter((_, index) => index % 3 === 0), { '--vline-opacity': 0.46, duration: 0.9, ease: 'sine.out' }, 1.32)
    .to(installLines, { autoAlpha: 0, scaleY: 0.35, duration: 0.65, stagger: { each: 0.004, from: 'edges' } }, 1.28)
    .to('.kinetic-case-outcome-copy', { autoAlpha: 1, y: 0, duration: 0.72, ease: 'power2.out' }, 1.0)
    .to('.kinetic-case-outcome-ending', { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 1.82);

  ScrollTrigger.create({
    trigger: outcomeImage || outcome,
    start: 'top 66%',
    once: true,
    onEnter: () => outcomeTl.play(0),
  });

  playOnceOnEnter(challengeTl, networkField || challenge, 'top 64%');
  playOnceOnEnter(contributionTl, document.querySelector('.kinetic-case-steps') || contribution, 'top 64%');

  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', refresh, { once: true });

  progressLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
};


const setupSnowDomePage = () => {
  const page = document.querySelector('[data-snow-page]');
  if (!page) return;

  const reduceSnowMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const snowMobile = window.matchMedia('(max-width: 780px)').matches;
  const snowGsapReady = Boolean(window.gsap && window.ScrollTrigger);
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const smooth01 = (v) => { const t = clamp01(v); return t*t*(3-2*t); };
  const seeded = (i) => { const v = Math.sin(i*12.9898)*43758.5453; return v-Math.floor(v); };

  const createSnowHero = () => {
    const field = document.querySelector('[data-snow-particle-field]'); if (!field) return;
    const canvas = document.createElement('canvas'); canvas.className='snow-particle-canvas'; canvas.setAttribute('aria-hidden','true');
    const ctx = canvas.getContext('2d',{alpha:true}); if (!ctx) return; field.replaceChildren(canvas);
    const count = snowMobile ? 62 : 112;
    let w=1,h=1,dpr=1,particles=[],last=performance.now();
    const pointer={active:false,x:0,y:0};

    const build=()=>{particles=Array.from({length:count},(_,i)=>{const ds=seeded(i+51),depth=ds>.76?1:ds>.31?0:-1,participates=seeded(i+77)<.66,interior=participates&&seeded(i+133)<.2;return{x:seeded(i+11)*w,y:seeded(i+29)*h,originX:seeded(i+11)*w,originY:seeded(i+29)*h,vx:0,vy:0,depth,participates,interior,size:depth===1?2.4+seeded(i+91)*2.5:depth===0?1.3+seeded(i+91)*1.6:.75+seeded(i+91),opacity:depth===1?.72:depth===0?.5:.28,driftX:(seeded(i+121)-.5)*.13,driftY:.035+seeded(i+143)*.085,phase:seeded(i+167)*Math.PI*2,domeT:seeded(i+181),domeBand:(seeded(i+203)-.5)*2,interiorX:seeded(i+229),interiorY:seeded(i+247)}})};
    const resize=()=>{const r=field.getBoundingClientRect();w=Math.max(1,Math.round(r.width));h=Math.max(1,Math.round(r.height));dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);canvas.style.width=`${w}px`;canvas.style.height=`${h}px`;ctx.setTransform(dpr,0,0,dpr,0,0);build()};
    const amount=(time)=>{const p=(time%16000)/16000;if(p<.24)return 0;if(p<.50)return smooth01((p-.24)/.26);if(p<.67)return 1;if(p<.93)return 1-smooth01((p-.67)/.26);return 0};
    const domeTarget=(p)=>{const a=Math.PI+p.domeT*Math.PI,cx=w*.57,cy=h*.69,rx=w*.39,ry=h*.39,t=p.domeBand*h*.11;return{x:cx+Math.cos(a)*(rx+t),y:cy+Math.sin(a)*(ry+t*.42)}};
    const interiorTarget=(p)=>{const nx=p.interiorX,arch=Math.sin(nx*Math.PI*6+p.phase)*h*.018+Math.sin(nx*Math.PI*13)*h*.01;return{x:w*(.40+nx*.34),y:h*.685+arch+p.interiorY*h*.06}};

    const update=(time,dt)=>{const s=amount(time);particles.forEach(p=>{p.originX+=p.driftX*dt;p.originY+=p.driftY*dt;if(p.originY>h+18)p.originY=-18;if(p.originX<-18)p.originX=w+18;if(p.originX>w+18)p.originX=-18;let tx=p.originX,ty=p.originY;const off=p.depth===1?.08:p.depth===-1?-.08:0,local=clamp01(s+off);if(p.participates&&local>0){const t=p.interior?interiorTarget(p):domeTarget(p);tx=p.originX+(t.x-p.originX)*local;ty=p.originY+(t.y-p.originY)*local}if(pointer.active&&!snowMobile){const dx=tx-pointer.x,dy=ty-pointer.y,d=Math.hypot(dx,dy),r=120;if(d>0&&d<r){const f=Math.pow(1-d/r,2);tx+=(dx/d)*f*8;ty+=(dy/d)*f*6}}const spring=p.depth===1?.018:p.depth===-1?.009:.013;p.vx+=(tx-p.x)*spring;p.vy+=(ty-p.y)*spring;p.vx*=.92;p.vy*=.92;p.x+=p.vx*dt;p.y+=p.vy*dt})};
    const paint=(time)=>{ctx.clearRect(0,0,w,h);const s=amount(time);if(s>.62){const pts=particles.filter(p=>p.participates&&!p.interior).sort((a,b)=>a.domeT-b.domeT);ctx.save();ctx.lineWidth=.55;ctx.strokeStyle=`rgba(112,145,205,${.045*s})`;for(let i=0;i<pts.length-7;i+=8){const a=pts[i],b=pts[i+6];ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2,Math.min(a.y,b.y)-6,b.x,b.y);ctx.stroke()}ctx.restore()}particles.forEach(p=>{if(p.depth!==1)return;const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size*7);g.addColorStop(0,'rgba(255,255,255,.27)');g.addColorStop(.34,'rgba(147,178,224,.11)');g.addColorStop(1,'rgba(147,178,224,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,p.size*7,0,Math.PI*2);ctx.fill()});particles.forEach(p=>{ctx.globalAlpha=p.opacity;ctx.fillStyle=p.depth===1?'rgba(255,255,255,.96)':p.depth===0?'rgba(105,140,204,.72)':'rgba(78,98,144,.42)';ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1};
    const draw=(time)=>{const delta=Math.min(time-last,34);last=time;update(time,delta/16.667);paint(time);if(!reduceSnowMotion)requestAnimationFrame(draw)};
    if(!snowMobile){field.addEventListener('pointermove',e=>{const r=field.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top;pointer.active=true},{passive:true});field.addEventListener('pointerleave',()=>{pointer.active=false})}
    resize();window.addEventListener('resize',resize,{passive:true});if(reduceSnowMotion)paint(9000);else requestAnimationFrame(draw);
  };

  const createContributionNetwork = () => {
    const wrap=document.querySelector('[data-snow-contribution-network]');if(!wrap)return;const canvas=wrap.querySelector('canvas');if(!canvas)return;const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
    let w=1,h=1,dpr=1;const count=snowMobile?9:18;const lines=Array.from({length:count},(_,i)=>({phase:i/Math.max(1,count-1),sourceIndex:i%3,offset:Math.sin(i*2.11)*24,alpha:.105+(i%4)*.018}));
    const resize=()=>{const r=wrap.getBoundingClientRect();w=Math.max(1,Math.round(r.width));h=Math.max(1,Math.round(r.height));dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);canvas.style.width=`${w}px`;canvas.style.height=`${h}px`;ctx.setTransform(dpr,0,0,dpr,0,0)};
    const paint=(time)=>{ctx.clearRect(0,0,w,h);const sy=[h*.22,h*.5,h*.78];lines.forEach((line,i)=>{const source=sy[line.sourceIndex],wobble=reduceSnowMotion?0:Math.sin(time*.00042+line.phase*8.4)*7;ctx.beginPath();ctx.moveTo(0,source);ctx.bezierCurveTo(w*.18,source+line.offset,w*.34,h*(.5+(line.phase-.5)*.52)+wobble,w*.52,h*(.5+(line.phase-.5)*.34));ctx.bezierCurveTo(w*.69,h*(.5-(line.phase-.5)*.27)-wobble,w*.84,h*(.5+(line.phase-.5)*.12),w,h*.5);ctx.strokeStyle=`rgba(78,116,197,${line.alpha})`;ctx.lineWidth=i%5===0?.95:.72;ctx.stroke()});for(let i=0;i<32;i++){const t=i/31,x=w*(.25+t*.57),env=1-Math.abs(t-.5)*1.45,y=h*(.5+Math.sin(i*1.68+(reduceSnowMotion?0:time*.00036))*.18*Math.max(.25,env));ctx.fillStyle=i%6===0?'rgba(76,112,197,.56)':'rgba(112,141,200,.3)';ctx.beginPath();ctx.arc(x,y,i%6===0?2.05:1.2,0,Math.PI*2);ctx.fill()}};
    const draw=(time)=>{paint(time);if(!reduceSnowMotion)requestAnimationFrame(draw)};resize();window.addEventListener('resize',resize,{passive:true});if(reduceSnowMotion)paint(0);else requestAnimationFrame(draw);
  };

  createSnowHero();
  createContributionNetwork();

  const explore=document.querySelector('[data-snow-explore]');if(explore)explore.addEventListener('click',()=>{const role=document.querySelector('#snow-role');if(role)role.scrollIntoView({behavior:reduceSnowMotion?'auto':'smooth',block:'start'})});
  if(!snowGsapReady||reduceSnowMotion)return;

  const {gsap,ScrollTrigger}=window;gsap.registerPlugin(ScrollTrigger);
  const once=(tl,trigger,start='top 64%')=>{if(tl&&trigger)ScrollTrigger.create({trigger,start,once:true,onEnter:()=>tl.play(0)})};

  const rolePaths=gsap.utils.toArray('.snow-role-curve'),roleNodes=gsap.utils.toArray('.snow-role-node');rolePaths.forEach(path=>{const len=path.getTotalLength();gsap.set(path,{strokeDasharray:len,strokeDashoffset:len})});gsap.set(roleNodes,{autoAlpha:0,y:20,scale:.88});const roleTl=gsap.timeline({paused:true}).to(rolePaths,{strokeDashoffset:0,duration:1.45,stagger:.08,ease:'sine.inOut'}).to(roleNodes,{autoAlpha:1,y:0,scale:1,duration:.62,stagger:.14,ease:'power2.out'},.32);once(roleTl,document.querySelector('[data-snow-role-flow]'));

  const stages=gsap.utils.toArray('.snow-challenge-stage');gsap.set(stages,{autoAlpha:0,y:26});const challengeTl=gsap.timeline({paused:true}).to(stages,{autoAlpha:1,y:0,duration:.72,stagger:.16,ease:'power2.out'});once(challengeTl,document.querySelector('[data-snow-challenge-system]'));

  const inputs=gsap.utils.toArray('.snow-contribution-input'),network=document.querySelector('.snow-contribution-network'),finalExp=document.querySelector('.snow-final-experience');gsap.set(inputs,{autoAlpha:0,x:-20});if(network)gsap.set(network,{autoAlpha:0,scaleX:.72,transformOrigin:'left center'});if(finalExp)gsap.set(finalExp,{autoAlpha:0,scale:.84});const contributionTl=gsap.timeline({paused:true}).to(inputs,{autoAlpha:1,x:0,duration:.56,stagger:.13,ease:'power2.out'}).to(network,{autoAlpha:1,scaleX:1,duration:1.1,ease:'sine.inOut'},.38).to(finalExp,{autoAlpha:1,scale:1,duration:.72,ease:'power3.out'},1.05);once(contributionTl,document.querySelector('[data-snow-contribution-system]'));

  const main=document.querySelector('.snow-outcome-main'),detail=document.querySelector('.snow-outcome-detail');if(main)gsap.to(main,{clipPath:'inset(0% 0% 0% 0%)',scale:1,duration:1.45,ease:'power4.out',scrollTrigger:{trigger:main,start:'top 66%',once:true}});if(detail)gsap.to(detail,{autoAlpha:1,y:0,duration:.72,ease:'power2.out',scrollTrigger:{trigger:detail,start:'top 72%',once:true}});

  const sections=Array.from(document.querySelectorAll('[data-snow-section]')),links=Array.from(document.querySelectorAll('.snow-progress a'));sections.forEach((section,index)=>ScrollTrigger.create({trigger:section,start:'top center',end:'bottom center',onToggle:self=>{if(self.isActive)links.forEach((link,i)=>link.classList.toggle('is-active',i===index))}}));links.forEach(link=>link.addEventListener('click',e=>{const target=document.querySelector(link.getAttribute('href'));if(!target)return;e.preventDefault();target.scrollIntoView({behavior:'smooth',block:'start'})}));window.addEventListener('load',()=>ScrollTrigger.refresh(),{once:true});
};

const initialNavigationEntry = window.performance.getEntriesByType("navigation")[0];
if (initialNavigationEntry?.type === "back_forward") {
  restoreStableHistoryState();
}

setupCaseReveals();
setupCaseNavigation();
setupPageTransitions();
setupWorkSwitcher();
setupKineticCasePage();
setupSnowDomePage();

document.querySelectorAll("[data-back-top]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    if (body.classList.contains("case-page") || body.classList.contains("works-page")) {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      return;
    }
    showHome();
    window.history.pushState(null, "", "#home");
  });
});


/* Mobile refinements (2026-11): Creative Works on phones —
   one work per screen with snap scrolling, plus a floating 01 / 07 index. */
function renderMobileWorksList(container, works) {
  // Phone covers (vertical crop). Desktop keeps the original landscape covers.
  const MOBILE_WORK_COVERS = {
    reflection: { focus: "25% 50%" },
    "due-to": { image: SITE_ROOT + "assets/due-to/side-interaction.jpg" },
    "paper-cube": { image: SITE_ROOT + "assets/paper-cube/magnetic-blocks.jpg" },
    "me-we": { focus: "56% 50%" },
    seed: { focus: "55% 50%" },
    "soft-armor": { image: SITE_ROOT + "assets/holic/portrait-front.jpg" },
  };
  if (!container || container.querySelector(".works-mobile-list")) return;
  const pad = (n) => String(n).padStart(2, "0");
  const total = pad(works.length);

  const list = document.createElement("ol");
  list.className = "works-mobile-list";
  list.setAttribute("aria-label", "Creative works");
  const cards = works.map((work, index) => {
    const item = document.createElement("li");
    item.className = "works-mobile-card";
    item.id = `work-${work.id}`;
    item.innerHTML = `
      <a href="${work.href}">
        <figure><img alt="" decoding="async" /></figure>
        <div class="works-mobile-card__head">
          <span class="works-mobile-card__num">${pad(index + 1)} / ${total}</span>
          <h2></h2>
          <span class="works-mobile-card__view" aria-hidden="true">View →</span>
          <p></p>
        </div>
      </a>`;
    const img = item.querySelector("img");
    const mobile = MOBILE_WORK_COVERS[work.id] || {};
    img.src = mobile.image || work.image;
    if (mobile.focus) img.style.objectPosition = mobile.focus;
    img.alt = work.alt;
    img.loading = index < 2 ? "eager" : "lazy";
    item.querySelector("h2").textContent = work.title;
    item.querySelector("p").textContent = work.meta;
    list.append(item);
    return item;
  });
  const stage = container.querySelector(".work-stage");
  (stage || container.lastElementChild).after(list);

  const end = document.createElement("p");
  end.className = "works-mobile-end";
  end.innerHTML = '<a href="index.html#projects">← Back to Projects</a>';
  list.after(end);

  // First screen: size the first work so the second one peeks in by 20px, like all the others.
  const sizeFirstCard = () => {
    const first = cards[0];
    if (!first || !window.matchMedia("(max-width: 780px)").matches) return;
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;height:100svh;width:0";
    document.body.append(probe);
    const viewH = probe.offsetHeight || window.innerHeight;
    probe.remove();
    // Layout positions (offsetTop) ignore the page's entrance transform animation.
    const docTop = (el) => {
      let y = 0;
      for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
      return y;
    };
    first.style.height = "";
    const top = docTop(first);
    let height = Math.max(320, viewH - 20 - top);
    first.style.height = `${height}px`;
    // Correct for the second card's own top spacing so its image shows exactly 20px.
    const nextFigure = cards[1]?.querySelector("figure");
    if (nextFigure) {
      const peek = viewH - docTop(nextFigure);
      height = Math.max(320, height + (peek - 20));
      first.style.height = `${height}px`;
    }
  };
  requestAnimationFrame(sizeFirstCard);
  window.addEventListener("load", sizeFirstCard);
  window.addEventListener("resize", sizeFirstCard, { passive: true });

  const mq = window.matchMedia("(max-width: 780px)");
  if (!mq.matches) return;
  const root = document.documentElement;
  root.classList.add("works-snap");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) root.classList.add("works-snap-motion");

  // Floating index
  const index = document.createElement("nav");
  index.className = "works-mobile-index";
  index.setAttribute("aria-label", "Jump to a work");
  index.innerHTML = `
    <span class="works-mobile-index__label">Creative Works</span>
    <button class="works-mobile-index__toggle" type="button" aria-expanded="false" aria-controls="works-mobile-index-panel">
      <span data-index-current>01 / ${total}</span>
    </button>
    <ol class="works-mobile-index__panel" id="works-mobile-index-panel"></ol>`;
  const panel = index.querySelector(".works-mobile-index__panel");
  const toggle = index.querySelector(".works-mobile-index__toggle");
  const currentLabel = index.querySelector("[data-index-current]");
  const panelButtons = works.map((work, i) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `<span>${pad(i + 1)}</span>`;
    button.append(document.createTextNode(work.title));
    button.addEventListener("click", () => {
      setOpen(false);
      cards[i].scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });
    li.append(button);
    panel.append(li);
    return button;
  });
  document.body.append(index);

  const setOpen = (open) => {
    index.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(!index.classList.contains("is-open"));
  });
  document.addEventListener("click", (event) => {
    if (!index.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  // Start position (2026-11-30): iOS Safari could reopen this list at the work
  // seen on an earlier visit. A normal visit (e.g. Projects → Creative Works)
  // now always starts at 01; only Back/Forward returns to the last work viewed.
  const lastWorkKey = "works-mobile-last";
  const navType = window.performance?.getEntriesByType?.("navigation")[0]?.type;
  try { window.history.scrollRestoration = "manual"; } catch (error) {}
  let userMoved = false;
  ["touchstart", "wheel", "keydown"].forEach((type) =>
    window.addEventListener(type, () => { userMoved = true; }, { once: true, passive: true })
  );
  const takeFreshFlag = () => {
    let fresh = false;
    try {
      fresh = window.sessionStorage.getItem("works-fresh") === "1";
      window.sessionStorage.removeItem("works-fresh");
    } catch (error) {}
    return fresh;
  };
  const toFirstWork = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  const arrivedFresh = takeFreshFlag();
  const placeStart = () => {
    if (userMoved) return;
    let target = 0;
    if (!arrivedFresh && navType === "back_forward") {
      try { target = Number(window.sessionStorage.getItem(lastWorkKey)) || 0; } catch (error) {}
    }
    if (target > 0 && cards[target]) cards[target].scrollIntoView({ block: "center" });
    else toFirstWork();
  };
  // iOS Safari scrolls the list back to the last work by itself ~60ms after
  // load, after our scrollTo (seen with ?diag on a real iPhone, 2026-11-30).
  // For a short window, undo any scroll the visitor did not make, with snapping
  // paused so Safari cannot snap it back again.
  const holdAtFirstWork = (ms = 1600) => {
    const until = performance.now() + ms;
    root.style.scrollSnapType = "none";
    const release = () => {
      window.removeEventListener("scroll", guard);
      root.style.scrollSnapType = "";
    };
    let released = false;
    const guard = () => {
      if (released) return;
      if (userMoved || performance.now() > until) { released = true; release(); return; }
      if (window.scrollY > 2) toFirstWork();
    };
    const everyFrame = () => { guard(); if (!released) requestAnimationFrame(everyFrame); };
    window.addEventListener("scroll", guard, { passive: true });
    requestAnimationFrame(everyFrame);
    const poll = window.setInterval(() => { guard(); if (released) window.clearInterval(poll); }, 100);
    window.setTimeout(() => {
      if (!released && !userMoved && window.scrollY > 2) toFirstWork();
      guard();
      if (!released) { released = true; release(); }
    }, ms + 20);
  };
  const startsAtFirstWork = arrivedFresh || navType !== "back_forward";
  if (startsAtFirstWork) holdAtFirstWork();
  requestAnimationFrame(placeStart);
  window.addEventListener("load", placeStart, { once: true });
  // iOS Safari may show the list straight from its page cache (no reload, old
  // scroll position). If we got here through a link, go back to 01 anyway.
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted || !takeFreshFlag()) return;
    userMoved = false;
    ["touchstart", "wheel", "keydown"].forEach((type) =>
      window.addEventListener(type, () => { userMoved = true; }, { once: true, passive: true })
    );
    toFirstWork();
    holdAtFirstWork();
  });

  // Track the work in view
  const setActive = (i) => {
    try { window.sessionStorage.setItem(lastWorkKey, String(i)); } catch (error) {}
    cards.forEach((card, n) => card.classList.toggle("is-active", n === i));
    panelButtons.forEach((button, n) => button.classList.toggle("is-current", n === i));
    currentLabel.textContent = `${pad(i + 1)} / ${total}`;
  };
  if (!("IntersectionObserver" in window)) {
    cards.forEach((card) => card.classList.add("is-active"));
    index.classList.add("is-visible");
    return;
  }
  const ratios = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => ratios.set(entry.target, entry.intersectionRatio));
      let best = -1;
      let bestRatio = 0;
      cards.forEach((card, i) => {
        const r = ratios.get(card) || 0;
        if (r > bestRatio) {
          bestRatio = r;
          best = i;
        }
      });
      if (best >= 0 && bestRatio > 0.45) setActive(best);
      lastBestRatio = bestRatio;
      updateIndexVisibility();
    },
    { threshold: [0, 0.2, 0.45, 0.6, 0.8, 1] }
  );
  let lastBestRatio = 0;
  // Hidden on the very first screen (it would cover the first title), shown once scrolling starts.
  const updateIndexVisibility = () => {
    // Top bar appears once the page navigation has scrolled away.
    const show = window.scrollY > 70 || index.classList.contains("is-open");
    index.classList.toggle("is-visible", show);
  };
  window.addEventListener("scroll", updateIndexVisibility, { passive: true });
  cards.forEach((card) => observer.observe(card));
}

/* Kinetic Installation — phone layout + scroll motion (2026-11). */
function setupKineticMobile() {
  const page = document.querySelector("[data-kinetic-case-page]");
  const snowPage = document.querySelector("[data-snow-page]");
  const mq = window.matchMedia("(max-width: 780px)");

  // These pages choose desktop or phone mode once at load. If the window is
  // resized across the breakpoint (e.g. Safari Responsive Design Mode), reload
  // so the correct mode is used instead of a broken mix of both.
  if (page || snowPage || document.querySelector(".home-surface") || document.querySelector("[data-work-switcher]")) {
    const loadedNarrow = mq.matches;
    const loadedAt = performance.now();
    let reloadTimer = 0;
    mq.addEventListener?.("change", () => {
      window.clearTimeout(reloadTimer);
      reloadTimer = window.setTimeout(() => {
        // Only when the width really settled on the other side, never right after load,
        // and never twice in a row (prevents reload loops).
        if (mq.matches === loadedNarrow || performance.now() - loadedAt < 2000) return;
        let last = 0;
        try { last = Number(sessionStorage.getItem("bp-reload-at")) || 0; } catch (e) {}
        if (Date.now() - last < 8000) return;
        try { sessionStorage.setItem("bp-reload-at", String(Date.now())); } catch (e) {}
        window.location.reload();
      }, 500);
    });
  }

  if (!page || !mq.matches) return;
  document.body.classList.add("kinetic-m");

  // My Role on phones (2026-11-29): name and description share one row, so the
  // desktop line breaks inside each description become plain spaces.
  page.querySelectorAll(".kinetic-case-role-node small br").forEach((br) => br.replaceWith(" "));

  page.querySelectorAll(".kinetic-case-outcome-field span").forEach((span, index) => {
    span.style.setProperty("--n", index);
  });
  page.querySelectorAll(".kinetic-case-role-node, .kinetic-case-steps article").forEach((item) => {
    item.style.setProperty("--i", Array.prototype.indexOf.call(item.parentElement.children, item) - (item.matches(".kinetic-case-role-node") ? 1 : 0));
  });

  const network = page.querySelector("[data-kinetic-case-network]");
  const alignNetworkLines = () => {
    if (!network) return;
    const nodes = Array.from(network.querySelectorAll(".kinetic-case-network-node"));
    const lines = Array.from(network.querySelectorAll(".kinetic-case-network-line"));
    const W = network.clientWidth;
    const H = network.clientHeight;
    if (!nodes.length || !W || !H) return;
    const centre = (node) => {
      const size = parseFloat(node.style.getPropertyValue("--size")) || 4;
      return {
        x: (parseFloat(node.style.getPropertyValue("--x")) / 100) * W + size / 2,
        y: (parseFloat(node.style.getPropertyValue("--y")) / 100) * H + size / 2,
      };
    };
    lines.forEach((line, index) => {
      const from = centre(nodes[index]);
      const to = centre(nodes[(index * 7 + 19) % nodes.length]);
      line.style.setProperty("--x", `${from.x.toFixed(1)}px`);
      line.style.setProperty("--y", `${from.y.toFixed(1)}px`);
      line.style.setProperty("--w", `${Math.hypot(to.x - from.x, to.y - from.y).toFixed(1)}px`);
      line.style.setProperty("--r", `${Math.atan2(to.y - from.y, to.x - from.x)}rad`);
    });
  };
  alignNetworkLines();
  window.addEventListener("resize", alignNetworkLines, { passive: true });

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;

  const playNetwork = () => {
    if (!network) return;
    const nodes = Array.from(network.querySelectorAll(".kinetic-case-network-node"));
    const lines = Array.from(network.querySelectorAll(".kinetic-case-network-line"));
    const ease = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
    const start = performance.now();
    const tick = (now) => {
      const t = (now - start) / 1000;
      nodes.forEach((node, i) => {
        const p = ease((t - (i / nodes.length) * 1.1) / 0.5);
        node.style.setProperty("--node-opacity", (0.72 * p).toFixed(3));
        node.style.setProperty("--node-scale", (0.3 + 0.7 * p).toFixed(3));
      });
      lines.forEach((line, i) => {
        const p = ease((t - 0.9 - (i / lines.length) * 1.1) / 0.7);
        line.style.setProperty("--line-opacity", (0.48 * p).toFixed(3));
        line.style.setProperty("--line-scale", p.toFixed(3));
      });
      if (t < 3) requestAnimationFrame(tick);
    };
    nodes.forEach((n) => n.style.setProperty("--node-opacity", "0"));
    lines.forEach((l) => { l.style.setProperty("--line-opacity", "0"); l.style.setProperty("--line-scale", "0"); });
    requestAnimationFrame(tick);
  };
  if (network) {
    network.querySelectorAll(".kinetic-case-network-node").forEach((n) => n.style.setProperty("--node-opacity", "0"));
    network.querySelectorAll(".kinetic-case-network-line").forEach((l) => l.style.setProperty("--line-opacity", "0"));
  }

  const fadeGroups = [
    ".kinetic-case-letter-grid",
    ".kinetic-case-intro-copy",
    ".kinetic-case-intro-meta",
    ".kinetic-case-role-heading",
    ".kinetic-case-body-copy",
    ".kinetic-case-challenge-copy > :not(.kinetic-case-challenge-focus)",
    ".kinetic-case-challenge-focus > span",
    ".kinetic-case-challenge .kinetic-case-handnote",
    ".kinetic-case-contribution-head",
    ".kinetic-case-handnote--second",
    ".kinetic-case-outcome-copy",
    ".kinetic-case-outcome-ending",
    ".kinetic-case-info > *",
  ];
  const targets = [];
  fadeGroups.forEach((selector) => {
    page.querySelectorAll(selector).forEach((el, index) => {
      el.setAttribute("data-m", "");
      el.style.setProperty("--i", Math.min(index, 6));
      targets.push(el);
    });
  });
  page.querySelectorAll(".kinetic-case-role-network, .kinetic-case-steps").forEach((el) => {
    el.setAttribute("data-m-line", "");
    targets.push(el);
  });
  if (network) targets.push(network);
  const outcome = page.querySelector(".kinetic-case-outcome-field");
  if (outcome) {
    outcome.setAttribute("data-m-outcome", "");
    outcome.setAttribute("data-m-line", "");
    targets.push(outcome);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("m-in");
        if (entry.target === network) playNetwork();
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
  );
  requestAnimationFrame(() => targets.forEach((el) => observer.observe(el)));
}

setupKineticMobile();


/* Headroom navigation (2026-11): hide the top bar while scrolling down,
   bring it back (with a soft background) as soon as the visitor scrolls up. */
function setupHeadroom() {
  const topline = document.querySelector(".topline");
  const scrollable = document.querySelector(".case-shell, .kinetic-case-shell, [data-snow-page], .works-shell, .professional-index-shell");
  if (!topline || !scrollable) return;
  const b = document.body;
  b.classList.add("has-headroom");
  let lastY = window.scrollY;
  let minSincePin = 0;
  let ticking = false;
  const menuOpen = () => document.querySelector(".artwork-menu.is-open, .works-mobile-index.is-open");
  const pin = () => {
    if (window.scrollY < 40) return;
    if (!b.classList.contains("headroom-pinned")) minSincePin = window.scrollY;
    minSincePin = Math.min(minSincePin, window.scrollY);
    b.classList.remove("headroom-hidden");
    b.classList.add("headroom-pinned");
  };
  // Snap-scrolling pages bounce back after a small gesture; only hide after a real move down.
  const hideDistance = () => (document.documentElement.classList.contains("works-snap") ? window.innerHeight * 0.6 : 60);
  const update = () => {
    ticking = false;
    const y = Math.max(0, window.scrollY);
    const delta = y - lastY;
    if (y < 40) {
      b.classList.remove("headroom-hidden", "headroom-pinned");
    } else if (delta < -6) {
      pin();
    } else if (delta > 6 && !menuOpen()) {
      // Hide only after a real move down (ignores the small bounce back of snap scrolling).
      if (!b.classList.contains("headroom-pinned") || y - minSincePin > hideDistance()) {
        b.classList.add("headroom-hidden");
        b.classList.remove("headroom-pinned");
      }
    } else if (Math.abs(delta) <= 6) {
      return;
    }
    lastY = y;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  // An upward gesture shows the bar even when the page itself does not move
  // (e.g. snap scrolling settles back on the same work).
  window.addEventListener("wheel", (event) => { if (event.deltaY < -4) pin(); }, { passive: true });
  let touchY = null;
  window.addEventListener("touchstart", (event) => { touchY = event.touches[0]?.clientY ?? null; }, { passive: true });
  window.addEventListener("touchmove", (event) => {
    const y = event.touches[0]?.clientY;
    if (touchY !== null && y - touchY > 10) {
      pin();
      touchY = y;
    }
  }, { passive: true });
  topline.addEventListener("focusin", () => b.classList.remove("headroom-hidden"));
}

setupHeadroom();


/* End of a case page (2026-11): a way back, and the next work. */
function setupCaseEndNav() {
  const file = window.location.pathname.split("/").pop() || "";
  const creative = [
    ["project-display.html", workName("Rite of Rain"), "rite-of-rain"],
    ["project-reflection.html", "Reflection", "reflection"],
    ["project-due-to.html", "DUE TO", "due-to"],
    ["project-paper-cube.html", "Paper Cube", "paper-cube"],
    ["project-me-we.html", "ME&WE", "me-we"],
    ["project-seed.html", "SEED", "seed"],
    ["project-holic.html", "Soft Armor", "soft-armor"],
  ];
  const footer = document.querySelector("body > .site-footer");
  if (!footer || document.querySelector(".case-end-nav")) return;

  let back = null;
  let next = null;
  const index = creative.findIndex(([href]) => href === file);
  if (index >= 0) {
    back = { href: `personal-works.html?work=${creative[index][2]}`, label: "Creative Works" };
    const n = creative[(index + 1) % creative.length];
    next = { href: n[0], label: n[1] };
  } else if (file === "project-observed.html") {
    back = { href: "personal-works.html", label: "Creative Works" };
  } else if (file === "project-kinetic-installation.html" || file === "project-snow-dome.html") {
    back = { href: "professional-experience.html", label: "Professional Experience" };
  }
  if (!back) return;

  const nav = document.createElement("nav");
  nav.className = "case-end-nav";
  nav.setAttribute("aria-label", "Continue");
  nav.innerHTML = `
    <a class="case-end-nav__back" href="${back.href}">
      <small>Back to</small>
      <span><i aria-hidden="true">←</i> ${back.label}</span>
    </a>
    ${next ? `<a class="case-end-nav__next" href="${next.href}">
      <small>Next work</small>
      <span>${next.label.replace(/&/g, "&amp;")} <i aria-hidden="true">→</i></span>
    </a>` : ""}`;
  footer.before(nav);
}

setupCaseEndNav();


/* Home › About (2026-11): the About text scrolls inside its own panel; once it
   scrolls under the navigation, give the navigation its glass background. */
function setupAboutNavGlass() {
  const about = document.querySelector(".about-view");
  if (!about) return;
  const b = document.body;
  const update = () => {
    const on = b.classList.contains("is-about") && about.scrollTop > 24;
    b.classList.toggle("has-headroom", on);
    b.classList.toggle("headroom-pinned", on);
  };
  about.addEventListener("scroll", update, { passive: true });
  window.addEventListener("hashchange", update);
  new MutationObserver(update).observe(b, { attributes: true, attributeFilter: ["class"] });
}

setupAboutNavGlass();

/* About (desktop, two columns): add just enough space at the bottom so that,
   scrolled all the way down, the portrait sits on the centre of the screen
   (Raye, 2026-11-30). Recomputed on resize; phones / stacked layout untouched. */
(function setupAboutEndSpace() {
  const view = document.querySelector(".about-view");
  const photo = document.querySelector(".about-image");
  if (!view || !photo) return;
  const wide = window.matchMedia("(min-width: 1025px)");
  const fit = () => {
    view.style.paddingBottom = "";
    if (!wide.matches) return;
    const base = parseFloat(getComputedStyle(view).paddingBottom) || 0;
    const viewRect = view.getBoundingClientRect();
    const photoRect = photo.getBoundingClientRect();
    const photoCentre = photoRect.top - viewRect.top + view.scrollTop + photoRect.height / 2;
    const extra = photoCentre + view.clientHeight / 2 - view.scrollHeight;
    if (extra > 0) view.style.paddingBottom = `${Math.ceil(base + extra)}px`;
  };
  fit();
  window.addEventListener("load", fit);
  window.addEventListener("resize", fit, { passive: true });
  wide.addEventListener?.("change", fit);
})();

/* Snow Dome · The Outcome (2026-11-30): abstract dome instead of photos.
   The dome outline draws itself when it scrolls into view, the miniature city
   appears, small lights twinkle and snow drifts inside. Pauses off-screen. */
(function setupSnowOutcomeVisual() {
  const wrap = document.querySelector("[data-snow-outcome-visual]");
  const canvas = wrap && wrap.querySelector("canvas");
  const ctx = canvas && canvas.getContext("2d");
  if (!ctx) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seed = (n) => { const v = Math.sin(n * 91.345) * 47453.5453; return v - Math.floor(v); };
  let w = 0, h = 0, dpr = 1, start = 0, visible = false, raf = 0, last = 0;
  let flakes = [], lights = [], buildings = [];

  const layout = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = w / 2, ground = h * 0.84, R = Math.min(w * 0.36, h * 0.74);
    // miniature city: a row of small houses and towers under the dome
    buildings = [];
    const count = 15;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = cx - R * 0.78 + t * R * 1.56;
      const edge = 1 - Math.pow(Math.abs(t - 0.5) * 2, 2); // taller toward the centre
      const bw = R * (0.055 + seed(i) * 0.04);
      const bh = R * (0.07 + edge * 0.22 + seed(i + 7) * 0.08);
      buildings.push({ x, bw, bh, roof: seed(i + 3) > 0.45 });
    }
    lights = Array.from({ length: 34 }, (_, i) => {
      const b = buildings[i % buildings.length];
      return {
        x: b.x + (seed(i + 11) - 0.5) * b.bw * 0.8,
        y: ground - seed(i + 13) * b.bh * 0.9 - 3,
        phase: seed(i + 17) * Math.PI * 2,
        speed: 0.6 + seed(i + 19) * 1.2,
      };
    });
    flakes = Array.from({ length: 90 }, (_, i) => ({
      a: seed(i + 31) * Math.PI,            // angle inside the half-disc
      d: Math.sqrt(seed(i + 37)) * 0.96,    // distance from centre (0–1 of radius)
      size: 0.8 + seed(i + 41) * 1.8,
      fall: 0.012 + seed(i + 43) * 0.03,
      sway: seed(i + 47) * Math.PI * 2,
    }));
    return { cx, ground, R };
  };
  let geo = layout();

  const ease = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

  const draw = (now) => {
    const t = reduce ? 10 : (now - start) / 1000;
    const { cx, ground, R } = geo;
    ctx.clearRect(0, 0, w, h);

    // ground line
    ctx.strokeStyle = "rgba(31, 28, 25, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - R * 1.25, ground + 0.5);
    ctx.lineTo(cx + R * 1.25, ground + 0.5);
    ctx.stroke();

    // dome outline draws from both feet to the top
    const pd = ease(t / 1.6);
    ctx.strokeStyle = "rgba(85, 121, 194, 0.42)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, ground, R, Math.PI, Math.PI + (Math.PI / 2) * pd);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, ground, R, 0, -(Math.PI / 2) * pd, true);
    ctx.stroke();
    // a faint inner reflection arc
    ctx.strokeStyle = `rgba(85, 121, 194, ${0.12 * pd})`;
    ctx.beginPath();
    ctx.arc(cx, ground, R * 0.92, Math.PI * 1.12, Math.PI * 1.42);
    ctx.stroke();

    // miniature city fades in
    const pc = ease((t - 1.0) / 1.2);
    if (pc > 0) {
      ctx.strokeStyle = `rgba(31, 28, 25, ${0.28 * pc})`;
      ctx.lineWidth = 0.9;
      buildings.forEach((b) => {
        const x0 = b.x - b.bw / 2, x1 = b.x + b.bw / 2, top = ground - b.bh;
        ctx.beginPath();
        ctx.moveTo(x0, ground);
        ctx.lineTo(x0, top);
        if (b.roof) ctx.lineTo(b.x, top - b.bw * 0.55);
        ctx.lineTo(x1, top);
        ctx.lineTo(x1, ground);
        ctx.stroke();
      });
    }

    // lights twinkle
    const pl = ease((t - 1.8) / 1.0);
    if (pl > 0) {
      lights.forEach((l) => {
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * l.speed + l.phase));
        const a = pl * tw;
        const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, 7);
        g.addColorStop(0, `rgba(92, 132, 210, ${0.35 * a})`);
        g.addColorStop(1, "rgba(92, 132, 210, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(l.x - 7, l.y - 7, 14, 14);
        ctx.fillStyle = `rgba(63, 105, 190, ${0.85 * a})`;
        ctx.beginPath();
        ctx.arc(l.x, l.y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // snow drifting inside the dome
    const ps = ease((t - 2.2) / 1.4);
    if (ps > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, ground, R - 2, Math.PI, 0);
      ctx.closePath();
      ctx.clip();
      flakes.forEach((f, i) => {
        const fallY = ((t * f.fall + seed(i + 53)) % 1);           // 0 top → 1 ground
        const x = cx + Math.cos(f.a) * R * f.d + Math.sin(t * 0.6 + f.sway) * 6;
        const y = ground - R * (1 - fallY) * 0.98;
        ctx.fillStyle = `rgba(150, 178, 228, ${0.55 * ps})`;
        ctx.beginPath();
        ctx.arc(x, y, f.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
  };

  const loop = (now) => {
    if (!visible) { raf = 0; return; }
    if (now - last > 30) { draw(now); last = now; }   // ~30 fps is plenty for drifting snow
    raf = requestAnimationFrame(loop);
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      visible = e.isIntersecting;
      if (visible && !start) start = performance.now();
      if (visible && !raf && !reduce) raf = requestAnimationFrame(loop);
      if (visible && reduce) draw(performance.now());
    });
  }, { threshold: 0.2 });
  io.observe(canvas);

  window.addEventListener("resize", () => { geo = layout(); draw(performance.now()); }, { passive: true });
  draw(performance.now());
})();

/* Language switch: keep the current view (#about, #contact…) when changing language. 2026-11-30 */
(function setupLangSwitch() {
  // capture phase: runs before the page-transition click handler reads the href
  document.addEventListener("click", (event) => {
    const link = event.target.closest(".lang-switch a");
    if (!link) return;
    const hash = window.location.hash;
    const href = link.getAttribute("href").split("#")[0];
    link.setAttribute("href", hash && hash !== "#home" ? href + hash : href);
  }, true);
})();

/* Process sections with one photo (ME&WE, Observed.): on desktop the photo's right edge
   lines up with the right edge of the Concept text just above it. 2026-11-30 (Raye) */
(function alignSingleProcessPhoto() {
  const group = document.querySelector(".case-process-images--single");
  const text = document.querySelector("#concept .case-text-block");
  if (!group || !text) return;
  const align = () => {
    group.style.marginRight = "";
    if (window.innerWidth < 1025) return;
    const gap = Math.round(group.getBoundingClientRect().right - text.getBoundingClientRect().right);
    if (gap > 0) group.style.marginRight = gap + "px";
  };
  align();
  window.addEventListener("load", align);
  window.addEventListener("resize", align, { passive: true });
})();
