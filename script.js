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
const mobileWorkMode = window.matchMedia("(max-width: 1024px), (hover: none) and (pointer: coarse)").matches;

let targetX = 0;
let targetY = 0;
let currentX = 0;
let currentY = 0;
let movingTimer = 0;
let lastTrailTime = 0;
let mixTrails = [];
let lastPointerX = window.innerWidth * 0.5;
let lastPointerY = window.innerHeight * 0.5;

const updateLookTarget = (event) => {
  if (reduceMotion) return;
  if (touchVisualMode && event.pointerType && event.pointerType !== "mouse") return;

  const x = event.clientX / window.innerWidth - 0.5;
  const y = event.clientY / window.innerHeight - 0.5;
  targetX = x;
  targetY = y;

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

  const colors = [
    [91, 197, 230],
    [236, 170, 215],
    [248, 205, 165],
  ];

  const resize = () => {
    ratio = Math.min(window.devicePixelRatio || 1, 2);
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
      const mobileBoost = touchVisualMode ? 1.58 : 1;
      const x = width * blob.x + Math.sin(time * 0.00086 + blob.phase) * width * (touchVisualMode ? 0.18 : 0.075);
      const y = height * blob.y + Math.cos(time * 0.00074 + blob.phase) * height * (touchVisualMode ? 0.16 : 0.075);
      const radius = Math.min(width, height) * (blob.r + Math.sin(time * 0.00072 + blob.phase) * (touchVisualMode ? 0.075 : 0.035));
      drawGradientBlob(x, y, radius, blob.color, 0.26 * mobileBoost);
    });

    if (touchVisualMode && time - lastAutoTrailTime > 400) {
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
      const alpha = (touchVisualMode ? 0.62 : 0.3) * easeOut;
      drawGradientWake(trail, colors[trail.colorIndex], alpha, touchVisualMode ? 1.42 : 1);
      drawGradientBlob(
        trail.x + Math.cos(trail.angle + Math.PI * 0.55) * radius * 0.18,
        trail.y + Math.sin(trail.angle + Math.PI * 0.55) * radius * 0.18,
        radius * 0.62,
        colors[(trail.colorIndex + 1) % colors.length],
        alpha * (touchVisualMode ? 1 : 0.68)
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
  if (touchVisualMode && homeSurface && !reduceMotion) {
    const time = performance.now();
    targetX = Math.sin(time * 0.00068) * 0.42 + Math.sin(time * 0.00031 + 1.4) * 0.2;
    targetY = Math.cos(time * 0.00058 + 0.7) * 0.34 + Math.sin(time * 0.00036) * 0.15;
  }

  const speed = touchVisualMode ? 0.072 : (body.classList.contains("is-moving") ? 0.095 : 0.035);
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

const openProjects = (event) => {
  if (event) event.preventDefault();
  body.classList.remove("is-about", "is-contact");
  body.classList.add("is-projects");
  window.history.replaceState(null, "", "#projects");
};

const closeProjects = () => {
  body.classList.remove("is-projects");
  body.classList.remove("is-about", "is-contact");
  window.history.replaceState(null, "", "#home");
};

const showAbout = () => {
  body.classList.remove("is-projects", "is-projects-entry", "is-contact");
  body.classList.add("is-about");
};

const showContact = () => {
  body.classList.remove("is-projects", "is-projects-entry", "is-about");
  body.classList.add("is-contact");
};

const showHome = () => {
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
  if (body.classList.contains("is-entering")) {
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

      const href = link.getAttribute("href");
      if (!href) return;

      const destination = new URL(href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (destination.href === window.location.href) return;

      if (destination.pathname === window.location.pathname && destination.hash) {
        event.preventDefault();
        window.history.replaceState(null, "", destination.hash);
        window.dispatchEvent(new Event("hashchange"));
        return;
      }

      event.preventDefault();
      body.classList.add("is-page-exiting");
      window.setTimeout(() => {
        window.location.href = destination.href;
      }, reduceMotion ? 0 : 460);
    });
  });
};

const setupWorkSwitcher = () => {
  if (!workSwitcher) return;

  const works = [
    {
      id: "rite-of-rain",
      title: "Rite of Rain",
      meta: "2025 - kinetic installation / rain-making apparatus",
      image: "assets/rite-of-rain/cover.jpg",
      href: "project-display.html",
      alt: "Rite of Rain installation with rain-like glass beads and cast hands inside an acrylic display case.",
    },
    {
      id: "reflection",
      title: "Reflection",
      meta: "2024 - performance installation / frame / transparency",
      image: "assets/reflection/cover1.jpg",
      href: "project-reflection.html",
      alt: "Reflection installation with projected image, viewer silhouette and translucent colored frames in space.",
    },
    {
      id: "due-to",
      title: "DUE TO",
      meta: "2024 - collaborative installation / influence / relation",
      image: "assets/due-to/surface-view.jpg",
      href: "project-due-to.html",
      alt: "Blue translucent forms arranged across the top and underside of the DUE TO installation.",
    },
    {
      id: "paper-cube",
      title: "Paper Cube",
      meta: "2021 - product design / paper / modular play",
      image: "assets/paper-cube/hero.jpg",
      href: "project-paper-cube.html",
      alt: "Paper Cube modules arranged into small standing forms on a white background.",
    },
    {
      id: "me-we",
      title: "ME&WE",
      meta: "2023 - collaborative performance / self and others",
      image: "assets/me-we/cover.jpg",
      href: "project-me-we.html",
      alt: "ME&WE performer wearing mirrored and sensory-organ stickers during the participatory performance.",
    },
    {
      id: "soft-armor",
      title: "Soft Armor",
      meta: "2023 - wearable object / soft protection / HOLIC",
      image: "assets/holic/cover.jpg",
      href: "project-holic.html",
      alt: "Soft Armor wearable object covering the face and head in pale pink and blue textures.",
    },
  ];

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

setupCaseReveals();
setupCaseNavigation();
setupPageTransitions();
setupWorkSwitcher();

document.querySelectorAll("[data-back-top]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    if (body.classList.contains("case-page") || body.classList.contains("works-page")) {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      return;
    }
    showHome();
    window.history.replaceState(null, "", "#home");
  });
});
