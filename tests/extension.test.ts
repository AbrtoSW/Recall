import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("Send to Recall hands off only the selected text and slug, once, to the intended page", async () => {
  const record: Record<string, unknown> = {};
  const selection = "Accepted\nCode · C++\nclass MinStack {};";
  let destination = "";
  let send!: (tab: {id: number; url: string}) => Promise<void>;
  let receive!: (request: { id: string }, sender: { frameId: number; url: string }, reply: (value: unknown) => void) => boolean;
  const ignore = { addListener() {} };
  const chrome = {
    runtime: { onInstalled: ignore, onMessage: { addListener(fn: typeof receive) { receive = fn; } } },
    storage: { session: {
      set: (data: object) => Object.assign(record, data),
      get: async () => ({ ...record }),
      remove: (id: string) => { delete record[id]; },
    } },
    alarms: { onAlarm: ignore, create() {}, clear() {} },
    contextMenus: { onClicked: ignore },
    scripting: { executeScript: () => [{ result: selection }] },
    tabs: { create: ({ url }: { url: string }) => { destination = url; } },
    action: { onClicked: { addListener(fn: typeof send) { send = fn; } }, setBadgeText() {}, setTitle() {} },
  };
  runInNewContext(readFileSync("extension/send.js", "utf8"), { chrome, URL, crypto });
  await send({ id: 1, url: "https://example.com/problems/min-stack/" });
  assert.equal(destination, "");
  await send({ id: 1, url: "https://leetcode.com/problems/min-stack/submissions/123/?extra=hidden" });
  assert.match(destination, /^https:\/\/recall-leetcode\.vercel\.app\/solutions#recall-import-[a-f0-9-]{36}$/);
  const id = destination.split("#")[1];
  assert.equal(receive({ id }, { frameId: 1, url: destination }, () => assert.fail()), undefined);
  const take = () => new Promise(resolve => receive({ id }, { frameId: 0, url: destination }, resolve));
  assert.deepEqual(structuredClone(await take()), { slug: "min-stack", text: selection });
  assert.equal(await take(), null);
});
