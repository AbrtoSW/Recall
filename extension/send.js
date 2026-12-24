/* global chrome */
const destination = "https://recall-leetcode.vercel.app/solutions";
const prefix = "recall-import-";
const store = chrome.storage.session;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "send", title: "Send to Recall", contexts: ["selection"],
    documentUrlPatterns: ["https://leetcode.com/problems/*", "https://www.leetcode.com/problems/*"],
  });
});

async function send(tab, fallback = "") {
  try {
    const url = new URL(tab.url);
    const path = url.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/);
    if (!path || !["https://leetcode.com", "https://www.leetcode.com"].includes(url.origin)) {
      throw Error("Open a LeetCode problem first.");
    }
    // Preserve newlines and indentation. Only the explicit selection is read.
    const [selection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id }, func: () => window.getSelection()?.toString(),
    });
    const text = selection.result || fallback;
    if (!text.trim()) throw Error("Select the accepted submission details first.");
    if (text.length > 150000) throw Error("Select only the submission details and code.");
    const id = prefix + crypto.randomUUID();
    const expires = Date.now() + 5 * 60_000;
    await store.set({ [id]: { slug: path[1], text, expires } });
    await chrome.alarms.create(id, { when: expires });
    await chrome.action.setBadgeText({ tabId: tab.id, text: "" });
    await chrome.action.setTitle({ tabId: tab.id, title: "Send selected submission to Recall" });
    await chrome.tabs.create({ url: destination + "#" + id });
  } catch (error) {
    await chrome.action.setBadgeText({ tabId: tab.id, text: "!" });
    await chrome.action.setTitle({ tabId: tab.id, title: error.message });
  }
}

chrome.action.onClicked.addListener(tab => send(tab));
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "send") return send(tab, info.selectionText);
});
chrome.alarms.onAlarm.addListener(({ name }) => {
  if (name.startsWith(prefix)) return store.remove(name);
});

chrome.runtime.onMessage.addListener(({ id }, sender, reply) => {
  if (sender.frameId !== 0 || !/^recall-import-[a-f0-9-]{36}$/.test(id) ||
      sender.url !== destination + "#" + id) return;
  store.get(id).then(async records => {
    const item = records[id];
    await store.remove(id);
    await chrome.alarms.clear(id);
    reply(item && item.expires > Date.now() ? { slug: item.slug, text: item.text } : null);
  }).catch(() => reply(null));
  return true;
});
