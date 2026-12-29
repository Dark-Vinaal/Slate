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
    onShred: null,
    onReorder: null,
    ...options,
  };

  const HIDDEN = {
    pop: {
      above: "translate3d(0, -12px, 0) scale(0.8)",
      below: "translate3d(0, 12px, 0) scale(0.8)",
    },
    slide: {
      above: "translate3d(0, -28px, 0) scale(0.98)",
      below: "translate3d(0, 28px, 0) scale(0.98)",
    },
    fade: {
      above: "translate3d(0, -4px, 0)",
      below: "translate3d(0, 4px, 0)",
    },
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
    config.animation === "none" || !HIDDEN[config.animation]
      ? "none"
      : reduced
        ? "fade"
        : config.animation;
  const springEase = CSS.supports?.(
    "transition-timing-function",
    "linear(0, 1)",
  )
    ? SPRING
    : "cubic-bezier(0.34, 1.4, 0.64, 1)";
  const transition = `transform 620ms ${springEase}, opacity 300ms cubic-bezier(0.22, 1, 0.36, 1), background-color 140ms ease`;

  viewport.classList.add("al-viewport");
  if (config.showGradients) {
    viewport.style.maskImage = FADE_MASK;
    viewport.style.webkitMaskImage = FADE_MASK;
  }

  let indicator = viewport.querySelector(".al-indicator");
  if (!indicator) {
    indicator = document.createElement("span");
    indicator.className = "al-indicator";
    indicator.setAttribute("aria-hidden", "true");
    indicator.innerHTML = '<span class="al-ring"></span>';
    viewport.appendChild(indicator);
  }
  const ring = indicator.querySelector(".al-ring");

  const panel = viewport.closest(".panel") || viewport.parentElement;
  let shredDock = panel.querySelector(".shred-dock");
  if (!shredDock) {
    shredDock = document.createElement("div");
    shredDock.className = "shred-dock";
    shredDock.setAttribute("aria-hidden", "true");
    shredDock.innerHTML = `
      <div class="shred-slit"></div>
      <span class="shred-label">Drop to shred</span>
    `;
    panel.appendChild(shredDock);
  }

  let shredCanvas = panel.querySelector(".shred-canvas");
  if (!shredCanvas) {
    shredCanvas = document.createElement("canvas");
    shredCanvas.className = "shred-canvas";
    shredCanvas.setAttribute("aria-hidden", "true");
    panel.appendChild(shredCanvas);
  }
  const ctx = shredCanvas.getContext("2d");

  let items = [];
  let boxes = [];
  let selected = -1;
  let raf = 0;
  let last = 0;
  let engaged = false;
  const motion = { y: 0, h: 0, vy: 0, vh: 0, ty: 0, th: 0, ready: false };

  let drag = null;
  let strips = [];
  let shredRaf = 0;
  let shredLast = 0;

  const applyPose = (el, state) => {
    el.dataset.state = state;
    const pose = mode !== "none" && state !== "in" ? HIDDEN[mode][state] : "";
    el.style.transform = pose;
    el.style.opacity = pose ? "0" : "1";
  };

  const syncRing = () => {
    if (drag) return;
    const el = items[selected];
    if (!el) return;
    const state = el.dataset.state || "in";
    if (state === ring.dataset.state) return;
    ring.style.transition = transition;
    ring.style.transitionDelay = el.style.transitionDelay;
    applyPose(ring, state);
  };

  const measure = () => {
    boxes = items.map((el) => [el.offsetTop, el.offsetHeight]);
  };

  const reveal = (staggerEntrance = false) => {
    if (!items.length || drag) return;
    const top = viewport.scrollTop;
    const view = viewport.clientHeight;
    let order = 0;

    items.forEach((el, i) => {
      const box = boxes[i];
      if (!box) return;
      const start = box[0] - top;
      const overlap = Math.min(view, start + box[1]) - Math.max(0, start);
      const hidden = mode !== "none" && overlap < Math.min(box[1], view) * 0.5;
      const state = hidden
        ? start + box[1] / 2 < view / 2
          ? "above"
          : "below"
        : "in";

      if (state === el.dataset.state) return;

      const delay =
        staggerEntrance && !hidden
          ? (order++ * Math.max(0, config.stagger)).toFixed(3)
          : 0;
      el.style.transition = transition;
      el.style.transitionDelay = delay ? `${delay}s, ${delay}s, 0s` : "";
      applyPose(el, state);
    });

    syncRing();
  };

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
    if (!el || drag) {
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
    if (drag) return;
    items.forEach((el, i) => {
      if (i === index) el.setAttribute("data-selected", "");
      else el.removeAttribute("data-selected");
    });
    selected = index;
    place(false);
    syncRing();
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
      if (mode !== "none" && !el.dataset.state) {
        el.style.transition = "none";
        applyPose(el, "below");
      }
    });

    void viewport.offsetHeight;
    measure();
    reveal(true);
    updateFades();

    if (selected >= items.length) selected = items.length - 1;
    place(true);
    ring.style.opacity = items.length ? "1" : "0";
  };

  const sizeShredCanvas = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    shredCanvas.width = Math.max(1, Math.round(panel.clientWidth * dpr));
    shredCanvas.height = Math.max(1, Math.round(panel.clientHeight * dpr));
    shredCanvas.style.width = `${panel.clientWidth}px`;
    shredCanvas.style.height = `${panel.clientHeight}px`;
    return dpr;
  };

  const runShred = (now) => {
    shredRaf = 0;
    const dt = Math.min(0.05, (now - shredLast) / 1000 || 0.016);
    shredLast = now;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, panel.clientWidth, panel.clientHeight);

    for (let i = strips.length - 1; i >= 0; i--) {
      const s = strips[i];
      s.vy += 260 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vrot * dt;
      s.alpha -= dt * 1.15;

      if (s.alpha <= 0 || s.y > panel.clientHeight + 40) {
        strips.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.color;
      ctx.fillRect(-s.w / 2, 0, s.w, s.h);
      ctx.restore();
    }

    if (strips.length > 0) {
      shredRaf = requestAnimationFrame(runShred);
    } else {
      shredDock.classList.remove("is-shredding");
    }
  };

  const spawnShred = (originRect, rowText) => {
    if (reduced) return;
    sizeShredCanvas();
    const pRect = panel.getBoundingClientRect();
    const startX = originRect.left - pRect.left;
    const slitY = panel.clientHeight - 36;
    const width = Math.min(originRect.width, panel.clientWidth - 16);
    const stripW = 9;
    const count = Math.max(10, Math.floor(width / stripW));

    shredDock.classList.add("is-shredding");

    for (let i = 0; i < count; i++) {
      const isAccent = Math.random() < 0.14 || (i < 2 && rowText);
      const spread = (i / count - 0.5) * 140;
      strips.push({
        x: Math.max(10, startX + i * (width / count) + stripW / 2),
        y: slitY + Math.random() * 4,
        vx: spread + (Math.random() - 0.5) * 50,
        vy: 60 + Math.random() * 140,
        w: stripW - 2,
        h: 18 + Math.random() * 24,
        rot: (Math.random() - 0.5) * 0.25,
        vrot: (Math.random() - 0.5) * 2.2,
        alpha: 0.95,
        color: isAccent ? "#a8d4ff" : i % 2 === 0 ? "#e4e4e7" : "#27272a",
      });
    }

    if (!shredRaf) {
      shredLast = performance.now();
      shredRaf = requestAnimationFrame(runShred);
    }
  };

  viewport.addEventListener("pointerdown", (e) => {
    const handle = e.target.closest("[data-action='drag']");
    if (!handle || e.button !== 0) return;
    const row = handle.closest(".row");
    if (!row || !viewport.contains(row)) return;

    e.preventDefault();
    e.stopPropagation();

    const rowRect = row.getBoundingClientRect();
    const fromIndex = items.indexOf(row);

    const ghost = row.cloneNode(true);
    ghost.classList.add("shred-ghost");
    ghost.style.width = `${rowRect.width}px`;
    ghost.style.height = `${rowRect.height}px`;
    ghost.style.left = `${rowRect.left}px`;
    ghost.style.top = `${rowRect.top}px`;
    ghost.style.transform = "scale(1.02)";
    document.body.appendChild(ghost);

    row.classList.add("is-dragging");
    shredDock.classList.add("is-visible");
    indicator.style.opacity = "0";

    drag = {
      id: row.dataset.id,
      text: row.querySelector(".text")?.textContent || "",
      row,
      ghost,
      fromIndex,
      targetIndex: fromIndex,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      offsetX: e.clientX - rowRect.left,
      offsetY: e.clientY - rowRect.top,
      rowRect,
      pointerId: e.pointerId,
      overShred: false,
    };

    try {
      handle.setPointerCapture(e.pointerId);
    } catch {}
  });

  const onDragMove = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const vx = e.clientX - drag.lastX;
    drag.lastX = e.clientX;
    const tilt = Math.max(-6, Math.min(6, vx * 0.45));

    drag.ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${tilt.toFixed(2)}deg) scale(1.02)`;

    const vpRect = viewport.getBoundingClientRect();
    const dockRect = shredDock.getBoundingClientRect();
    const ghostBottom = e.clientY - drag.offsetY + drag.rowRect.height;
    const overShred =
      ghostBottom >= dockRect.top + 8 || e.clientY >= vpRect.bottom - 18;

    drag.overShred = overShred;
    shredDock.classList.toggle("is-hot", overShred);
    drag.ghost.classList.toggle("is-over-shred", overShred);

    if (overShred) {
      items.forEach((el) => {
        el.style.transition = "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
        el.style.transform = "";
      });
      return;
    }

    const dragCenterY = e.clientY - drag.offsetY + drag.rowRect.height / 2;
    let newIndex = 0;
    const siblings = items.filter((el) => el !== drag.row);
    siblings.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top + r.height / 2 < dragCenterY) newIndex++;
    });
    drag.targetIndex = newIndex;

    const shift = drag.rowRect.height + 8;
    siblings.forEach((el, i) => {
      el.style.transition = "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
      if (drag.fromIndex < newIndex && i >= drag.fromIndex && i < newIndex) {
        el.style.transform = `translate3d(0, -${shift}px, 0)`;
      } else if (
        drag.fromIndex > newIndex &&
        i >= newIndex &&
        i < drag.fromIndex
      ) {
        el.style.transform = `translate3d(0, ${shift}px, 0)`;
      } else {
        el.style.transform = "";
      }
    });
  };

  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.pointerId)) return;
    const current = drag;
    drag = null;

    shredDock.classList.remove("is-visible", "is-hot");

    items.forEach((el) => {
      el.style.transition = "";
      el.style.transform = "";
      el.classList.remove("is-dragging");
    });

    if (current.overShred) {
      const dockRect = shredDock.getBoundingClientRect();
      const targetY = dockRect.top - current.rowRect.top + 8;
      current.ghost.style.transition =
        "transform 180ms ease-in, opacity 180ms ease-in";
      current.ghost.style.transform = `translate3d(0, ${targetY}px, 0) scaleY(0.18)`;
      current.ghost.style.opacity = "0";
      spawnShred(current.rowRect, current.text);

      setTimeout(() => {
        current.ghost.remove();
        config.onShred?.(current.id);
      }, 170);
      return;
    }

    current.ghost.remove();

    if (current.targetIndex !== current.fromIndex) {
      const ids = items.map((el) => el.dataset.id);
      const [moved] = ids.splice(current.fromIndex, 1);
      ids.splice(current.targetIndex, 0, moved);
      config.onReorder?.(ids);
    }
  };

  window.addEventListener("pointermove", onDragMove);
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  viewport.addEventListener(
    "scroll",
    () => {
      updateFades();
      reveal(false);
    },
    { passive: true },
  );

  viewport.addEventListener("pointerenter", () => (engaged = true));
  viewport.addEventListener("pointerleave", () => {
    if (drag) return;
    engaged = false;
    select(-1);
  });

  if (config.selectOnHover) {
    viewport.addEventListener("pointerover", (e) => {
      if (drag) return;
      const row = e.target.closest(".row");
      if (!row || !viewport.contains(row)) return;
      const idx = items.indexOf(row);
      if (idx !== -1 && idx !== selected) select(idx);
    });
  }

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

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      measure();
      updateFades();
      reveal(false);
      place(true);
    }).observe(viewport);
  }

  refresh();
  return { refresh, select, updateFades };
};
