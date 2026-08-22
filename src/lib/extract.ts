import { readFile } from "fs/promises";
import { countPdfPages } from "./ocr";

export async function extractDocumentText(filePath: string, mime: string, originalName: string) {
  const lower = originalName.toLowerCase();
  const buf = await readFile(filePath);

  if (mime.includes("csv") || lower.endsWith(".csv") || mime.includes("text") || lower.endsWith(".txt")) {
    const text = buf.toString("utf8");
    return { text, pages: 1 };
  }

  if (mime.includes("json") || lower.endsWith(".json")) {
    return { text: buf.toString("utf8"), pages: 1 };
  }

  if (mime.includes("pdf") || lower.endsWith(".pdf")) {
    try {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: new Uint8Array(buf) });
      const parsed = await parser.getText();
      await parser.destroy();
      const text = parsed.text || "";
      const pages = parsed.total || parsed.pages?.length || countPdfPages(text);
      return { text, pages };
    } catch (err) {
      const message = err instanceof Error ? err.message : "PDF parse failed";
      throw Object.assign(new Error(`Could not read PDF (${message})`), { status: 422 });
    }
  }

  throw Object.assign(new Error("Upload a PDF, CSV, TXT, or JSON file"), { status: 415 });
}
