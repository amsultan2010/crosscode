/* ==========================================================================
   Landing-page choreography.

   Three intentional scroll & motion moments built inside gsap.matchMedia():
   1. Living sync-topology <canvas> behind the hero (pauses off-screen).
   2. Pinned, scrubbed two-checkout sync stage on desktop.
   3. Architectural safety ledger rail + privacy TLS boundary seam on scroll.

   Zero scroll-reveal fatigue on mundane paragraphs, zero custom cursor
   hijacking, and zero fake 3D card tilt on static text.
   ========================================================================== */

import {
  gsap,
  ScrollTrigger,
  D,
  E,
  openStage,
  initLenis,
  revealLines,
  revealWords,
} from "./motion.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function init({ scene: sceneCtl } = {}) {
  const mm = gsap.matchMedia();

  mm.add(
    {
      desk: "(min-width: 64rem)",
      wide: "(min-width: 48rem)",
      hover: "(hover: hover) and (pointer: fine)",
      ok: "(prefers-reduced-motion: no-preference)",
    },
    (ctx) => {
      const { desk, wide, ok } = ctx.conditions;

      if (!ok) {
        gsap.set("[data-anim]", {
          clearProps: "all",
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          clipPath: "none",
        });
        gsap.set(".marquee-track", { opacity: 1 });
        sceneCtl?.setStep("done");
        openStage();
        return;
      }

      openStage();

      const smooth = desk ? initLenis() : null;
      const stopCanvas = buildHeroCanvas({ desk });

      buildHeader();
      buildHero({ desk });
      buildStage({ sceneCtl, desk, lenis: smooth?.lenis });
      buildMarquee();
      buildLedger();
      buildBoundary();
      buildFaq();
      buildClose({ wide });
      buildAnchors({ lenis: smooth?.lenis });
      buildAmbient();

      ScrollTrigger.refresh();

      return () => {
        stopCanvas?.();
        smooth?.destroy();
      };
    }
  );

  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return () => mm.revert();
}

/* -- header --------------------------------------------------------------- */

function buildHeader() {
  const header = $(".site-header");
  if (!header) return;

  const rule = document.createElement("div");
  rule.className = "scroll-rule";
  rule.setAttribute("aria-hidden", "true");
  header.appendChild(rule);

  gsap.to(rule, {
    scaleX: 1,
    ease: E.none,
    scrollTrigger: { start: 0, end: "max", scrub: 0.35 },
  });

  gsap.fromTo(
    header,
    { "--header-veil": 0 },
    {
      "--header-veil": 1,
      ease: E.none,
      scrollTrigger: { start: 8, end: 180, scrub: 0.4 },
    }
  );
}

/* -- signature moment 1: living sync-topology canvas ---------------------- */

function buildHeroCanvas({ desk }) {
  const canvas = $(".hero-canvas");
  if (!canvas || !desk) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let active = true;
  let rafId = 0;

  // Two subtle checkout lattices (left and right) with quiet packet pulses crossing between them.
  const rows = 5;
  const pulses = Array.from({ length: 4 }, (_, i) => ({
    row: i % rows,
    progress: i * 0.27,
    speed: 0.0022 + (i % 3) * 0.00055,
    dir: i % 2 === 0 ? 1 : -1,
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener("resize", resize);

  const st = ScrollTrigger.create({
    trigger: ".hero",
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => {
      active = self.isActive;
      if (active && !rafId) rafId = requestAnimationFrame(draw);
    },
  });

  function draw() {
    rafId = 0;
    if (!active) return;

    ctx.clearRect(0, 0, width, height);

    const leftX = width * 0.14;
    const rightX = width * 0.86;
    const topY = height * 0.18;
    const gapY = (height * 0.56) / (rows - 1);

    // Subtle horizontal rails connecting two checkouts
    ctx.lineWidth = 1;
    for (let r = 0; r < rows; r++) {
      const y = topY + r * gapY;
      ctx.strokeStyle = "rgba(237, 238, 242, 0.045)";
      ctx.beginPath();
      ctx.moveTo(leftX, y);
      ctx.lineTo(rightX, y);
      ctx.stroke();

      // Anchor nodes on each checkout side
      ctx.fillStyle = "rgba(237, 238, 242, 0.16)";
      ctx.fillRect(leftX - 2, y - 2, 4, 4);
      ctx.fillRect(rightX - 2, y - 2, 4, 4);
    }

    // Traveling sync packets
    for (const p of pulses) {
      p.progress += p.speed;
      if (p.progress > 1.15) {
        p.progress = -0.15;
        p.row = (p.row + 1) % rows;
        p.dir *= -1;
      }

      if (p.progress < 0 || p.progress > 1) continue;

      const t = p.dir === 1 ? p.progress : 1 - p.progress;
      const x = leftX + (rightX - leftX) * t;
      const y = topY + p.row * gapY;
      const alpha = Math.sin(p.progress * Math.PI) * 0.55;

      const grad = ctx.createLinearGradient(x - p.dir * 56, y, x, y);
      grad.addColorStop(0, "rgba(237, 238, 242, 0)");
      grad.addColorStop(1, `rgba(237, 238, 242, ${alpha.toFixed(3)})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - p.dir * 56, y);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.fillStyle = `rgba(95, 207, 142, ${(alpha * 1.15).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(draw);
  }

  rafId = requestAnimationFrame(draw);

  return () => {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resize);
    st.kill();
  };
}

/* -- hero ----------------------------------------------------------------- */

function buildHero({ desk }) {
  const hero = $(".hero");
  if (!hero) return;

  revealWords($(".hero h1"), { start: "top 95%", stagger: 0.032 });
  revealLines($(".hero-lede"), { start: "top 95%", delay: 0.14, stagger: 0.06 });

  gsap.from([".hero-action-row", ".hero-provenance"], {
    y: 16,
    opacity: 0,
    duration: D.mid,
    stagger: 0.07,
    delay: 0.24,
    ease: E.out,
  });

  if (desk) {
    gsap.to(".hero-grid", {
      yPercent: 14,
      opacity: 0.25,
      ease: E.none,
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 },
    });
  }
}

/* -- signature moment 2: pinned scrubbed two-checkout stage --------------- */

function buildStage({ sceneCtl, desk, lenis }) {
  const stage = $(".stage");
  const scene = $("#scene");
  if (!stage || !scene) return;

  gsap.from(stage, {
    y: 22,
    opacity: 0,
    duration: D.slow,
    delay: 0.34,
    ease: E.out,
    clearProps: "transform",
  });

  if (!desk || !sceneCtl) return;

  const wrap = stage.closest(".wrap") ?? stage;
  wrap.classList.add("stage-pin");

  const bar = document.createElement("div");
  bar.className = "stage-progress";
  bar.setAttribute("aria-hidden", "true");
  bar.innerHTML = "<span></span>";
  stage.appendChild(bar);

  sceneCtl.suspend();

  const weights = sceneCtl.weights ?? [1, 1, 1, 1, 1, 1];
  const total = weights.reduce((a, b) => a + b, 0);
  const bounds = [];
  let acc = 0;
  for (const w of weights) {
    acc += w;
    bounds.push(acc / total);
  }

  let painted = -1;

  const st = ScrollTrigger.create({
    trigger: wrap,
    start: "center center",
    end: "+=2200",
    pin: true,
    scrub: 0.6,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onEnter: () => gsap.to(bar, { opacity: 1, duration: D.base }),
    onEnterBack: () => gsap.to(bar, { opacity: 1, duration: D.base }),
    onLeave: () => gsap.to(bar, { opacity: 0, duration: D.base }),
    onLeaveBack: () => gsap.to(bar, { opacity: 0, duration: D.base }),
    onUpdate: (self) => {
      gsap.set(bar.firstElementChild, { scaleX: self.progress });
      let step = bounds.findIndex((b) => self.progress < b);
      if (step === -1) step = weights.length - 1;
      if (step !== painted) {
        painted = step;
        sceneCtl.setStep(step);
      }
    },
  });

  $(".scene-toggle", stage)?.remove();

  for (const tab of $$("[data-step-tab]", stage)) {
    const n = Number(tab.dataset.stepTab);
    const at = n === 0 ? 0 : (bounds[n - 1] + bounds[n]) / 2;
    tab.addEventListener("click", () => {
      const targetY = st.start + (st.end - st.start) * at;
      if (lenis) {
        lenis.scrollTo(targetY, { duration: 0.9 });
      } else {
        gsap.to(window, {
          duration: D.slow,
          ease: E.inOut,
          scrollTo: { y: targetY, autoKill: true },
        });
      }
    });
  }
}

/* -- agent marquee -------------------------------------------------------- */

function buildMarquee() {
  const track = $(".marquee-track");
  if (!track) return;

  const clone = track.cloneNode(true);
  clone.setAttribute("aria-hidden", "true");
  for (const el of clone.children) el.setAttribute("aria-hidden", "true");
  while (clone.firstChild) track.appendChild(clone.firstChild);

  gsap.set(track, { opacity: 1 });

  const loop = gsap.to(track, {
    xPercent: -50,
    duration: 36,
    ease: E.none,
    repeat: -1,
  });

  ScrollTrigger.create({
    trigger: track,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
  });

  const marquee = track.closest(".marquee");
  marquee?.addEventListener("pointerenter", () => gsap.to(loop, { timeScale: 0.25, duration: D.base }));
  marquee?.addEventListener("pointerleave", () => gsap.to(loop, { timeScale: 1, duration: D.base }));
}

/* -- signature moment 3a: architectural safety ledger --------------------- */

function buildLedger() {
  const ledger = $("[data-ledger]");
  if (!ledger) return;

  const fill = $(".ledger-rail-fill", ledger);
  const items = $$(".ledger-item", ledger);
  if (!items.length) return;

  if (fill) {
    gsap.to(fill, {
      scaleY: 1,
      ease: E.none,
      scrollTrigger: {
        trigger: ledger,
        start: "top 70%",
        end: "bottom 55%",
        scrub: 0.35,
      },
    });
  }

  ScrollTrigger.create({
    trigger: ledger,
    start: "top 68%",
    end: "bottom 42%",
    onEnter: () => ledger.classList.add("has-active"),
    onEnterBack: () => ledger.classList.add("has-active"),
    onLeave: () => {
      ledger.classList.remove("has-active");
      items.forEach((el) => el.classList.remove("is-active"));
    },
    onLeaveBack: () => {
      ledger.classList.remove("has-active");
      items.forEach((el) => el.classList.remove("is-active"));
    },
  });

  for (const item of items) {
    ScrollTrigger.create({
      trigger: item,
      start: "top 62%",
      end: "bottom 46%",
      onToggle: (self) => item.classList.toggle("is-active", self.isActive),
    });
  }
}

/* -- signature moment 3b: privacy TLS boundary seam ----------------------- */

function buildBoundary() {
  const boundary = $("[data-boundary]");
  if (!boundary) return;

  const line = $(".boundary-seam-line", boundary);
  if (!line) return;

  gsap.fromTo(
    line,
    { scaleY: 0 },
    {
      scaleY: 1,
      ease: E.none,
      scrollTrigger: {
        trigger: boundary,
        start: "top 82%",
        end: "bottom 55%",
        scrub: 0.4,
      },
    }
  );
}

/* -- faq smooth disclosure ------------------------------------------------ */

function buildFaq() {
  for (const item of $$(".faq-item")) {
    const body = $(".faq-body", item);
    if (!body) continue;
    item.addEventListener("toggle", () => {
      gsap.killTweensOf(body);
      if (item.open) {
        gsap.from(body, {
          height: 0,
          opacity: 0,
          duration: D.base,
          ease: E.out,
          clearProps: "height,opacity",
        });
      }
    });
  }
}

/* -- closing statement ---------------------------------------------------- */

function buildClose({ wide }) {
  const close = $(".close");
  if (!close) return;

  revealWords($(".close h2"), { start: "top 86%", stagger: 0.035 });

  if (wide) {
    gsap.fromTo(
      ".close .wrap",
      { yPercent: 5 },
      {
        yPercent: -4,
        ease: E.none,
        scrollTrigger: { trigger: close, start: "top bottom", end: "bottom top", scrub: 0.6 },
      }
    );
  }
}

/* -- in-page anchors ------------------------------------------------------ */

function buildAnchors({ lenis }) {
  for (const link of $$('a[href^="#"]')) {
    const id = link.getAttribute("href");
    if (id.length < 2 || !$(id)) continue;
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(id, { offset: -72, duration: 0.95 });
      } else {
        gsap.to(window, {
          duration: D.slow,
          ease: E.inOut,
          scrollTo: { y: id, offsetY: 72, autoKill: true },
        });
      }
      history.pushState(null, "", id);
    });
  }
}

/* -- ambient -------------------------------------------------------------- */

function buildAmbient() {
  gsap.to(".dot-live", {
    opacity: 0.45,
    scale: 0.84,
    duration: 1.5,
    repeat: -1,
    yoyo: true,
    ease: E.inOut,
    stagger: 0.45,
  });
}
