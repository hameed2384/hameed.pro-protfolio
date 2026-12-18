/* morph.js: smooth submit buttons (sir's ref, 18 Dec: a code box that shimmers while it checks,
   shakes when wrong and folds into a tick when right).
   Morph(btn).busy()  -> label blurs out, a light sheen sweeps the button
   Morph(btn).ok()    -> the button folds into a circle, turns green, a tick draws itself (resolves when done)
   Morph(btn).fail()  -> a short damped shake, a red flash, the label comes back
   Morph.shake(el)    -> the same shake on any field
   Reduced motion: states change instantly, nothing moves. */
(function () {
  if (window.Morph) return;
  const css = `
.mx{position:relative;overflow:hidden;isolation:isolate;transition:width .52s cubic-bezier(.65,0,.35,1),padding .52s cubic-bezier(.65,0,.35,1),background-color .3s ease,border-radius .52s cubic-bezier(.65,0,.35,1),transform .15s ease}
.mx>.mx-l{display:inline-flex;align-items:center;gap:inherit;transition:opacity .22s ease,filter .22s ease,transform .22s ease}
.mx.is-busy>.mx-l,.mx.is-ok>.mx-l{opacity:0;filter:blur(6px);transform:scale(.92)}
.mx-sheen{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .2s ease;
  background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.38) 50%,transparent 70%);background-size:250% 100%;z-index:1}
.mx.is-busy .mx-sheen{opacity:1;animation:mx-sheen 1.1s linear infinite}
.mx-dots{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:5px;opacity:0;transition:opacity .2s ease;z-index:2}
.mx-dots i{width:6px;height:6px;border-radius:50%;background:currentColor;animation:mx-dot 1s ease-in-out infinite}
.mx-dots i:nth-child(2){animation-delay:.15s}.mx-dots i:nth-child(3){animation-delay:.3s}
.mx.is-busy .mx-dots{opacity:1}
.mx.is-ok{background:#1fae54!important;border-color:#1fae54!important;color:#fff!important;padding:0!important;border-radius:999px!important}
.mx.is-busy::after,.mx.is-ok::after{opacity:0;transition:opacity .2s ease}
.mx-tick{position:absolute;inset:0;margin:auto;width:58%;height:58%;z-index:3;overflow:visible}
.mx-tick path{fill:none;stroke:#fff;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:30;stroke-dashoffset:30}
.mx.is-ok .mx-tick path{animation:mx-draw .42s cubic-bezier(.65,0,.35,1) .38s forwards}
.mx.is-ok{animation:mx-pop .5s cubic-bezier(.34,1.56,.64,1) .5s both}
.mx.is-fail{animation:mx-shake .44s cubic-bezier(.36,.07,.19,.97) both}
.mx.is-fail::before{content:"";position:absolute;inset:0;background:#e5484d;z-index:0;animation:mx-flash .7s ease both;pointer-events:none}
.mx-shake{animation:mx-shake .44s cubic-bezier(.36,.07,.19,.97) both}
@keyframes mx-sheen{from{background-position:150% 0}to{background-position:-100% 0}}
@keyframes mx-dot{0%,80%,100%{transform:translateY(0);opacity:.45}40%{transform:translateY(-4px);opacity:1}}
@keyframes mx-draw{to{stroke-dashoffset:0}}
@keyframes mx-pop{0%{transform:scale(1)}40%{transform:scale(1.08)}100%{transform:scale(1)}}
@keyframes mx-shake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-7px)}40%,60%{transform:translateX(7px)}}
@keyframes mx-flash{0%{opacity:0}20%{opacity:.85}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.mx,.mx *,.mx::before{transition:none!important;animation:none!important}
  .mx.is-ok .mx-tick path{stroke-dashoffset:0}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, still() ? 0 : ms));

  function prep(btn) {
    if (btn._mx) return btn._mx;
    btn.classList.add("mx");
    const label = document.createElement("span"); label.className = "mx-l";
    while (btn.firstChild) label.appendChild(btn.firstChild);
    btn.appendChild(label);
    btn.insertAdjacentHTML("beforeend", '<span class="mx-sheen" aria-hidden="true"></span><span class="mx-dots" aria-hidden="true"><i></i><i></i><i></i></span>');
    const api = {
      busy() {
        btn.style.width = btn.offsetWidth + "px";
        btn.disabled = true; btn.setAttribute("aria-busy", "true");
        btn.classList.remove("is-fail"); btn.classList.add("is-busy");
      },
      async ok() {
        btn.style.width = btn.offsetWidth + "px"; void btn.offsetWidth;
        btn.classList.remove("is-busy"); btn.classList.add("is-ok");
        btn.style.width = btn.offsetHeight + "px";
        if (!btn.querySelector(".mx-tick")) btn.insertAdjacentHTML("beforeend", '<svg class="mx-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>');
        btn.removeAttribute("aria-busy");
        await wait(1100);
      },
      async fail() {
        btn.classList.remove("is-busy", "is-fail"); void btn.offsetWidth;
        btn.classList.add("is-fail");
        btn.disabled = false; btn.removeAttribute("aria-busy");
        await wait(450);
        btn.style.width = "";
        setTimeout(() => btn.classList.remove("is-fail"), 300);
      },
      reset() {
        btn.classList.remove("is-busy", "is-ok", "is-fail");
        btn.style.width = ""; btn.disabled = false; btn.removeAttribute("aria-busy");
        btn.querySelector(".mx-tick")?.remove();
      }
    };
    return (btn._mx = api);
  }
  function Morph(btn) { return prep(btn); }
  Morph.shake = el => { if (!el || still()) return; el.classList.remove("mx-shake"); void el.offsetWidth; el.classList.add("mx-shake"); setTimeout(() => el.classList.remove("mx-shake"), 500); };
  window.Morph = Morph;
})();
