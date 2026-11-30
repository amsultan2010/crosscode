// Landing-page behaviour: copy buttons, mobile nav, sliding stage tab
// indicator, and the product scene state machine. Motion is delegated to
// src/landing-motion.js once the scene controller is ready.

import { init as initMotion } from "./landing-motion.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* -- copy buttons -------------------------------------------------------- */

for (const button of document.querySelectorAll("[data-copy-target]")) {
  const target = document.getElementById(button.dataset.copyTarget);
  if (!target) continue;

  button.addEventListener("click", async () => {
    const text = target.textContent;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const scratch = document.createElement("textarea");
      scratch.value = text;
      scratch.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(scratch);
      scratch.select();
      document.execCommand("copy");
      scratch.remove();
    }

    const label = button.textContent;
    button.textContent = "copied";
    button.classList.add("is-copied");
    setTimeout(() => {
      button.textContent = label;
      button.classList.remove("is-copied");
    }, 1600);
  });
}

/* -- mobile nav ---------------------------------------------------------- */

const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector("#nav-links");

if (navToggle && navLinks) {
  const closeNav = () => {
    navLinks.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  };

  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });

  for (const link of navLinks.querySelectorAll("a")) {
    link.addEventListener("click", closeNav);
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navLinks.classList.contains("is-open")) {
      closeNav();
      navToggle.focus();
    }
  });
}

/* -- the animated loop --------------------------------------------------- */

const scene = document.querySelector("#scene");
let sceneController = null;

if (scene) {
  const stage = scene.closest(".stage") ?? document;
  const toggle = stage.querySelector("[data-scene-toggle]");
  const toggleLabel = toggle?.querySelector(".scene-toggle-label");
  const tabList = stage.querySelector(".stage-tabs");
  const indicator = stage.querySelector(".stage-tab-indicator");
  const tabs = [...stage.querySelectorAll("[data-step-tab]")];

  // Step 0 is the idle frame; 5 holds the settled state before looping.
  const TIMINGS = [700, 1700, 1950, 1500, 3000, 2400];
  const TAB_FOR_STEP = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 4, done: 4 };

  let step = 1;
  let timer = null;
  let onScreen = false;
  let userPaused = false;
  let handedOver = false;

  const running = () => !handedOver && !userPaused && onScreen && !document.hidden;

  function syncIndicator(activeTab) {
    if (!tabList || !indicator) return;
    if (!activeTab) {
      indicator.style.opacity = "0";
      return;
    }

    // Only glide the indicator when all tabs sit on a single horizontal row.
    const firstTop = tabs[0]?.offsetTop ?? 0;
    const wraps = tabs.some((t) => Math.abs(t.offsetTop - firstTop) > 4);
    if (wraps) {
      tabList.classList.remove("has-indicator");
      indicator.style.opacity = "0";
      return;
    }

    tabList.classList.add("has-indicator");
    indicator.style.width = `${activeTab.offsetWidth}px`;
    indicator.style.transform = `translateX(${activeTab.offsetLeft}px)`;
    indicator.style.opacity = "1";
  }

  function paint() {
    scene.dataset.step = String(step);
    const active = TAB_FOR_STEP[step];
    let activeTab = null;
    for (const tab of tabs) {
      const isMatch = Number(tab.dataset.stepTab) === active;
      tab.setAttribute("aria-pressed", String(isMatch));
      if (isMatch) activeTab = tab;
    }
    syncIndicator(activeTab);
  }

  function schedule() {
    clearTimeout(timer);
    if (!running()) return;
    timer = setTimeout(() => {
      step = (step + 1) % TIMINGS.length;
      paint();
      schedule();
    }, TIMINGS[step]);
  }

  function stop() {
    clearTimeout(timer);
    timer = null;
  }

  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      step = Number(tab.dataset.stepTab);
      userPaused = true;
      toggle?.setAttribute("aria-pressed", "true");
      if (toggleLabel) toggleLabel.textContent = "play";
      stop();
      paint();
    });
  }

  window.addEventListener("resize", () => {
    const activeTab = tabs.find((t) => t.getAttribute("aria-pressed") === "true") ?? null;
    syncIndicator(activeTab);
  });

  sceneController = {
    weights: TIMINGS,
    setStep(next) {
      step = next;
      paint();
    },
    suspend() {
      handedOver = true;
      stop();
    },
    resume() {
      handedOver = false;
      if (running()) schedule();
    },
  };

  if (reduceMotion.matches) {
    step = "done";
    paint();
  } else {
    paint();
    const sceneObserver = new IntersectionObserver(
      (entries) => {
        onScreen = entries[0].isIntersecting;
        if (running()) schedule();
        else stop();
      },
      { threshold: 0.25 }
    );
    sceneObserver.observe(scene);

    document.addEventListener("visibilitychange", () => {
      if (running()) schedule();
      else stop();
    });

    toggle?.addEventListener("click", () => {
      userPaused = !userPaused;
      toggle.setAttribute("aria-pressed", String(userPaused));
      if (toggleLabel) toggleLabel.textContent = userPaused ? "play" : "pause";
      if (running()) schedule();
      else stop();
    });
  }
}

/* -- motion -------------------------------------------------------------- */

initMotion({ scene: sceneController });
