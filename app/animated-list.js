window.initAnimatedList = function initAnimatedList(viewport, options = {}) {
  if (!viewport) return null;

  const config = {
    animation: "pop", 
    stagger: 0.045,
    fadeSize: 44,
    showGradients: true,
    selectOnHover: true,
    enableArrowNavigation: true,
    loop: false,
    ...options,
  };

  const HIDDEN = {
    pop: {
      above: "translate3d(0, -10px, 0) scale(0.92)",
      below: "translate3d(0, 10px, 0) scale(0.92)",
    },
    slide: {
      above: "translate3d(0, -22px, 0) scale(0.98)",
      below: "translate3d(0, 22px, 0) scale(0.98)",
    },
    fade: { above: "translate3d(0, -4px, 0)", below: "translate3d(0, 4px, 0)" },
  };

  const SPRING =
    "linear(0, 0.0603, 0.2033, 0.3821, 0.5633, 0.7258, 0.8584, 0.9574, 1.0242, 1.0634, 1.0809, 1.0828, 1.0747, 1.0613, 1.046, 1.0313, 1.0186, 1.0085, 1.0012, 0.9965, 0.994, 0.9931, 0.9933, 0.9941, 0.9953, 0.9966, 0.9978, 0.9988, 1)";

  const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const FADE_MASK = (() => {
    const steps = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1];
    const top = steps.map(
      (t) =>
        `rgba(0,0,0,${smootherstep(t).toFixed(3)}) calc(var(--al-fade-top) * ${t})`,
    );
    const bottom = [...steps]
      .reverse()
      .map(
        (t) =>
          `rgba(0,0,0,${smootherstep(t).toFixed(3)}) calc(100% - var(--al-fade-bottom) * ${t})`,
      );
    return `linear-gradient(to bottom, ${[...top, ...bottom].join(", ")})`;
  })();

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mode =
    config.animation === "none" ? "none" : reduced ? "fade" : config.animation;
  const springEase = CSS.supports?.(
    "transition-timing-function",
    "linear(0, 1)",
  )
    ? SPRING
    : "cubic-bezier(0.34, 1.4, 0.64, 1)";
  const transition = `transform 580ms ${springEase}, opacity 280ms cubic-bezier(0.22, 1, 0.36, 1), background-color 140ms ease`;

  viewport.classList.add("al-viewport");
  if (config.showGradients) {
    viewport.style.maskImage = FADE_MASK;
    viewport.style.webkitMaskImage = FADE_MASK;
  }

  // Sliding spring indicator ring
  let indicator = viewport.querySelector(".al-indicator");
  if (!indicator) {
    indicator = document.createElement("span");
    indicator.className = "al-indicator";
    indicator.setAttribute("aria-hidden", "true");
    indicator.innerHTML = '<span class="al-ring"></span>';
    viewport.appendChild(indicator);
  }
  const ring = indicator.querySelector(".al-ring");

  let items = [];
  let selected = -1;
  let raf = 0;
  let last = 0;
  let engaged = false;
  const motion = { y: 0, h: 0, vy: 0, vh: 0, ty: 0, th: 0, ready: false };

  const write = () => {
    indicator.style.transform = `translate3d(0, ${motion.y.toFixed(2)}px, 0)`;
    indicator.style.height = `${motion.h.toFixed(2)}px`;
  };

  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const omega = 30;
    const zeta = 0.78;
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      motion.vy +=
        (omega * omega * (motion.ty - motion.y) -
          2 * zeta * omega * motion.vy) *
        h;
      motion.vh +=
        (omega * omega * (motion.th - motion.h) -
          2 * zeta * omega * motion.vh) *
        h;
      motion.y += motion.vy * h;
      motion.h += motion.vh * h;
    }
    const moving =
      Math.abs(motion.ty - motion.y) > 0.05 ||
      Math.abs(motion.th - motion.h) > 0.05 ||
      Math.abs(motion.vy) + Math.abs(motion.vh) > 0.5;
    if (!moving) {
      motion.y = motion.ty;
      motion.h = motion.th;
      motion.vy = motion.vh = 0;
    }
    write();
    if (moving) raf = requestAnimationFrame(frame);
  };

  const place = (snap = false) => {
    const el = items[selected];
    if (!el) {
      indicator.style.opacity = "0";
      motion.ready = false;
      return;
    }
    indicator.style.opacity = "1";
    motion.ty = el.offsetTop;
    motion.th = el.offsetHeight;
    if (snap || reduced || !motion.ready) {
      motion.y = motion.ty;
      motion.h = motion.th;
      motion.vy = motion.vh = 0;
      motion.ready = true;
      write();
      return;
    }
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  const select = (index, scrollIntoView = false) => {
    items.forEach((el, i) => {
      if (i === index) el.setAttribute("data-selected", "");
      else el.removeAttribute("data-selected");
    });
    selected = index;
    place(false);
    if (scrollIntoView && items[selected]) {
      items[selected].scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  };

  const updateFades = () => {
    if (!config.showGradients) return;
    const span = Math.max(1, config.fadeSize);
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const top = Math.min(span, Math.max(0, scrollTop));
    const bottom = Math.min(
      span,
      Math.max(0, scrollHeight - clientHeight - scrollTop),
    );
    viewport.style.setProperty("--al-fade-top", `${top.toFixed(1)}px`);
    viewport.style.setProperty("--al-fade-bottom", `${bottom.toFixed(1)}px`);
  };

  const refresh = () => {
    if (!indicator.parentNode) viewport.appendChild(indicator);
    items = Array.from(viewport.querySelectorAll(".row"));

    items.forEach((el, i) => {
      el.dataset.index = i;
      if (mode !== "none" && !el.dataset.alReady) {
        el.dataset.alReady = "1";
        el.style.transition = "none";
        el.style.transform = HIDDEN[mode].below;
        el.style.opacity = "0";
        void el.offsetHeight;
        const delay = (i * config.stagger).toFixed(3);
        el.style.transition = transition;
        el.style.transitionDelay = `${delay}s, ${delay}s, 0s`;
        el.style.transform = "";
        el.style.opacity = "";
      }
    });

    if (selected >= items.length) selected = items.length - 1;
    place(true);
    updateFades();
    ring.style.opacity = items.length ? "1" : "0";
  };

  viewport.addEventListener("pointerenter", () => (engaged = true));
  viewport.addEventListener("pointerleave", () => {
    engaged = false;
    select(-1);
  });

  if (config.selectOnHover) {
    viewport.addEventListener("pointerover", (e) => {
      const row = e.target.closest(".row");
      if (!row || !viewport.contains(row)) return;
      const idx = items.indexOf(row);
      if (idx !== -1 && idx !== selected) select(idx);
    });
  }

  viewport.addEventListener("scroll", updateFades, { passive: true });

  if (config.enableArrowNavigation) {
    window.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (!engaged && document.activeElement !== viewport) return;
      if (!items.length) return;
      let next = null;
      if (e.key === "ArrowDown") next = selected < 0 ? 0 : selected + 1;
      else if (e.key === "ArrowUp")
        next = selected < 0 ? items.length - 1 : selected - 1;
      if (next === null) return;
      e.preventDefault();
      next = config.loop
        ? (next + items.length) % items.length
        : Math.min(items.length - 1, Math.max(0, next));
      select(next, true);
    });
  }

  refresh();
  return { refresh, select, updateFades };
};
