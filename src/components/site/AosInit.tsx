"use client";

import { useEffect } from "react";
import AOS from "aos";
import "aos/dist/aos.css";
import { useSiteSettings } from "./SiteSettings";

let started = false;

/**
 * Starts AOS (Animate On Scroll, https://michalsnik.github.io/aos/) for the public pages.
 * Elements opt in with data-aos="fade-right" / "flip-left" / … attributes. Each element animates once;
 * visitors who prefer reduced motion get no scroll animations (AOS then shows everything immediately).
 */
export default function AosInit() {
  const { scrollAnimations, scrollMs } = useSiteSettings();
  useEffect(() => {
    if (!started) {
      started = true;
      AOS.init({
        duration: scrollMs,
        easing: "ease-out-cubic",
        once: true,
        offset: 60,
        // turned off in the admin panel, or the visitor prefers reduced motion: everything shows immediately
        disable: () => !scrollAnimations || window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
    } else {
      // moving between pages in the app: pick up the new page's elements
      AOS.refreshHard();
    }
    // AOS is set up once per visit; settings only change when the admin saves, and a reload picks them up
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
