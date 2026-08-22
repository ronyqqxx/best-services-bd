import type { ParsedListingDraft } from "./ocr";

export type BulkRowError = { row: number; message: string };

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n/g, "\n").trim().split("\n");
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const cols = splitCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = (cols[i] ?? "").trim();
    });
    return row;
  });
}

export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function csvRowsToDrafts(rows: Record<string, string>[]): {
  drafts: ParsedListingDraft[];
  errors: BulkRowError[];
} {
  const drafts: ParsedListingDraft[] = [];
  const errors: BulkRowError[] = [];
  rows.forEach((row, idx) => {
    const title = row.title || row.service || row.name;
    if (!title) {
      errors.push({ row: idx + 2, message: "Missing title" });
      return;
    }
    drafts.push({
      title,
      description: row.description || row.details || title,
      categorySlug: row.category || row.categoryslug,
      priceFrom: row.pricefrom || row.price ? Number(String(row.pricefrom || row.price).replace(/[^\d]/g, "")) : undefined,
      priceUnit: row.priceunit || row.unit || "service",
      district: row.district || row.city,
      division: row.division,
      phone: row.phone || row.mobile,
      tags: (row.tags || "")
        .split(/[,|]/)
        .map((t) => t.trim())
        .filter(Boolean),
    });
  });
  return { drafts, errors };
}

export function validateDraft(draft: ParsedListingDraft): string | null {
  if (!draft.title || draft.title.length < 3) return "Title is too short";
  if (!draft.description) return "Description required";
  return null;
}
