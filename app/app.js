(function () {
  const FOLDS = [
    [
      "M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z",
      "M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z",
      "M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z",
    ],
    ["M14 18 L27.5 4.5", "M12 15 L28 10", "M11 15.5 L29 12"],
    ["M14 18 L14 18 L14 18", "M12 15 L9 22 L15 18", "M11 15.5 L16 22 L17 14.5"],
  ];

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs = {}, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }

  window.initFoldSend = function initFoldSend(
    button,
    {
      label = "Add",
      pendingLabel = "Adding",
      successLabel = "Added",
      foldDuration = 420,
      flightDuration = 520,
      resetDelay = 1200,
      onSend,
    } = {},
  ) {
    if (!button) return null;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const foldMs = reduce ? 0 : foldDuration;
    const flightMs = reduce ? 0 : flightDuration;

    button.classList.add("fold-send");
    button.dataset.state = "ready";
    button.innerHTML = "";

    const surface = document.createElement("span");
    surface.className = "fold-send__surface";
    surface.setAttribute("aria-hidden", "true");

    const row = document.createElement("span");
    row.className = "fold-send__row";
    row.setAttribute("aria-hidden", "true");

    const tile = document.createElement("span");
    tile.className = "fold-send__tile";

    const planeWrap = document.createElement("span");
    planeWrap.className = "fold-send__plane";

    const paperSvg = el(
      "svg",
      {
        class: "fold-send__paper",
        viewBox: "0 0 32 32",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2.2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      planeWrap,
    );

    const paths = FOLDS.map(([start], i) =>
      el(
        "path",
        {
          d: start,
          fill: "currentColor",
          "fill-opacity": i === 2 ? "0.29" : "0",
          "stroke-width": i === 2 ? "1.45" : "2.2",
          opacity: i === 2 ? "0" : "1",
        },
        paperSvg,
      ),
    );

    const trailSvg = el(
      "svg",
      {
        class: "fold-send__trail",
        viewBox: "0 0 32 32",
        fill: "none",
        stroke: "currentColor",
        "stroke-linecap": "round",
      },
      tile,
    );
    el("path", { d: "M-6 17 Q55 14 148 -114", "stroke-width": "2" }, trailSvg);
    el("path", { d: "M2 23 Q45 22 103 -42", "stroke-width": "1.5" }, trailSvg);

    const checkSvg = el(
      "svg",
      {
        class: "fold-send__check",
        viewBox: "0 0 32 32",
        fill: "none",
        stroke: "var(--fs-success, #34d399)",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-width": "2.8",
      },
      tile,
    );
    const checkPath = el("path", { d: "M5.5 16 L12.5 23 L26.5 9" }, checkSvg);

    tile.appendChild(planeWrap);

    const labelWrap = document.createElement("span");
    labelWrap.className = "fold-send__label";
    const textEl = document.createElement("span");
    textEl.className = "fold-send__text";
    textEl.textContent = label;
    labelWrap.appendChild(textEl);

    row.append(tile, labelWrap);

    const sr = document.createElement("span");
    sr.className = "fold-send__sr";
    sr.setAttribute("role", "status");

    button.append(surface, row, sr);

    let locked = false;
    let resetTimer = null;

    function setMorph(t) {
      const idx = t < 0.5 ? 0 : 1;
      paths.forEach((p, i) => {
        p.setAttribute("d", FOLDS[i][idx === 0 ? 1 : 2]);
        if (i === 2) p.setAttribute("opacity", "0.85");
      });
    }

    function resetPaths() {
      paths.forEach((p, i) => {
        p.setAttribute("d", FOLDS[i][0]);
        if (i === 2) p.setAttribute("opacity", "0");
      });
    }

    function trigger(callback) {
      if (locked || button.disabled) return;
      const fn = callback || onSend;
      if (typeof fn === "function") {
        const shouldContinue = fn();
        if (shouldContinue === false) return;
      }

      locked = true;
      clearTimeout(resetTimer);
      button.dataset.state = "fold";
      button.setAttribute("aria-busy", "true");
      sr.textContent = pendingLabel;

      if (!reduce) {
        setTimeout(() => setMorph(0.35), foldMs * 0.35);
        setTimeout(() => setMorph(0.85), foldMs * 0.75);
      }

      setTimeout(() => {
        button.dataset.state = "fly";
        setTimeout(() => {
          button.dataset.state = "done";
          button.removeAttribute("aria-busy");
          textEl.textContent = successLabel;
          sr.textContent = successLabel;

          if (!reduce) {
            const len = checkPath.getTotalLength?.() || 36;
            checkPath.style.strokeDasharray = `${len}`;
            checkPath.style.strokeDashoffset = `${len}`;
            checkPath.getBoundingClientRect();
            checkPath.style.transition =
              "stroke-dashoffset 280ms cubic-bezier(0.22, 1, 0.36, 1)";
            checkPath.style.strokeDashoffset = "0";
          }

          resetTimer = setTimeout(() => {
            button.dataset.state = "ready";
            textEl.textContent = label;
            sr.textContent = "";
            checkPath.style.transition = "";
            checkPath.style.strokeDashoffset = "";
            resetPaths();
            locked = false;
          }, resetDelay);
        }, flightMs);
      }, foldMs);
    }

    return { trigger };
  };
})();

(() => {
  const title = document.getElementById("slate-title");
  if (!title) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const maxTilt = 10;

  title.addEventListener("click", () => {
    title.classList.toggle("is-off");
  });

  if (reduce) return;

  window.addEventListener(
    "pointermove",
    (e) => {
      const rect = title.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 220));
      title.style.transform = `perspective(420px) rotateX(${(-dy * maxTilt).toFixed(2)}deg) rotateY(${(dx * maxTilt).toFixed(2)}deg)`;
    },
    { passive: true },
  );

  document.documentElement.addEventListener("pointerleave", () => {
    title.style.transform = "";
  });
})();
