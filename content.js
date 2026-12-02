(() => {
  if (window.__tafLoaded) return;
  window.__tafLoaded = true;

  // ---------- profile field rules (order matters: first match wins) ----------
  const RULES = [
    { key: "considerOther", re: /consider me for other|other job opportunities/ },
    { key: "sponsorship", re: /sponsorship|require.{0,20}sponsor/ },
    { key: "prevEmployed", re: /previously (been )?(employed|worked) (by|for|at) tesla|ever worked (for|at) tesla/ },
    { key: "formerIntern", re: /(former|current).{0,10}intern\b|intern or contractor/ },
    { key: "currentStudent", re: /current(ly)? (a )?(university |college )?student|currently enrolled/ },
    { key: "textConsent", re: /text messages|\bsms\b/ },
    { key: "noticePeriod", re: /notice period/ },
    { key: "internshipStart", re: /(start|begin).{0,20}(internship|co-?op)|(internship|co-?op).{0,20}start/ },
    { key: "internshipMonths", re: /how many months|months.{0,30}(internship|co-?op)|(internship|co-?op).{0,20}(length|duration)/ },
    { key: "fullTimeInternship", re: /full[- ]?time.{0,20}(internship|co-?op)|available.{0,20}full[- ]?time/ },
    { key: "thesisRequired", re: /thesis|report for your (university|school)/ },
    { key: "coopTerm", re: /(internship|co-?op) term|which term|what term/ },
    { key: "firstName", ac: ["given-name"], re: /\b(legal\s+)?first\s*name|given\s*name/ },
    { key: "lastName", ac: ["family-name"], re: /\b(legal\s+)?last\s*name|surname|family\s*name/ },
    { key: "preferredName", re: /preferred\s*(first\s*)?name|nick\s*name/ },
    { key: "fullName", ac: ["name"], re: /^\*?\s*(full\s*|your\s*|legal\s*)?name\s*\*?$|full\s*name|legal\s*(full\s*)?name|signature/ },
    { key: "email", ac: ["email"], re: /e-?mail/ },
    { key: "phoneType", re: /(phone|contact)\s*(number\s*)?type|type\s*of\s*phone/ },
    { key: "phone", ac: ["tel", "tel-national"], re: /phone|mobile|cell/ },
    { key: "linkedin", re: /linked\s*in/ },
    { key: "github", re: /github/ },
    { key: "website", ac: ["url"], re: /website|portfolio|personal\s*(site|url)/ },
    { key: "address", ac: ["street-address", "address-line1"], re: /street|address\s*(line)?\s*1?$|^address/ },
    { key: "country", ac: ["country", "country-name"], re: /\bcountry\b(?!\s*code)|nation of residence/ },
    { key: "city", ac: ["address-level2"], re: /\bcity\b|town/ },
    { key: "state", ac: ["address-level1"], re: /\bstate\b|province|region/ },
    { key: "postalCode", ac: ["postal-code"], re: /zip|postal/ },
    { key: "school", re: /school|university|college|institution/ },
    { key: "degree", re: /\bdegree\b/ },
    { key: "major", re: /major|field\s*of\s*study|discipline|concentration/ },
    { key: "gradDate", re: /graduat/ },
    { key: "gpa", re: /\bgpa\b|grade\s*point/ },
    { key: "currentCompany", ac: ["organization"], re: /current\s*(company|employer)|company\s*name|^employer/ },
    { key: "currentTitle", ac: ["organization-title"], re: /current\s*(job\s*)?(title|role|position)|job\s*title/ },
    { key: "howHeard", re: /how\s*did\s*you\s*(hear|find|learn)/ },
    { key: "salary", re: /salary|compensation|pay\s*expectation/ },
    { key: "startDate", re: /start\s*date|available\s*to\s*start|earliest.*start/ },
    { key: "gender", re: /\bgender\b|\bsex\b/ },
    { key: "hispanic", re: /hispanic|latin[oax]/ },
    { key: "race", re: /\brace\b|ethnic/ },
    { key: "veteran", re: /veteran/ },
    { key: "disability", re: /disabilit/ }
  ];

  // Tesla's form uses stable field names — match these first, before guessing from labels
  const TESLA_NAMES = {
    "personal.firstName": "firstName", "personal.lastName": "lastName", "personal.preferredName": "preferredName",
    "personal.phone": "phone", "personal.phoneType": "phoneType", "personal.email": "email", "personal.country": "country",
    "job.jobAvailabilityToStartInternship": "internshipStart", "job.jobInternshipDuration": "internshipMonths",
    "job.jobInternshipType": "fullTimeInternship", "job.jobInternshipThesis": "thesisRequired",
    "legal.legalNoticePeriod": "noticePeriod", "legal.legalConsiderOtherPositions": "considerOther",
    "legal.legalImmigrationSponsorship": "sponsorship", "legal.legalFormerTeslaEmployee": "prevEmployed",
    "legal.legalFormerTeslaInternOrContractor": "formerIntern", "legal.legalUniversityStudent": "currentStudent",
    "legal.legalReceiveNotifications": "textConsent", "legal.legalAcknowledgmentName": "fullName",
    "legal.legalUniversityAnticipatedGraduationDate": "gradDate",
    "personal.profileLinks[0].link": "linkedin", "personal.profileLinks[0].type": "linkedinType"
  };
  function valueForKey(key, data) {
    const p = data.profile || {};
    if (key === "fullName") return (p.legalName || [p.firstName, p.lastName].filter(Boolean).join(" ") || null);
    if (key === "linkedinType") return p.linkedin ? "LinkedIn" : null;
    return p[key] || null;
  }

  // Tesla's LinkedIn box only exists after clicking "Add Profile Link"
  async function openProfileLink(data) {
    if (!data.profile?.linkedin || document.querySelector('[name^="personal.profileLinks"]')) return;
    const btn = [...document.querySelectorAll("button")].find((b) => /add profile link/i.test(b.innerText));
    if (btn) { btn.click(); await sleep(400); }
  }

  // Tesla design-system date picker: readonly input + calendar popup
  async function pickTdsDate(input, iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const target = new Date(y, m - 1, 1);
    const item = input.closest(".tds-form-item") || input.parentElement;
    const tip = () => item.querySelector(".tds-date-picker-tooltip") || document.querySelector(".tds-date-picker-tooltip--open, .tds-tooltip--open.tds-date-picker-tooltip");
    const trigger = item.querySelector(".tds-form-input-trailing button") || input;
    if (!tip()?.className.includes("--open")) { trigger.click(); await sleep(350); }
    const dp = (tip() || document).querySelector(".tds-date-picker");
    if (!dp) return false;
    for (let i = 0; i < 60; i++) {
      const cur = new Date(dp.querySelector(".tds-date-picker-month label").innerText.trim() + " 1");
      if (cur.getFullYear() === target.getFullYear() && cur.getMonth() === target.getMonth()) break;
      const [prev, next] = dp.querySelectorAll(".tds-date-picker-month button");
      (cur < target ? next : prev).click();
      await sleep(80);
    }
    const btn = [...dp.querySelectorAll(".tds-date-picker-days-grid button")]
      .find((b) => !b.className.includes("not-this-month") && b.innerText.trim() === String(d));
    if (!btn || btn.disabled) { document.body.click(); return false; }
    btn.click(); await sleep(250);
    return !!input.value;
  }

  const norm = (s) => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

  function controlsIn(node) {
    return [...node.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea, [role=combobox], button[aria-haspopup=listbox]")];
  }

  function labelFor(el) {
    const parts = [];
    const aria = el.getAttribute("aria-label");
    if (aria) parts.push(aria);
    const lb = el.getAttribute("aria-labelledby");
    if (lb) lb.split(/\s+/).forEach((id) => { const n = document.getElementById(id); if (n) parts.push(n.innerText); });
    if (el.id) { try { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) parts.push(l.innerText); } catch {} }
    const wrap = el.closest("label"); if (wrap) parts.push(wrap.innerText);
    if (!parts.join("").trim()) {
      // walk up until we hit a container that holds only this one control
      let n = el.parentElement;
      for (let i = 0; i < 5 && n; i++, n = n.parentElement) {
        const others = controlsIn(n).filter((c) => c !== el && !(c.type === "radio" && c.name && c.name === el.name));
        if (others.length) break;
        const t = (n.innerText || "").trim();
        if (t) { parts.push(t); break; }
      }
    }
    if (el.placeholder) parts.push(el.placeholder);
    if (!parts.join("").trim()) parts.push(el.name || "", el.id || "");
    return norm(parts.join(" ").slice(0, 300));
  }

  function groupQuestion(radio) {
    const fs = radio.closest("fieldset");
    if (fs) { const lg = fs.querySelector("legend"); if (lg) return norm(lg.innerText); }
    const rg = radio.closest("[role=radiogroup]");
    if (rg) { const t = rg.getAttribute("aria-label") || (rg.getAttribute("aria-labelledby") && document.getElementById(rg.getAttribute("aria-labelledby"))?.innerText); if (t) return norm(t); }
    // container holding the whole group
    let n = radio.parentElement;
    for (let i = 0; i < 6 && n; i++, n = n.parentElement) {
      const radios = n.querySelectorAll(`input[type=radio][name="${CSS.escape(radio.name)}"]`);
      const others = controlsIn(n).filter((c) => !(c.type === "radio" && c.name === radio.name));
      if (others.length) break;
      if (radios.length > 1 && (n.innerText || "").length > 0) return norm(n.innerText.slice(0, 300));
    }
    return "";
  }

  function bestOption(options, value) {
    const v = norm(value);
    if (!v) return null;
    const items = options.map((o) => ({ o, t: norm(o.text) })).filter((x) => x.t && !/^-*\s*(select|choose|please)/.test(x.t));
    return (items.find((x) => x.t === v) || items.find((x) => x.t.startsWith(v)) ||
            items.find((x) => x.t.includes(v)) || items.find((x) => v.includes(x.t) && x.t.length > 2) || {}).o || null;
  }

  function fmtDate(iso, el) {
    const [y, m, d] = iso.split("-").map(Number);
    const hint = `${el.placeholder || ""} ${el.value || ""}`.toLowerCase();
    const pad = (n) => String(n).padStart(2, "0");
    if (/mm\/dd\/yyyy|^\s*\d{2}\/\d{2}\/\d{4}/.test(hint)) return `${pad(m)}/${pad(d)}/${y}`;
    if (/dd\/mm\/yyyy/.test(hint)) return `${pad(d)}/${pad(m)}/${y}`;
    if (/yyyy-mm-dd/.test(hint)) return iso;
    return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }

  function setNative(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
  }

  function clickLike(el) {
    ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((t) =>
      el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })));
  }

  async function pickFromListbox(value) {
    await sleep(350);
    const opts = [...document.querySelectorAll("[role=option], [role=listbox] li")].filter(visible)
      .map((n) => ({ n, text: n.innerText }));
    const hit = bestOption(opts, value);
    if (hit) { clickLike(hit.n); return true; }
    return false;
  }

  function mark(el, ok) {
    el.dataset.tafFilled = ok ? "1" : "miss";
    el.style.outline = ok ? "2px solid #22c55e" : "2px solid #f59e0b";
    el.style.outlineOffset = "1px";
  }

  function answerFor(label, data) {
    for (const r of data.qa || []) {
      if (!r.match || !r.answer) continue;
      const keys = r.match.split(",").map(norm).filter(Boolean);
      if (keys.some((k) => label.includes(k))) return r.answer;
    }
    const p = data.profile || {};
    for (const rule of RULES) {
      if (!rule.re.test(label)) continue;
      if (rule.key === "fullName") return (p.legalName || [p.firstName, p.lastName].filter(Boolean).join(" ") || null);
      return p[rule.key] || null;
    }
    return null;
  }

  function answerByAutocomplete(el, data) {
    const ac = (el.getAttribute("autocomplete") || "").toLowerCase().split(/\s+/).pop();
    if (!ac || ac === "off" || ac === "on") return null;
    const p = data.profile || {};
    for (const rule of RULES) if (rule.ac && rule.ac.includes(ac)) {
      if (rule.key === "fullName") return (p.legalName || [p.firstName, p.lastName].filter(Boolean).join(" ") || null);
      return p[rule.key] || null;
    }
    return null;
  }

  async function attachResume(input, data) {
    if (!data.resume?.dataB64) return false;
    const bin = atob(data.resume.dataB64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const file = new File([bytes], data.resume.name, { type: data.resume.type || "application/pdf" });
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  let running = false;
  async function fill({ manual = false } = {}) {
    if (running) return;
    running = true;
    try {
      const data = await chrome.storage.local.get(["profile", "qa", "resume", "overwrite"]);
      let filled = 0, missed = 0, attached = "";
      const overwrite = manual && data.overwrite;
      await openProfileLink(data);

      // text / select / textarea / custom dropdowns
      for (const el of controlsIn(document)) {
        const isTdsDate = el.classList?.contains("tds-form-input-date");
        if (!visible(el) || el.disabled || (el.readOnly && el.tagName !== "BUTTON" && !isTdsDate)) continue;
        if (el.dataset.tafFilled === "1") continue;
        const type = (el.type || "").toLowerCase();
        if (type === "radio" || type === "checkbox") continue;

        const label = labelFor(el);

        if (type === "file") {
          if (/resume|cv|curriculum/.test(label) || /resume|cv/i.test(el.name || el.id || "") ||
              (el.accept || "").includes("pdf")) {
            if (el.files?.length && !overwrite) continue;
            if (await attachResume(el, data)) {
              mark(el.closest("div") || el, true); el.dataset.tafFilled = "1"; filled++;
              const f = el.files?.[0];
              attached = f ? `${f.name} (${Math.round(f.size / 1024)} KB)` : data.resume.name;
            }
          }
          continue;
        }

        const mapped = TESLA_NAMES[el.name];
        let value = mapped ? valueForKey(mapped, data) : (answerByAutocomplete(el, data) || answerFor(label, data));
        if (isTdsDate) {
          if (el.value && !overwrite) continue;
          const my = value && value.match(/^(\d{1,2})\/(\d{4})$/); // "04/2028" -> 2028-04-01
          if (my) value = `${my[2]}-${my[1].padStart(2, "0")}-01`;
          if (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && await pickTdsDate(el, value)) { mark(el, true); filled++; }
          else { mark(el, false); missed++; }
          continue;
        }
        if (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && el.type !== "date") value = fmtDate(value, el);
        if (!value) { if (el.required || el.getAttribute("aria-required") === "true") { mark(el, false); missed++; } continue; }

        if (el.tagName === "SELECT") {
          const cur = norm(el.options[el.selectedIndex]?.text);
          if (el.value && el.selectedIndex > 0 && !/^-*\s*(select|choose|please)/.test(cur) && !overwrite) continue;
          const opt = bestOption([...el.options], value);
          if (opt) { setNative(el, opt.value); mark(el, true); filled++; } else { mark(el, false); missed++; }
        } else if (el.tagName === "BUTTON") {
          clickLike(el);
          if (await pickFromListbox(value)) { mark(el, true); filled++; } else { document.body.click(); mark(el, false); missed++; }
        } else if (el.getAttribute("role") === "combobox" || el.getAttribute("aria-autocomplete") === "list") {
          if (el.value && !overwrite) continue;
          el.focus(); clickLike(el); setNative(el, value);
          if (await pickFromListbox(value)) { mark(el, true); filled++; } else { mark(el, true); filled++; }
        } else {
          if (el.value && !overwrite) continue;
          setNative(el, value); mark(el, true); filled++;
        }
      }

      // radio groups
      const groups = {};
      document.querySelectorAll("input[type=radio]").forEach((r) => { if (r.name && visible(r) || r.name) (groups[r.name] ||= []).push(r); });
      for (const radios of Object.values(groups)) {
        if (radios.some((r) => r.checked) && !overwrite) continue;
        const mappedKey = TESLA_NAMES[radios[0].name];
        const q = mappedKey ? "" : groupQuestion(radios[0]);
        const value = mappedKey ? valueForKey(mappedKey, data) : (q && answerFor(q, data));
        if (!value) continue;
        const opts = radios.map((r) => ({ r, text: labelOfRadio(r) }));
        const hit = bestOption(opts, value);
        if (hit) { hit.r.click(); mark(hit.r.closest("label") || hit.r, true); filled++; }
      }

      // acknowledgement boxes (opt-in via profile.autoAck)
      if ((data.profile || {}).autoAck === "Yes") {
        const ACK = /i have read|acknowledge and agree|agree to be bound|i certify|i agree/;
        const singles = Object.values(groups).filter((g) => g.length === 1).flat();
        for (const cb of [...document.querySelectorAll("input[type=checkbox]"), ...singles]) {
          if (cb.checked || cb.disabled) continue;
          const t = norm(labelOfRadio(cb)) || labelFor(cb);
          if (ACK.test(t)) { cb.click(); mark(cb.closest("label") || cb, true); filled++; }
        }
      }

      if (manual || filled) toast(`Filled ${filled} field${filled === 1 ? "" : "s"}` +
        (missed ? ` · ${missed} need you (orange)` : "") +
        (attached ? ` · attached ${attached}` : "") + " — review, then submit yourself.", !!attached);
    } finally { running = false; }
  }

  function labelOfRadio(r) {
    if (r.id) { try { const l = document.querySelector(`label[for="${CSS.escape(r.id)}"]`); if (l) return l.innerText; } catch {} }
    const wrap = r.closest("label"); if (wrap) return wrap.innerText;
    return r.getAttribute("aria-label") || r.value || (r.parentElement?.innerText ?? "");
  }

  function toast(msg, long = false) {
    if (window.top !== window) return;
    let t = document.getElementById("__taf_toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "__taf_toast";
      Object.assign(t.style, { position: "fixed", bottom: "20px", right: "20px", zIndex: 2147483647, background: "#16161B", border: "1px solid #2BF35C",
        color: "#fff", padding: "10px 14px", borderRadius: "8px", font: "13px system-ui", boxShadow: "0 4px 14px rgba(0,0,0,.3)" });
      document.body.appendChild(t);
    }
    t.textContent = "gigafill · " + msg;
    clearTimeout(t._h); t._h = setTimeout(() => t.remove(), long ? 9000 : 4500);
  }

  window.__tafFill = fill;

  // Auto mode: fill new steps of multi-page forms as they render
  chrome.storage.local.get("autoFill").then(({ autoFill }) => {
    if (!autoFill || !/tesla\.com$/.test(location.hostname)) return;
    let h;
    const kick = () => { clearTimeout(h); h = setTimeout(() => { if (document.querySelector("form, input")) fill(); }, 1200); };
    new MutationObserver(kick).observe(document.documentElement, { childList: true, subtree: true });
    kick();
  });
})();
