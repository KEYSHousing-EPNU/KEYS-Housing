import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Elements that fade/slide in the first time they scroll into view.
// Cards that already have their own entrance animation (Explore) are skipped.
const SELECTOR = [
  ".hero",
  ".w > .sec",
  ".w .g3 > .cd",
  ".w .g3 > .card:not(.explore-property-card)",
  ".w .stp",
  ".w .cta",
  ".dt-section",
  ".dt-side-card",
  ".role-form",
  ".w .tw",
  ".home-steps li",
  ".home-owner",
  ".section-head",
  ".site-footer .fc > *",
].join(",");

export default function useScrollReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const seen = new WeakSet();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("rv-in");
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    const tag = (root) => {
      const nodes = root.matches?.(SELECTOR) ? [root] : [];
      root.querySelectorAll?.(SELECTOR).forEach((n) => nodes.push(n));

      nodes.forEach((node, i) => {
        if (seen.has(node)) return;
        seen.add(node);
        node.classList.add("rv");
        // Siblings that appear together are staggered a little.
        node.style.setProperty("--rv-delay", `${(i % 6) * 70}ms`);
        io.observe(node);
      });
    };

    const host = document.getElementById("root");
    tag(host);

    // Content that loads after a fetch (cards, tables) is picked up here.
    const mo = new MutationObserver((records) => {
      records.forEach((r) => r.addedNodes.forEach((n) => n.nodeType === 1 && tag(n)));
    });
    mo.observe(host, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);
}
