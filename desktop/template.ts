export const languages = ["en", "de", "fa"] as const;
export type Language = (typeof languages)[number];
export const keys = ["heading", "scene", "signal", "action"] as const;
export type Copy = Record<(typeof keys)[number], string>;
export const palettes = {
  Lagoon: "#087568",
  Iris: "#5e46b8",
  Ocean: "#165aa1",
  Clay: "#a43c22",
};
export const fonts = {
  Sans: "'Noto Sans', sans-serif",
  Serif: "Georgia, 'Noto Serif', serif",
  Mono: "monospace",
};
export const layouts = ["Stacked", "Paired"] as const;
export const sizes = [14, 16, 18, 20] as const;
export type Template = {
  version: 1;
  locale: Language;
  color: keyof typeof palettes;
  font: keyof typeof fonts;
  layout: (typeof layouts)[number];
  size: (typeof sizes)[number];
  copy: { en: Copy; de?: Copy; fa?: Copy };
};
export const example: Template = {
  version: 1,
  locale: "en",
  color: "Lagoon",
  font: "Sans",
  layout: "Paired",
  size: 16,
  copy: {
    en: {
      heading: "Which network belongs to the café?",
      scene:
        "At Cedar Café, Ari sees two guest networks with similar names. One has a stronger signal.",
      signal:
        "A familiar name and a strong signal do not identify the operator.",
      action: "Ask staff which network guests should use before connecting.",
    },
    de: {
      heading: "Welches Netz gehört zum Café?",
      scene:
        "Im Café Cedar sieht Ari zwei ähnlich benannte Gastnetze. Eines hat ein stärkeres Signal.",
      signal:
        "Der Name und die Signalstärke sagen nichts über den Betreiber aus.",
      action:
        "Vor dem Verbinden beim Personal nach dem richtigen Gastnetz fragen.",
    },
    fa: {
      heading: "کدام شبکه متعلق به کافه است؟",
      scene:
        "آری در کافه سدر دو شبکه مهمان با نام‌های مشابه می‌بیند. سیگنال یکی قوی‌تر است.",
      signal: "نام آشنا و سیگنال قوی هویت صاحب شبکه را مشخص نمی‌کنند.",
      action: "پیش از اتصال از کارکنان کافه نام شبکه مهمان را بپرسید.",
    },
  },
};
export function content(doc: Template) {
  const language: Language = doc.copy[doc.locale] ? doc.locale : "en";
  return { language, text: doc.copy[language] ?? doc.copy.en };
}
function record(
  value: unknown,
  allowed: readonly string[],
): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).every((key) => allowed.includes(key))
  );
}
function member(value: unknown, options: readonly unknown[]) {
  return options.includes(value);
}
function plain(value: unknown, limit: number) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= limit &&
    !/[<>@\\/\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(value) &&
    !/(?:[a-z][a-z0-9+.-]*\s*:|[\p{L}\p{N}]\.[\p{L}\p{N}]|\bon\w+\s*=|\b(?:url|eval|alert|fetch|function)\s*\()/iu.test(
      value,
    )
  );
}
export function valid(doc: unknown): doc is Template {
  if (
    !record(doc, Object.keys(example)) ||
    doc.version !== 1 ||
    !member(doc.locale, languages) ||
    !member(doc.color, Object.keys(palettes)) ||
    !member(doc.font, Object.keys(fonts)) ||
    !member(doc.layout, layouts) ||
    !member(doc.size, sizes) ||
    !record(doc.copy, languages) ||
    !Object.hasOwn(doc.copy, "en")
  )
    return false;
  return Object.values(doc.copy).every(
    (item) =>
      record(item, keys) &&
      keys.every((k) => plain(item[k], k === "heading" ? 90 : 300)),
  );
}
