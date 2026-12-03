import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_BYTES = 4 * 1024 * 1024;
export const MIN_CHARS = 120;
export const MAX_CHARS = 20_000;

export function cleanText(input: string): string {
  return input
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractResume(
  file: File,
): Promise<{ text: string; kind: "pdf" | "docx" | "text"; pages?: number }> {
  if (file.size > MAX_BYTES) {
    throw new Error("That file is over 4MB. A resume, not a memoir.");
  }

  const name = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  if (name.endsWith(".doc")) {
    throw new Error("Old .doc files aren't supported — save as PDF or DOCX.");
  }

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const result = await extractText(pdf, { mergePages: true });
    const text = Array.isArray(result.text)
      ? result.text.join("\n")
      : result.text;
    if (text.trim().length < 80) {
      throw new Error(
        "That PDF looks image-only. Export it as text (or paste the text) and try again.",
      );
    }
    return {
      text: cleanText(text),
      kind: "pdf",
      pages: result.totalPages || undefined,
    };
  }

  if (name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer });
    if (value.trim().length < 80) {
      throw new Error("We couldn't read that DOCX. Try PDF or paste the text.");
    }
    return { text: cleanText(value), kind: "docx" };
  }

  if (
    name.endsWith(".txt") ||
    name.endsWith(".md") ||
    file.type.startsWith("text/") ||
    file.type === "application/octet-stream"
  ) {
    return { text: cleanText(buffer.toString("utf8")), kind: "text" };
  }

  throw new Error("Unsupported file. Use PDF, DOCX or TXT.");
}
