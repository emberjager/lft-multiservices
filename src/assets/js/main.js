/* LFT Multi-Services · petits comportements du site. Tout fonctionne aussi sans ce fichier. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fr = document.documentElement.lang === "fr";

  /* Menu */
  const burg = $(".burg"), menu = $("#menu");
  if (burg && menu) {
    const set = (on) => { menu.classList.toggle("on", on); burg.setAttribute("aria-expanded", on); };
    burg.addEventListener("click", () => set(!menu.classList.contains("on")));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("on")) { set(false); burg.focus(); } });
    document.addEventListener("click", (e) => { if (!menu.contains(e.target) && !burg.contains(e.target)) set(false); });
  }

  /* Avant / après */
  document.addEventListener("input", (e) => {
    const r = e.target;
    if (r.matches(".ba input[type=range]")) r.closest(".ba").style.setProperty("--x", r.value + "%");
  });
  /* Glisser au doigt ou à la souris, n'importe où sur la photo (le curseur reste utilisable au clavier). */
  $$(".ba").forEach((ba) => {
    const r = $("input", ba);
    let on = false, x0 = 0, y0 = 0, drag = false;
    const go = (cx) => {
      const b = ba.getBoundingClientRect();
      const v = Math.max(0, Math.min(100, ((cx - b.left) / b.width) * 100));
      ba.style.setProperty("--x", v + "%"); r.value = Math.round(v);
    };
    const car = ba.closest(".car");   /* dans le carrousel, on glisse depuis la ligne, sinon on fait défiler les cartes */
    ba.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || (car && !e.target.closest(".ln"))) return;
      on = true; drag = e.pointerType === "mouse" || !!car; x0 = e.clientX; y0 = e.clientY;
      if (drag) { if (!car) go(e.clientX); e.preventDefault(); try { ba.setPointerCapture(e.pointerId); } catch (_) {} }
    });
    ba.addEventListener("pointermove", (e) => {
      if (!on) return;
      if (!drag) {
        const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0);
        if (dy > dx && dy > 6) { on = false; return; }   /* geste vertical : on laisse défiler la page */
        if (dx > 6) { drag = true; try { ba.setPointerCapture(e.pointerId); } catch (_) {} }
      }
      if (drag) go(e.clientX);
    });
    const stop = (e) => { if (on && !drag && e.type === "pointerup") go(e.clientX); on = drag = false; };
    ["pointerup", "pointercancel"].forEach((t) => ba.addEventListener(t, stop));
  });

  /* Filtres des réalisations + carrousel */
  $$("[data-filter]").forEach((box) => {
    const chips = $$(".chip", box), items = $$("figure[data-c]", box), car = $(".car", box);
    chips.forEach((c) => c.addEventListener("click", () => {
      chips.forEach((x) => { x.classList.toggle("on", x === c); x.setAttribute("aria-pressed", x === c); });
      items.forEach((f) => { f.hidden = !!c.dataset.f && f.dataset.c !== c.dataset.f; });
      if (car) car.scrollTo({ left: 0 });
    }));
    $$("[data-car]", box).forEach((b) => b.addEventListener("click", () => {
      car.scrollBy({ left: Number(b.dataset.car) * car.clientWidth * 0.8, behavior: "smooth" });
    }));
  });

  /* Adresse de la page « merci » pour les formulaires */
  $$("form[action*='formsubmit'],form[action*='script.google']").forEach((f) => {
    const link = $("#merci", f) || $(".merci", f), next = $("[name=_next]", f);
    if (link && next) next.value = new URL(link.getAttribute("href"), location.href).href;
  });

  /* Envoi par le script Google de Fab (adresse script.google.com) : sans quitter la page,
     avec un message clair si l'envoi échoue. Le formulaire reste rempli. */
  const TEL = (($(".fab a[href^='tel:']") || {}).href) || "", WA = (($(".fab a[href*='wa.me']") || {}).href) || "";
  const enBase64 = (f) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = ko; r.readAsDataURL(f); });
  const parGoogle = (f) => /script\.google\.com/.test(f.action);
  const envoyer = async (f, btn, avant, apres) => {
    const err = $(".send-err", f), lib = btn.textContent;
    err.hidden = true;
    btn.disabled = true; btn.setAttribute("aria-busy", "true");
    const ph = $("input[type=file]", f), nb = ph ? ph.files.length : 0;
    btn.textContent = nb ? (fr ? `Envoi de la demande et de ${nb} photo(s)…` : `Sending request and ${nb} photo(s)…`) : (fr ? "Envoi en cours…" : "Sending…");
    const champs = [];
    $$("input,select,textarea", f).forEach((el) => {
      if (!el.name || el.type === "file" || el.name === "Travaux_choix" || ((el.type === "checkbox" || el.type === "radio") && !el.checked)) return;
      champs.push([el.name, el.value]);
    });
    if (avant) avant(champs);
    const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), 90000);
    try {
      const fichiers = [];
      for (const p of ph ? [...ph.files] : []) fichiers.push({ name: p.name, type: p.type, data: await enBase64(p) });
      const r = await fetch(f.action, { method: "POST", body: JSON.stringify({ champs, fichiers }), headers: { "Content-Type": "text/plain;charset=utf-8" }, signal: stop.signal });
      const j = await r.json();
      if (!j.ok) throw new Error(j.message || "refus");
      const suite = $("[name=_next]", f);
      location.href = (suite && suite.value) || "/";
    } catch (x) {
      btn.disabled = false; btn.removeAttribute("aria-busy"); btn.textContent = lib;
      if (apres) apres();
      err.replaceChildren();
      err.append(fr ? "L'envoi n'a pas abouti (connexion lente ou coupée). Vos réponses sont conservées : réessayez, ou contactez-nous directement." : "Sending failed (slow or lost connection). Your answers are kept: try again, or contact us directly.");
      const d = document.createElement("div"); d.className = "cta";
      [[TEL, fr ? "Appeler" : "Call", "btn"], [WA, "WhatsApp", "btn o"]].forEach(([h, t, c]) => { if (!h) return; const a = document.createElement("a"); a.href = h; a.textContent = t; a.className = c; d.append(a); });
      err.append(d); err.hidden = false; err.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally { clearTimeout(minuteur); }
  };
  $$("form[data-simple]").forEach((f) => f.addEventListener("submit", (e) => {
    if (!parGoogle(f)) return;
    e.preventDefault();
    if (!f.reportValidity()) return;
    envoyer(f, $("[type=submit]", f));
  }));

  /* Formulaire de devis en 3 étapes */
  const form = $("#devis");
  if (!form) return;
  const steps = $$(".step", form), dots = $$(".fsteps li", form);
  const back = $("[data-st='-1']", form), next = $("[data-st='1']", form), send = $("#send", form);
  const boxes = $$("[name=Travaux_choix]", form), tyErr = $("#ty-err"), sendErr = $("#send-err");
  let cur = 0;

  const show = (n, scroll = true) => {
    cur = n;
    steps.forEach((s, i) => s.classList.toggle("on", i === n));
    dots.forEach((d, i) => d.classList.toggle("on", i <= n));
    back.style.visibility = n ? "visible" : "hidden";
    next.hidden = n === steps.length - 1;
    send.hidden = n !== steps.length - 1;
    if (scroll) form.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const valid = (n) => {
    if (n === 0) {
      const ok = boxes.some((b) => b.checked);
      tyErr.hidden = ok;
      if (!ok) boxes[0].focus();
      return ok;
    }
    for (const el of $$("input,select,textarea", steps[n])) {
      if (!el.checkValidity()) { el.setAttribute("aria-invalid", "true"); el.reportValidity(); return false; }
      el.removeAttribute("aria-invalid");
    }
    return true;
  };
  boxes.forEach((b) => b.addEventListener("change", () => { if (boxes.some((x) => x.checked)) tyErr.hidden = true; }));
  next.addEventListener("click", () => { if (valid(cur)) show(cur + 1); });
  back.addEventListener("click", () => show(Math.max(0, cur - 1)));
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && cur < steps.length - 1) { e.preventDefault(); next.click(); }
  });
  show(0, false);

  /* Photos : 5 maximum, réduites avant l'envoi pour rester sous la limite d'envoi */
  const file = $("#f-ph"), thumbs = $("#thumbs"), info = $("#ph-info");
  const MAX = 5, LIMIT = 9.5e6;
  const shrink = async (f) => {
    if (!f.type.startsWith("image/") || f.size < 700e3) return f;
    try {
      const bmp = await createImageBitmap(f);
      const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
      return blob && blob.size < f.size ? new File([blob], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
    } catch { return f; }
  };
  if (file) file.addEventListener("change", async () => {
    let list = [...file.files];
    const trop = list.length > MAX;
    list = list.slice(0, MAX);
    info.textContent = fr ? "Préparation des photos…" : "Preparing photos…";
    const out = await Promise.all(list.map(shrink));
    try { const dt = new DataTransfer(); out.forEach((f) => dt.items.add(f)); file.files = dt.files; } catch { /* navigateur ancien : on garde les originaux */ }
    thumbs.replaceChildren(...out.map((f) => { const li = document.createElement("li"), im = document.createElement("img"); im.src = URL.createObjectURL(f); im.alt = f.name; li.append(im); return li; }));
    const total = out.reduce((n, f) => n + f.size, 0);
    info.textContent = (trop ? (fr ? `Seules les ${MAX} premières photos seront envoyées. ` : `Only the first ${MAX} photos will be sent. `) : "")
      + (total > LIMIT ? (fr ? "Les photos sont trop lourdes : retirez-en une ou deux." : "The photos are too large: remove one or two.") : (fr ? `${out.length} photo(s) prête(s).` : `${out.length} photo(s) ready.`));
  });

  form.addEventListener("submit", (e) => {
    if (!valid(0)) { e.preventDefault(); show(0); return; }
    if (!valid(2)) { e.preventDefault(); return; }
    if (file && [...file.files].reduce((n, f) => n + f.size, 0) > LIMIT) {
      e.preventDefault(); show(1); sendErr.hidden = false;
      sendErr.textContent = fr ? "Les photos sont trop lourdes. Retirez-en une ou envoyez-les ensuite par WhatsApp." : "The photos are too large. Remove one, or send them afterwards by WhatsApp.";
      return;
    }
    $("[name=Travaux]", form).value = boxes.filter((b) => b.checked).map((b) => b.value).join(", ");
    if (parGoogle(form)) { e.preventDefault(); envoyer(form, send); return; }
    boxes.forEach((b) => (b.disabled = true));
    if (file && !file.files.length) file.disabled = true;
    send.disabled = true;
    send.textContent = fr ? "Envoi en cours…" : "Sending…";
  });
  /* Retour arrière depuis la page merci : on réactive tout */
  window.addEventListener("pageshow", () => { boxes.forEach((b) => (b.disabled = false)); if (file) file.disabled = false; send.disabled = false; send.textContent = fr ? "Envoyer ma demande" : "Send my request"; });
})();

/* Application : hors ligne + bouton « Installer l'application » */
(() => {
  const man = document.querySelector('link[rel="manifest"]');
  if (man && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register(new URL("sw.js", man.href)).catch(() => {}));
  }
  const installee = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const btns = [...document.querySelectorAll(".m-app")];
  if (installee || !btns.length) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const show = (fn) => btns.forEach((b) => { b.hidden = false; b.onclick = fn; });
  // Android, ordinateur (Chrome, Edge, Samsung) : la vraie fenêtre d'installation
  let evt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    if (ios) return;
    e.preventDefault(); evt = e;
    show(async () => { evt.prompt(); const r = await evt.userChoice; if (r.outcome === "accepted") btns.forEach((b) => (b.hidden = true)); evt = null; });
  });
  window.addEventListener("appinstalled", () => btns.forEach((b) => (b.hidden = true)));
  // iPhone / iPad : Apple n'a pas de bouton, on explique les 3 gestes
  const dlg = document.querySelector(".app-ios");
  if (ios && dlg && dlg.showModal) show(() => dlg.showModal());
})();
