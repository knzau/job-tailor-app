import { IDocumentGenerator } from "../../domain/ports.js";
import { Document, Packer, Paragraph, TextRun } from "docx";

function textToDocx(title: string, text: string): Promise<Buffer> {
  const lines = String(text).split(/\r?\n/);
  const children = [
    new Paragraph({
      children: [new TextRun({ text: title, bold: true, size: 32, color: "1F4E79" })],
      spacing: { after: 160 },
    }),
  ];

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      children.push(new Paragraph({ spacing: { after: 60 }, children: [] }));
      continue;
    }
    const isHeading =
      /^[A-Z0-9 &/.,'-]{3,}$/.test(line.trim()) &&
      line.trim() === line.trim().toUpperCase();

    if (isHeading) {
      children.push(
        new Paragraph({
          spacing: { before: 160, after: 60 },
          children: [new TextRun({ text: line.trim(), bold: true, color: "1F4E79" })],
        })
      );
    } else if (/^[-*•]\s+/.test(line.trim())) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [new TextRun({ text: line.trim().replace(/^[-*•]\s+/, "") })],
        })
      );
    } else {
      children.push(new Paragraph({ children: [new TextRun({ text: line.trim() })] }));
    }
  }

  const doc = new Document({
    styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

export class DocxGenerator implements IDocumentGenerator {
  async generateCv(title: string, text: string): Promise<Buffer> {
    return textToDocx(title, text);
  }

  async generateCoverLetter(title: string, text: string): Promise<Buffer> {
    return textToDocx(title, text);
  }
}
