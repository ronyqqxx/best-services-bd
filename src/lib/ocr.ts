export type ParsedListingDraft = {
  title: string;
  description: string;
  categorySlug?: string;
  priceFrom?: number;
  priceUnit?: string;
  district?: string;
  division?: string;
  phone?: string;
  tags?: string[];
};

const FIELD = (name: string) =>
  new RegExp(`^${name}\\s*[:\\-]\\s*(.+)$`, "i");

export function countPdfPages(text: string) {
  const formFeed = (text.match(/\f/g) || []).length;
  return Math.max(1, formFeed + 1);
}

export function parseListingsFromText(raw: string): ParsedListingDraft[] {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (!text) return [];

  const blocks = text
    .split(/\n\s*(?:---|\*\*\*|===)\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const parsed = blocks.map(parseBlock).filter((b): b is ParsedListingDraft => Boolean(b));
  if (parsed.length) return parsed;

  const numbered = text.split(/\n(?=\d+[\.\)]\s+)/).map((b) => b.trim()).filter(Boolean);
  if (numbered.length > 1) {
    return numbered
      .map(parseBlock)
      .filter((b): b is ParsedListingDraft => Boolean(b));
  }

  const fallback = parseBlock(text);
  return fallback ? [fallback] : [];
}

function parseBlock(block: string): ParsedListingDraft | null {
  const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return null;

  const pick = (names: string[]) => {
    for (const name of names) {
      const re = FIELD(name);
      const hit = lines.find((l) => re.test(l));
      if (hit) return hit.replace(re, "$1").trim();
    }
    return undefined;
  };

  const title =
    pick(["title", "service", "name", "সেবা"]) ||
    lines[0].replace(/^\d+[\.\)]\s*/, "");
  if (!title || title.length < 3) return null;

  const description =
    pick(["description", "details", "বিবরণ"]) ||
    lines
      .filter((l) => !/^(title|service|name|category|price|unit|district|division|phone|tags|সেবা|বিবরণ)\s*[:\-]/i.test(l))
      .slice(title === lines[0] ? 1 : 0)
      .join(" ")
      .trim() ||
    title;

  const priceRaw = pick(["price", "pricefrom", "fee", "মূল্য"]);
  const priceFrom = priceRaw ? Number(String(priceRaw).replace(/[^\d]/g, "")) : undefined;

  const tagsRaw = pick(["tags", "keywords"]);
  return {
    title: title.slice(0, 120),
    description: description.slice(0, 4000),
    categorySlug: slugifyMaybe(pick(["category", "cat", "ক্যাটাগরি"])),
    priceFrom: Number.isFinite(priceFrom) && priceFrom ? priceFrom : undefined,
    priceUnit: pick(["unit", "priceunit"]) || "service",
    district: pick(["district", "city", "জেলা"]),
    division: pick(["division", "বিভাগ"]),
    phone: pick(["phone", "mobile", "contact", "মোবাইল"]),
    tags: tagsRaw ? tagsRaw.split(/[,|]/).map((t) => t.trim()).filter(Boolean) : [],
  };
}

function slugifyMaybe(value?: string) {
  if (!value) return undefined;
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function draftsToCsv(drafts: ParsedListingDraft[]) {
  const header = [
    "title",
    "description",
    "category",
    "priceFrom",
    "priceUnit",
    "district",
    "division",
    "phone",
    "tags",
  ];
  const rows = drafts.map((d) =>
    [
      d.title,
      d.description,
      d.categorySlug ?? "",
      d.priceFrom ?? "",
      d.priceUnit ?? "",
      d.district ?? "",
      d.division ?? "",
      d.phone ?? "",
      (d.tags ?? []).join("|"),
    ]
      .map(csvEscape)
      .join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

function csvEscape(value: string | number) {
  const s = String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
