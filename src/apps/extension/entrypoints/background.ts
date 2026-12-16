export default defineBackground(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => {
      console.error("Unable to configure the Oxyyra side panel", error);
    });

  chrome.runtime.onMessage.addListener((message, sender) => {
    if (message?.type !== "OXYYRA_OPEN_SIDE_PANEL") return;
    const windowId = sender.tab?.windowId;
    if (typeof windowId !== "number") return;
    chrome.sidePanel.open({ windowId }).catch((error) => {
      console.error("Unable to open the Oxyyra side panel", error);
    });
  });
});
