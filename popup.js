const $ = (id) => document.getElementById(id);

const STEP_KEYS = [
  ["firstName", "lastName", "email", "phone", "phoneType", "country"],
  ["internshipStart", "internshipMonths", "fullTimeInternship", "thesisRequired"],
  ["noticePeriod", "considerOther", "sponsorship", "prevEmployed", "formerIntern", "currentStudent", "textConsent"]
];

chrome.storage.local.get(["autoFill", "overwrite", "profile", "resume"]).then(({ autoFill, overwrite, profile = {}, resume }) => {
  $("auto").checked = !!autoFill;
  $("overwrite").checked = !!overwrite;
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  if (name) $("who").textContent = `${name} · ${resume ? "resume attached" : "no resume yet"}`;
  const bars = $("bar").children;
  STEP_KEYS.forEach((keys, i) => {
    const done = keys.every((k) => profile[k]) && (i !== 0 || !!resume);
    bars[i].classList.toggle("on", done);
  });
});

$("auto").onchange = (e) => chrome.storage.local.set({ autoFill: e.target.checked });
$("overwrite").onchange = (e) => chrome.storage.local.set({ overwrite: e.target.checked });
$("edit").onclick = () => chrome.runtime.openOptionsPage();

function status(text, cls = "") { $("status").textContent = text; $("status").className = cls; }

$("fill").onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  $("fill").disabled = true;
  status("Filling…");
  const res = await chrome.runtime.sendMessage({ type: "fill-tab", tabId: tab.id });
  $("fill").disabled = false;
  if (res?.ok) status("Done. Check the page: orange fields need your answer.", "ok");
  else status("This page can't be filled. Open a Tesla application and try again.", "err");
};
