async function fillTab(tabId) {
  await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: ["content.js"] });
  await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: () => window.__tafFill && window.__tafFill({ manual: true })
  });
}

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== "fill-page") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) fillTab(tab.id).catch(console.error);
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "fill-tab") {
    fillTab(msg.tabId).then(() => sendResponse({ ok: true }), (e) => sendResponse({ ok: false, error: String(e) }));
    return true;
  }
});
