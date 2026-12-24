/* global chrome */
if (location.pathname === "/solutions" && location.hash.startsWith("#recall-import-")) {
  window.addEventListener("recall-import-ready", async () => {
    const id = location.hash.slice(1);
    const item = await chrome.runtime.sendMessage({ id }).catch(() => null);
    window.dispatchEvent(new CustomEvent("recall-import", { detail: JSON.stringify(item ?? null) }));
  }, { once: true });
}
