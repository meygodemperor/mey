/**
 * Minimal issue PDF builder (server-only, dependency-free): title page +
 * one orbital-plate page per spine entry, drawn as vector rules, rings
 * and Helvetica text from the user's own rows.
 */
export interface PdfPage {
  plateLabel: string;
  heading: string;
  subheading: string;
  lines: string[];
  ticks: number;
  footer: string;
}

function esc(s: string): string {
  return s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, "-")
    .replace(/[·•]/g, ".")
    .replace(/°/g, " deg")
    .replace(/ Nº/g, " No.")
    .replace(/[^\x20-\x7e]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function text(x: number, y: number, size: number, s: string, font = "F1"): string {
  return `BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${esc(s)}) Tj ET\n`;
}

function circle(cx: number, cy: number, r: number): string {
  const k = r * 0.5523;
  return (
    `${cx + r} ${cy} m ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ` +
    `${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ` +
    `${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ` +
    `${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c\n`
  );
}

function pageContent(page: PdfPage): string {
  const W = 595;
  const H = 842;
  let ops = "";
  // Brass rule border + inner hairline (flat printed tint, no gradients).
  ops += "0.69 0.54 0.24 RG 2 w 36 36 W-72 H-72 re S\n".replace("W-72", String(W - 72)).replace("H-72", String(H - 72));
  ops += "0.35 0.35 0.35 RG 0.5 w 48 48 W-96 H-96 re S\n".replace("W-96", String(W - 96)).replace("H-96", String(H - 96));
  // Orbital rings.
  const cx = W / 2;
  const cy = H - 300;
  ops += "0.16 0.28 0.43 RG 1.2 w ";
  ops += circle(cx, cy, 150) + circle(cx, cy, 128) + circle(cx, cy, 84) + "S\n";
  // Rank ticks on the outer ring.
  ops += "0.53 0.40 0.16 RG 2.4 w ";
  const ticks = Math.max(0, Math.min(24, page.ticks));
  for (let i = 0; i < ticks; i += 1) {
    const a = (i / Math.max(1, ticks)) * Math.PI * 2 - Math.PI / 2;
    const x1 = cx + Math.cos(a) * 128;
    const y1 = cy + Math.sin(a) * 128;
    const x2 = cx + Math.cos(a) * 152;
    const y2 = cy + Math.sin(a) * 152;
    ops += `${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l `;
  }
  if (ticks) ops += "S\n";
  // Degree ticks (every 30 degrees, short).
  ops += "0.16 0.28 0.43 RG 0.7 w ";
  for (let d = 0; d < 360; d += 30) {
    const a = (d * Math.PI) / 180;
    ops += `${(cx + Math.cos(a) * 128).toFixed(1)} ${(cy + Math.sin(a) * 128).toFixed(1)} m ${(cx + Math.cos(a) * 138).toFixed(1)} ${(cy + Math.sin(a) * 138).toFixed(1)} l `;
  }
  ops += "S\n";

  ops += text(64, H - 92, 11, page.plateLabel, "F2");
  ops += text(W / 2 - 120, cy - 8, 15, page.heading, "F2");
  if (page.subheading) ops += text(W / 2 - 120, cy - 30, 11, page.subheading);
  let y = H - 520;
  for (const line of page.lines.slice(0, 26)) {
    const wrapped = line.length > 88 ? `${line.slice(0, 85)}...` : line;
    ops += text(72, y, 11, wrapped);
    y -= 17;
  }
  ops += "0.53 0.40 0.16 RG 1 w 64 96 m W-128 96 l S\n".replace("W-128", String(W - 128));
  ops += text(64, 78, 10, page.footer, "F2");
  return ops;
}

export function buildIssuePdf(pages: PdfPage[]): Uint8Array {
  const objects: string[] = [];
  const add = (body: string) => {
    objects.push(body);
    return objects.length;
  };
  const fontObj = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const fontBold = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  const pageIds: number[] = [];
  const contentIds: number[] = [];
  for (const page of pages) {
    const content = pageContent(page);
    const cid = add(`<< /Length ${content.length} >>\nstream\n${content}endstream`);
    contentIds.push(cid);
  }
  pages.forEach((_, i) => {
    const pid = add(
      `<< /Type /Page /Parent 0 0 R /MediaBox [0 0 595 842] /Contents ${contentIds[i]} 0 R /Resources << /Font << /F1 ${fontObj} 0 R /F2 ${fontBold} 0 R >> >> >>`,
    );
    pageIds.push(pid);
  });
  const pagesObj = add(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`,
  );
  // Patch parent refs (page bodies were written before the Pages id existed).
  const finalBodies = objects.map((body, i) => {
    const id = i + 1;
    if (pageIds.includes(id)) return body.replace("/Parent 0 0 R", `/Parent ${pagesObj} 0 R`);
    return body;
  });
  const catalog = finalBodies.length + 1;
  finalBodies.push(`<< /Type /Catalog /Pages ${pagesObj} 0 R >>`);

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [encoder.encode("%PDF-1.4\n")];
  const offsets: number[] = [0];
  let pos = chunks[0].length;
  finalBodies.forEach((body, i) => {
    offsets.push(pos);
    const bytes = encoder.encode(`${i + 1} 0 obj\n${body}\nendobj\n`);
    chunks.push(bytes);
    pos += bytes.length;
  });
  const xrefPos = pos;
  let xref = `xref\n0 ${finalBodies.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= finalBodies.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${finalBodies.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  chunks.push(encoder.encode(xref));
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}
