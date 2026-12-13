// 13 Dec 2026: glass dropdown menus. A tap outside closes them; scrolling a little closes them too.
(() => {
  const sys = document.querySelector("header.nav .nav__toggle");
  const isOpen = () => document.querySelector("header.nav.is-open, #nav.open");
  // /websites: its own toggle
  const wn = document.getElementById("nav");
  if (wn && wn.querySelector("ul") && !wn.querySelector(".gnav-toggle")) {
    const ul = wn.querySelector("ul"); ul.id = ul.id || "gmenu";
    const b = document.createElement("button");
    b.className = "gnav-toggle"; b.type = "button"; b.setAttribute("aria-label", "Menu"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", ul.id);
    const bars = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const cross = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    b.innerHTML = bars;
    wn.querySelector(".wrap").appendChild(b);
    const set = o => { wn.classList.toggle("open", o); b.setAttribute("aria-expanded", String(o)); b.innerHTML = o ? cross : bars; };
    b.addEventListener("click", () => set(!wn.classList.contains("open")));
    ul.addEventListener("click", e => { if (e.target.closest("a")) set(false); });
    window.__gnavClose = () => set(false);
  }
  const close = () => {
    if (document.querySelector("header.nav.is-open") && sys) sys.click();
    if (document.querySelector("#nav.open") && window.__gnavClose) window.__gnavClose();
  };
  document.addEventListener("click", e => { if (isOpen() && !e.target.closest("header.nav, #nav")) close(); }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  let y0 = null;
  addEventListener("scroll", () => { if (!isOpen()) { y0 = null; return; } if (y0 === null) y0 = scrollY; else if (Math.abs(scrollY - y0) > 60) { close(); y0 = null; } }, { passive: true });
})();
