// 13 Dec 2026: inline contact form, same FormSubmit inbox as /quote (subject "Quick quote:" so quote_inbox.py picks it up).
const ENDPOINT = "https://formsubmit.co/ajax/hello@hameed.pro";
document.querySelectorAll("form.cform").forEach(form => {
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const err = form.querySelector(".cf-err"); err.hidden = true;
    if (form.querySelector('[name="_honey"]').value) return;
    const d = {};
    form.querySelectorAll("input[name]:not([name=_honey]), select[name], textarea[name]").forEach(el => { if (el.value.trim()) d[el.name] = el.value.trim(); });
    if (!d.Name || !d.Business) { err.textContent = "Please add your name and business name."; err.hidden = false; return; }
    if (!d.Phone && !d.Email) { err.textContent = "Please add a phone number or an email so I can reply."; err.hidden = false; return; }
    const subject = "Quick quote: " + d.Business;
    const data = { "Quote type": "Quick", "Sent from": form.dataset.from || location.pathname, ...d };
    const btn = form.querySelector("button"); btn.disabled = true; const label = btn.textContent; btn.textContent = "Sending...";
    try {
      const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ _subject: subject, _template: "table", ...data }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) !== "true") throw new Error("failed");
      const name = (d.Name || "").replace(/[<>&"]/g, "");
      form.innerHTML = `<div class="cf-done"><h3>Thank you, ${name}.</h3><p class="cf-sub">I've got your message and I'll reply within one working day, usually sooner.</p></div>`;
    } catch {
      const body = Object.entries(data).map(([k, v]) => k + ": " + v).join("\n");
      err.innerHTML = 'That didn\'t send. You can <a href="mailto:hello@hameed.pro?subject=' + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body) + '">email it to me instead</a>, everything is filled in.';
      err.hidden = false; btn.disabled = false; btn.textContent = label;
    }
  });
});
