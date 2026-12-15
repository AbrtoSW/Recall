/** Map ASCII exponents to Unicode superscripts for readable Big-O. */
const SUPERSCRIPT: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾",
  a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ",
  h: "ʰ", i: "ⁱ", j: "ʲ", k: "ᵏ", l: "ˡ", m: "ᵐ", n: "ⁿ",
  o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ",
  w: "ʷ", x: "ˣ", y: "ʸ", z: "ᶻ",
  A: "ᴬ", B: "ᴮ", D: "ᴰ", E: "ᴱ", G: "ᴳ", H: "ᴴ", I: "ᴵ",
  J: "ᴶ", K: "ᴷ", L: "ᴸ", M: "ᴹ", N: "ᴺ", O: "ᴼ", P: "ᴾ",
  R: "ᴿ", T: "ᵀ", U: "ᵁ", V: "ⱽ", W: "ᵂ",
};

function toSuperscript(token: string) {
  return [...token].map(ch => SUPERSCRIPT[ch] ?? ch).join("");
}

/**
 * Normalize complexity strings for display: O(n ^ 2) → O(n²), m * n → m · n.
 * Safe for aria labels, menus, and prose — not a parser for arbitrary math.
 */
export function prettyComplexity(raw: string) {
  let text = raw.trim();
  if (!text) return text;

  // Already-pretty middots / superscripts are left alone; fix ASCII caret forms.
  text = text.replace(
    /([A-Za-z0-9α)])\s*\^\s*([A-Za-z0-9]+)/g,
    (_, base: string, exp: string) => `${base}${toSuperscript(exp)}`,
  );

  // Multiplication between terms → middle dot (including after superscripts like n² * m).
  const termEnd = /[A-Za-z0-9α)⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᴺ]/u;
  const termStart = /[A-Za-z0-9(α]/u;
  text = text.replace(
    new RegExp(`(${termEnd.source})\\s*\\*\\s*(${termStart.source})`, "gu"),
    "$1 · $2",
  );

  // Collapse awkward spaces around middots / superscripts leftovers.
  text = text.replace(/\s*·\s*/g, " · ");
  text = text.replace(/\s+/g, " ").trim();

  return text;
}

/** Format "O(n)/O(1)" style pairs used in tutor comparedTo labels. */
export function prettyComplexityPair(time: string, space: string) {
  return `${prettyComplexity(time)}/${prettyComplexity(space)}`;
}

/** Pretty-print each O(...) occurrence inside free-form UI copy. */
export function prettyComplexityInText(raw: string) {
  return raw.replace(/O\([^)]*\)(?:\s+average)?/gi, match => prettyComplexity(match));
}
