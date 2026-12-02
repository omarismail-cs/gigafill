// Profile layout mirrors Tesla's 4-step application.
// field: [key, label, kind, extra]  kind = text | email | tel | url | date | select | yn | country
const STEPS = [
  {
    id: "personal", title: "Personal information",
    sub: "Your name, contact details and resume.",
    fields: [
      ["firstName", "Legal first name", "text"],
      ["lastName", "Legal last name", "text"],
      ["legalName", "Full legal name", "text", { optional: true, wide: true, hint: "Goes in every Legal Name box. Leave it blank to use your first and last name." }],
      ["preferredName", "Preferred name", "text", { optional: true }],
      ["email", "Email", "email"],
      ["phone", "Phone number", "tel", { ph: "(613) 555-0123" }],
      ["phoneType", "Phone type", "select", { options: ["Mobile", "Landline"] }],
      ["country", "Country/region of residence", "country"],
      ["linkedin", "LinkedIn URL", "url", { ph: "https://linkedin.com/in/…", optional: true }],
      ["resume", "Resume", "resume"]
    ]
  },
  {
    id: "availability", title: "Internship availability",
    sub: "When you can start and how long you can stay.",
    fields: [
      ["internshipStart", "Available to start", "date"],
      ["internshipMonths", "Months available", "select", { options: ["1 month", "2 months", "3 months", "4 months", "5 months", "6 months", "7 months or more"] }],
      ["fullTimeInternship", "Available for a full-time internship?", "yn"],
      ["thesisRequired", "Need to write a thesis or report for school during the internship?", "yn"]
    ]
  },
  {
    id: "legal", title: "Legal questions",
    sub: "The same questions appear on every Tesla application.",
    fields: [
      ["noticePeriod", "Availability or notice period", "select", { options: ["Immediately", "In 1-2 weeks", "In 3-4 weeks", "In 5-12 weeks", "More than 12 weeks"] }],
      ["gradDate", "Expected graduation date", "date", { hint: "Asked when you're a current student" }],
      ["considerOther", "Let Tesla consider you for other roles for 36 months?", "yn"],
      ["sponsorship", "Will you now or in the future need immigration sponsorship?", "yn"],
      ["prevEmployed", "Previously employed by Tesla?", "yn"],
      ["formerIntern", "Former or current Tesla intern or contractor?", "yn"],
      ["currentStudent", "Current university student?", "yn", { hint: "You must be enrolled during the internship" }],
      ["textConsent", "Get text messages about your application?", "yn"],
      ["autoAck", "Tick the certification, privacy and arbitration boxes?", "yn", { hint: "Your legal name is filled in from above" }]
    ]
  },
  {
    id: "selfid", title: "Voluntary self-identification",
    sub: "Optional. Leave an answer blank to fill it in yourself on the form.",
    fields: [
      ["gender", "Gender", "select", { options: ["Male", "Female", "I choose not to disclose"] }],
      ["race", "Race / ethnicity", "select", { options: ["Hispanic or Latino", "White", "Black", "Asian", "Native American or Alaskan Native", "Native Hawaiian or other Pacific Islander", "Two or more races", "I choose not to disclose"] }],
      ["disability", "Disability status", "select", { options: ["Yes, I have a disability", "No, I do not have a disability", "I do not want to answer"] }],
      ["veteran", "Veteran status", "select", { options: ["I am not a protected veteran", "I identify as one or more of the classifications of protected veterans", "I choose not to disclose"], wide: true }]
    ]
  }
];

const COUNTRIES = ["Canada", "United States", "Mexico", "United Kingdom", "Germany", "India", "China", "Netherlands", "Australia"];
const DEFAULT_QA = [{ match: "18 years, at least 18", answer: "Yes" }];

const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v; else if (k.startsWith("on")) n[k] = v; else if (v != null) n.setAttribute(k, v);
  }
  kids.flat().forEach((c) => n.append(c));
  return n;
};

let values = {}, resume = null, dirty = false;

function setDirty(v = true) {
  dirty = v;
  $("save").classList.toggle("dirty", v);
  $("save").textContent = v ? "Save changes" : "Saved";
  if (v) { $("note").textContent = "You have unsaved changes."; $("note").className = "save-note"; }
  updateProgress();
}

// ---------- render ----------
function fieldNode([key, label, kind, x = {}]) {
  const set = (v) => { values[key] = v; setDirty(); };

  if (kind === "yn") {
    const yes = el("button", { type: "button" }, "Yes"), no = el("button", { type: "button" }, "No");
    const sync = () => { yes.setAttribute("aria-pressed", values[key] === "Yes"); no.setAttribute("aria-pressed", values[key] === "No"); };
    yes.onclick = () => { set(values[key] === "Yes" ? "" : "Yes"); sync(); toggleCaution(); };
    no.onclick = () => { set(values[key] === "No" ? "" : "No"); sync(); toggleCaution(); };
    sync();
    return el("div", { class: "q" }, el("p", {}, label, x.hint ? el("small", {}, x.hint) : ""), el("div", { class: "yn", role: "group", "aria-label": label }, yes, no));
  }

  if (kind === "resume") {
    const input = el("input", { type: "file", accept: ".pdf,.doc,.docx", hidden: "" });
    const name = el("b"), meta = el("small");
    const view = el("button", { type: "button", class: "view", title: "Open the exact file gigafill attaches" }, "View");
    view.onclick = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!resume) return;
      const bin = atob(resume.dataB64), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      window.open(URL.createObjectURL(new Blob([bytes], { type: resume.type || "application/pdf" })), "_blank");
    };
    const box = el("label", { class: "drop wide", id: "drop" }, el("div", { class: "ic" }, "PDF"), el("div", { class: "dt" }, name, meta), view, input);
    const show = () => {
      box.classList.toggle("has", !!resume);
      view.hidden = !resume;
      name.textContent = resume ? resume.name : "Add your resume";
      meta.textContent = resume ? `${Math.round(resume.dataB64.length * 0.75 / 1024)} KB · drop a new file to replace it` : "Drop a PDF here or click to choose one";
    };
    const read = (f) => { if (!f) return; const r = new FileReader(); r.onload = () => { resume = { name: f.name, type: f.type, dataB64: String(r.result).split(",")[1] }; show(); setDirty(); }; r.readAsDataURL(f); };
    input.onchange = (e) => read(e.target.files[0]);
    ["dragenter", "dragover"].forEach((t) => box.addEventListener(t, (e) => { e.preventDefault(); box.classList.add("over"); }));
    ["dragleave", "drop"].forEach((t) => box.addEventListener(t, (e) => { e.preventDefault(); box.classList.remove("over"); }));
    box.addEventListener("drop", (e) => read(e.dataTransfer.files[0]));
    show();
    return box;
  }

  let input;
  if (kind === "select") {
    input = el("select", {}, el("option", { value: "" }, "Choose…"), x.options.map((o) => el("option", { value: o }, o)));
  } else if (kind === "country") {
    input = el("input", { type: "text", list: "countries", placeholder: "Canada", autocomplete: "country-name" });
  } else {
    input = el("input", { type: kind, placeholder: x.ph || null });
  }
  input.value = values[key] || "";
  input.oninput = input.onchange = () => set(input.value.trim());
  return el("label", { class: "f" + (kind === "url" || x.wide ? " wide" : "") },
    el("span", {}, label, x.optional ? el("em", {}, " (optional)") : ""), input, x.hint ? el("small", { class: "fh" }, x.hint) : "");
}

function render() {
  const sheet = $("sheet"), extra = $("s-extra");
  sheet.querySelectorAll(".part:not(.extra-part)").forEach((n) => n.remove());
  STEPS.forEach((step, i) => {
    const plain = step.fields.filter((f) => f[2] !== "yn").map(fieldNode);
    const qs = step.fields.filter((f) => f[2] === "yn").map(fieldNode);
    const body = el("div", {},
      el("h2", {}, step.title), el("p", { class: "sub" }, step.sub),
      plain.length ? el("div", { class: "grid" }, plain) : "",
      qs.length ? el("div", { class: "qs" }, qs) : "");
    if (step.id === "legal") body.append(el("p", { class: "caution", id: "caution", hidden: "" },
      "Ticking these means you agree to Tesla's arbitration agreement and at-will employment terms. Read them on the form once before turning this on."));
    sheet.insertBefore(el("section", { class: "part", id: `s-${step.id}`, "data-step": i }, el("div", { class: "num", "aria-hidden": "true" }, String(i + 1)), body), extra);
  });
  sheet.append(el("datalist", { id: "countries" }, COUNTRIES.map((c) => el("option", { value: c }))));

  $("track").replaceChildren(...STEPS.map((s, i) => el("li", { id: `t-${s.id}` },
    el("a", { href: `#s-${s.id}` }, el("span", { class: "dot" }, String(i + 1)), el("span", {}, el("b", {}, s.title.replace(" information", "")), el("small", { class: "cnt" }))))));
  toggleCaution();
}

function toggleCaution() { const c = $("caution"); if (c) c.hidden = values.autoAck !== "Yes"; }

function required(step) { return step.fields.filter(([, , kind, x = {}]) => !x.optional && step.id !== "selfid"); }
function isSet([key, , kind]) { return kind === "resume" ? !!resume : !!values[key]; }

function updateProgress() {
  STEPS.forEach((s) => {
    const req = required(s), done = req.filter(isSet).length;
    const complete = s.id === "selfid" ? s.fields.some(isSet) : done === req.length;
    $(`s-${s.id}`)?.classList.toggle("complete", complete);
    const li = $(`t-${s.id}`); if (!li) return;
    li.classList.toggle("done", complete);
    li.querySelector(".cnt").textContent = s.id === "selfid" ? (complete ? "Answered" : "Optional") : `${done} of ${req.length} answered`;
  });
}

// ---------- extra rules ----------
function ruleRow(r = { match: "", answer: "" }, focus = false) {
  const m = el("input", { class: "m", placeholder: "Keywords, comma separated", "aria-label": "Question keywords" });
  const a = el("input", { class: "a", placeholder: "Answer", "aria-label": "Answer" });
  m.value = r.match; a.value = r.answer;
  m.oninput = a.oninput = () => { setDirty(); countRules(); };
  const row = el("div", { class: "rule-row" }, m, a, el("button", { class: "x", type: "button", "aria-label": "Remove rule", onclick: () => { row.remove(); setDirty(); countRules(); } }, "×"));
  $("qa").append(row);
  if (focus) m.focus();
}
function rules() { return [...$("qa").children].map((r) => ({ match: r.querySelector(".m").value.trim(), answer: r.querySelector(".a").value.trim() })).filter((r) => r.match); }
function countRules() { const n = rules().filter((r) => r.answer).length; $("ruleCount").textContent = n ? `${n} active` : ""; }

// ---------- load / save ----------
const KEYS = STEPS.flatMap((s) => s.fields.map((f) => f[0])).filter((k) => k !== "resume");

async function load() {
  const d = await chrome.storage.local.get(["profile", "qa", "resume"]);
  values = Object.fromEntries(KEYS.map((k) => [k, (d.profile || {})[k] || ""]));
  if (values.gradDate && !/^\d{4}-\d{2}-\d{2}$/.test(values.gradDate)) values.gradDate = ""; // old "04/2028" format
  resume = d.resume || null;
  render();
  $("qa").replaceChildren();
  (d.qa && d.qa.length ? d.qa : DEFAULT_QA).forEach((r) => ruleRow(r));
  countRules();
  setDirty(false);
}

async function save() {
  await chrome.storage.local.set({ profile: { ...values }, qa: rules(), resume });
  setDirty(false);
  $("note").textContent = "Saved. Reload the Tesla page to use it."; $("note").className = "save-note ok";
}

$("save").onclick = save;
$("addRule").onclick = () => { ruleRow(undefined, true); setDirty(); };
document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); save(); } });
window.addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

$("export").onclick = () => {
  const blob = new Blob([JSON.stringify({ profile: values, qa: rules() }, null, 2)], { type: "application/json" });
  el("a", { href: URL.createObjectURL(blob), download: "tesla-autofill-backup.json" }).click();
};
$("importBtn").onclick = () => $("importFile").click();
$("importFile").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  const d = JSON.parse(await f.text());
  await chrome.storage.local.set({ profile: d.profile || {}, qa: d.qa || [] });
  await load();
  $("note").textContent = "Backup imported."; $("note").className = "save-note ok";
};

// highlight the step in view
const io = new IntersectionObserver((es) => es.forEach((en) => {
  if (!en.isIntersecting) return;
  document.querySelectorAll(".track li").forEach((li) => li.classList.toggle("current", li.id === "t-" + en.target.id.slice(2)));
}), { rootMargin: "-35% 0px -60% 0px" });

load().then(() => document.querySelectorAll(".part[id]").forEach((p) => io.observe(p)));
