import jsPDF from "jspdf";

function escapeCsvCell(value: string): string {
  const escaped = value.replaceAll("\"", "\"\"");
  return `"${escaped}"`;
}

export function downloadCsv(filename: string, headers: string[], rows: string[][]): void {
  const allRows = [headers, ...rows];
  const csv = allRows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(",")).join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSimplePdf(filename: string, title: string, lines: string[]): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const marginX = 40;
  let y = 50;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(title, marginX, y);
  y += 24;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  for (const line of lines) {
    const wrapped = doc.splitTextToSize(line, 515);
    for (const wrapLine of wrapped) {
      if (y > 790) {
        doc.addPage();
        y = 50;
      }
      doc.text(wrapLine, marginX, y);
      y += 14;
    }
  }

  doc.save(filename);
}

