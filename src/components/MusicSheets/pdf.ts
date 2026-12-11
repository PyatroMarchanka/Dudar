import { CanvasContext } from 'vexflow';
import { Sheet } from './notation';
import { drawSheetLines, KeyInfo, layoutSheet } from './utils';

// A4 portrait, in millimetres.
const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;
const MARGIN_MM = 15;
// Pixels per millimetre of the page images: about 250 dpi, sharp on paper and still small
// enough for phones' canvas limits.
const PX_PER_MM = 10;
// Width the score is laid out at, in sheet units: four bars per line, at full size.
const LAYOUT_WIDTH = 760;
const TITLE_FONT = `600 7mm Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif`;
const FOOTER_FONT = `400 3mm Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif`;

export interface SheetPdfOptions {
  sheet: Sheet;
  keyInfo: KeyInfo;
  title: string;
  footer?: string;
}

// Canvas fonts are sized in px; the page images are drawn in mm.
const mmFont = (font: string) => font.replace(/([\d.]+)mm/, (_, mm) => `${parseFloat(mm) * PX_PER_MM}px`);

// Splits `text` into lines no wider than `maxWidth`.
const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
  const lines: string[] = [];
  let line = '';
  text.split(/\s+/).forEach((word) => {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  });
  if (line) lines.push(line);
  return lines;
};

const newPage = () => {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH_MM * PX_PER_MM;
  canvas.height = PAGE_HEIGHT_MM * PX_PER_MM;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Draw in millimetres from here on.
  ctx.scale(PX_PER_MM, PX_PER_MM);
  return { canvas, ctx };
};

// Draws the title block at the top of the first page and returns its height in mm.
const drawTitle = (ctx: CanvasRenderingContext2D, title: string) => {
  const width = PAGE_WIDTH_MM - 2 * MARGIN_MM;
  let y = MARGIN_MM;
  ctx.save();
  ctx.scale(1 / PX_PER_MM, 1 / PX_PER_MM);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = mmFont(TITLE_FONT);
  wrapText(ctx, title, width * PX_PER_MM).forEach((line) => {
    ctx.fillText(line, (PAGE_WIDTH_MM / 2) * PX_PER_MM, y * PX_PER_MM);
    y += 9;
  });
  ctx.restore();
  return y - MARGIN_MM + 4;
};

const drawFooter = (ctx: CanvasRenderingContext2D, page: number, pages: number, footer?: string) => {
  const y = PAGE_HEIGHT_MM - MARGIN_MM / 2;
  ctx.save();
  ctx.scale(1 / PX_PER_MM, 1 / PX_PER_MM);
  ctx.font = mmFont(FOOTER_FONT);
  ctx.fillStyle = '#777';
  ctx.textBaseline = 'middle';
  if (footer) {
    ctx.textAlign = 'left';
    ctx.fillText(footer, MARGIN_MM * PX_PER_MM, y * PX_PER_MM);
  }
  if (pages > 1) {
    ctx.textAlign = 'right';
    ctx.fillText(`${page} / ${pages}`, (PAGE_WIDTH_MM - MARGIN_MM) * PX_PER_MM, y * PX_PER_MM);
  }
  ctx.restore();
};

// Groups the score's lines into pages: [fromLine, toLine) for each page.
const paginate = (lineTops: number[], height: number, firstPageHeight: number, pageHeight: number) => {
  const pages: [number, number][] = [];
  let from = 0;
  while (from < lineTops.length) {
    const room = pages.length ? pageHeight : firstPageHeight;
    let to = from + 1; // at least one line per page
    while (to < lineTops.length) {
      const bottom = to + 1 < lineTops.length ? lineTops[to + 1] : height;
      if (bottom - lineTops[from] > room) break;
      to += 1;
    }
    pages.push([from, to]);
    from = to;
  }
  return pages;
};

// Draws the score on A4 pages, as images, so the clef and note glyphs and any title
// (Cyrillic too) look exactly as on screen without embedding fonts in the PDF.
export const buildSheetPdf = async ({ sheet, keyInfo, title, footer }: SheetPdfOptions) => {
  // VexFlow's music font is loaded with the page, but make sure before drawing on canvas.
  if (document.fonts?.ready) await document.fonts.ready;
  const { jsPDF } = await import('jspdf');

  const layout = layoutSheet(sheet, keyInfo, LAYOUT_WIDTH);
  const contentWidthMm = PAGE_WIDTH_MM - 2 * MARGIN_MM;
  const mmPerUnit = contentWidthMm / LAYOUT_WIDTH;
  const contentHeightMm = PAGE_HEIGHT_MM - 2 * MARGIN_MM;

  // Measure the title on a scratch page to know how much room the first page has.
  const scratch = document.createElement('canvas').getContext('2d');
  if (!scratch) throw new Error('Canvas is not supported');
  scratch.scale(PX_PER_MM, PX_PER_MM);
  const titleHeightMm = drawTitle(scratch, title);
  const pages = paginate(
    layout.lineTops,
    layout.height,
    (contentHeightMm - titleHeightMm) / mmPerUnit,
    contentHeightMm / mmPerUnit
  );

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  pdf.setProperties({ title, creator: footer || '' });
  pages.forEach(([from, to], pageIndex) => {
    const { canvas, ctx } = newPage();
    let top = MARGIN_MM;
    if (pageIndex === 0) top += drawTitle(ctx, title);
    drawFooter(ctx, pageIndex + 1, pages.length, footer);

    ctx.save();
    ctx.translate(MARGIN_MM, top);
    ctx.scale(mmPerUnit, mmPerUnit);
    ctx.translate(0, -layout.lineTops[from]);
    const context = new CanvasContext(ctx);
    context.setFillStyle('#000');
    context.setStrokeStyle('#000');
    drawSheetLines(context, layout, from, to);
    ctx.restore();

    if (pageIndex > 0) pdf.addPage('a4', 'portrait');
    pdf.addImage(canvas, 'PNG', 0, 0, PAGE_WIDTH_MM, PAGE_HEIGHT_MM, undefined, 'FAST');
    // Free the page's pixels before drawing the next one (matters on phones).
    canvas.width = 0;
    canvas.height = 0;
  });
  return pdf;
};

// Something safe to use as a file name on every system.
export const pdfFileName = (title: string) =>
  `${
    title
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100) || 'music-sheet'
  }.pdf`;

export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give slow phones time to start the download before the file goes away.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
