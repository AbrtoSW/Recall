// Read clipboard markup as text only. Never mount it or follow arbitrary links.
export function acceptedLink(html: string, slug: string) {
  for (const anchor of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const label = anchor[2].replace(/<[^>]*>/g, " ").trim();
    if (!/^Accepted\b/i.test(label)) continue;
    const href = anchor[1].match(/\shref=["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    try {
      const url = new URL(href, "https://leetcode.com");
      if (url.origin !== "https://leetcode.com") continue;
      const parts = url.pathname.match(/^\/problems\/([a-z0-9-]+)\/submissions\/(\d+)\/?$/);
      if (parts?.[1] === slug) return "https://leetcode.com" + url.pathname;
    } catch { continue; }
  }
}
