import { IDocumentExtractor } from "../../domain/ports.js";
import mammoth from "mammoth";
import pdfParse from "pdf-parse";

export class MammothDocumentExtractor implements IDocumentExtractor {
  async extractText(buffer: Buffer, originalName: string): Promise<string> {
    const name = originalName.toLowerCase();
    if (name.endsWith(".pdf")) {
      const data = await pdfParse(buffer);
      return data.text || "";
    }
    if (name.endsWith(".docx")) {
      const res = await mammoth.extractRawText({ buffer });
      return res.value || "";
    }
    if (name.endsWith(".txt") || name.endsWith(".md")) {
      return buffer.toString("utf8");
    }
    throw new Error("Unsupported CV file format. Use PDF, DOCX, TXT, or MD.");
  }
}
