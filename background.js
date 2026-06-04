chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(() => {});

chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (!tab.url || tab.url.startsWith("chrome://")) return;
  try {
    await chrome.sidePanel.setOptions({ tabId, path: "sidepanel.html", enabled: true });
  } catch {
    /* ignore */
  }
});
