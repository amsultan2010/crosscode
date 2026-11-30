/* ==========================================================================
   Shared motion primitives: GSAP plugins, easing curves, Lenis smooth scroll,
   and text split helpers.
   ========================================================================== */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText, CustomEase);

CustomEase.create("out", "0.23, 1, 0.32, 1");
CustomEase.create("inOut", "0.77, 0, 0.175, 1");

export const D = { fast: 0.18, base: 0.28, mid: 0.55, slow: 0.85, epic: 1.15 };
export const E = { out: "out", inOut: "inOut", none: "none" };
export const ENTER = "top 86%";

gsap.defaults({ ease: E.out, duration: D.mid });

export function openStage() {
  document.documentElement.classList.remove("motion-pending");
}

/**
 * Starts Lenis smooth scrolling synced directly to GSAP's ticker and
 * ScrollTrigger.update so pinned sequences stay jitter-free.
 */
export function initLenis() {
  const lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    syncTouch: false,
  });

  lenis.on("scroll", ScrollTrigger.update);

  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  return {
    lenis,
    destroy() {
      gsap.ticker.remove(tick);
      lenis.destroy();
    },
  };
}

export function revealLines(el, { start = ENTER, stagger = 0.06, delay = 0, y = 105 } = {}) {
  if (!el) return null;
  return SplitText.create(el, {
    type: "lines",
    mask: "lines",
    autoSplit: true,
    linesClass: "split-line",
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: y,
        duration: D.slow,
        stagger,
        delay,
        ease: E.out,
        scrollTrigger: { trigger: el, start, once: true },
      });
    },
  });
}

export function revealWords(el, { start = ENTER, stagger = 0.026, delay = 0, trigger } = {}) {
  if (!el) return null;
  return SplitText.create(el, {
    type: "lines,words",
    mask: "lines",
    autoSplit: true,
    linesClass: "split-line",
    onSplit(self) {
      return gsap.from(self.words, {
        yPercent: 112,
        duration: D.slow,
        stagger,
        delay,
        ease: E.out,
        scrollTrigger: { trigger: trigger ?? el, start, once: true },
      });
    },
  });
}

window.__motion = { gsap, ScrollTrigger, D, E };

export { gsap, ScrollTrigger, ScrollToPlugin, SplitText, CustomEase };
