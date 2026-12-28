import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import fs from "node:fs/promises";
import path from "node:path";
import {
  buildDynamicInclusionsAndExclusions,
  type ClientQuotationPayload,
} from "@/lib/costing/client-quote";
import { MEAL_PLAN_LABELS } from "@/lib/constants/india";
import { formatDateIN } from "@/lib/utils/format";

// Brand palette derived from Ocean6 Holidays logo
const NAVY = rgb(0.03, 0.13, 0.33);       // #082154
const OCEAN = rgb(0.04, 0.43, 0.60);      // #0B6E99
const TEAL = rgb(0.05, 0.60, 0.65);       // #0E9AA7
const AMBER = rgb(0.96, 0.65, 0.14);      // #F5A623
const TEXT_DARK = rgb(0.11, 0.16, 0.23);  // #1E293B
const TEXT_MUTED = rgb(0.39, 0.45, 0.55); // #64748B
const BG_LIGHT = rgb(0.95, 0.97, 0.99);   // #F1F6FB
const BORDER = rgb(0.84, 0.88, 0.93);     // #D6E0ED
const WHITE = rgb(1, 1, 1);

const PAGE_WIDTH = 595.28;  // A4 width in pt
const PAGE_HEIGHT = 841.89; // A4 height in pt
const MARGIN_X = 40;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

function formatRsForPdf(amount: number): string {
  const num = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(num));
  return `${num < 0 ? "-" : ""}Rs. ${formatted}`;
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = text.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return [""];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates an executive A4 portrait PDF quotation for the client.
 * STRICTLY client-safe: never accepts or outputs internal cost, markup, profit, or supplier rates.
 */
export async function generateQuotationPdfBuffer(
  payload: ClientQuotationPayload,
  logoPathOverride?: string
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Ocean6 Holidays Quotation ${payload.quoteId}`);
  pdfDoc.setAuthor("Ocean6 Holidays");
  pdfDoc.setSubject(`Holiday Package Quotation for ${payload.guestName}`);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Embed official logo if available
  let logoImage: Awaited<ReturnType<PDFDocument["embedPng"]>> | null = null;
  try {
    const relPath = (logoPathOverride || "/ocean6-logo.png").replace(/^\/+/, "");
    const absPath = path.join(process.cwd(), "public", relPath);
    const logoBytes = await fs.readFile(absPath);
    logoImage = await pdfDoc.embedPng(logoBytes);
  } catch {
    logoImage = null;
  }

  let page: PDFPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - 36;

  const drawFooter = (p: PDFPage, pageNum: number) => {
    p.drawLine({
      start: { x: MARGIN_X, y: 38 },
      end: { x: PAGE_WIDTH - MARGIN_X, y: 38 },
      thickness: 0.75,
      color: BORDER,
    });
    p.drawText(`Ocean6 Holidays  |  ${payload.contactNumbers}  |  ${payload.termsUrl}`, {
      x: MARGIN_X,
      y: 24,
      size: 7.5,
      font: fontRegular,
      color: TEXT_MUTED,
    });
    p.drawText(`Page ${pageNum}`, {
      x: PAGE_WIDTH - MARGIN_X - 36,
      y: 24,
      size: 7.5,
      font: fontBold,
      color: NAVY,
    });
  };

  let pageCount = 1;
  const ensureSpace = (needed: number) => {
    if (y - needed < 56) {
      drawFooter(page, pageCount);
      page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      pageCount += 1;
      y = PAGE_HEIGHT - 42;
      // Thin brand bar on continuation pages
      page.drawRectangle({
        x: 0,
        y: PAGE_HEIGHT - 8,
        width: PAGE_WIDTH,
        height: 8,
        color: NAVY,
      });
      page.drawRectangle({
        x: 0,
        y: PAGE_HEIGHT - 11,
        width: PAGE_WIDTH,
        height: 3,
        color: AMBER,
      });
    }
  };

  // Top brand accent strip
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - 8,
    width: PAGE_WIDTH,
    height: 8,
    color: NAVY,
  });
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - 11,
    width: PAGE_WIDTH,
    height: 3,
    color: AMBER,
  });

  // Header area with official logo
  y -= 10;
  if (logoImage) {
    const logoWidth = 195;
    const logoHeight = (logoImage.height / logoImage.width) * logoWidth;
    page.drawImage(logoImage, {
      x: MARGIN_X,
      y: y - logoHeight + 6,
      width: logoWidth,
      height: logoHeight,
    });
  } else {
    page.drawText("OCEAN6 HOLIDAYS", {
      x: MARGIN_X,
      y: y - 16,
      size: 18,
      font: fontBold,
      color: NAVY,
    });
  }

  // Right side quote metadata box
  const metaRightX = PAGE_WIDTH - MARGIN_X;
  const titleText = "CUSTOMISED HOLIDAY QUOTATION";
  const titleSize = 9.5;
  page.drawText(titleText, {
    x: metaRightX - fontBold.widthOfTextAtSize(titleText, titleSize),
    y: y - 4,
    size: titleSize,
    font: fontBold,
    color: OCEAN,
  });

  const refText = `Quote Reference: ${payload.quoteId}`;
  page.drawText(refText, {
    x: metaRightX - fontBold.widthOfTextAtSize(refText, 9),
    y: y - 18,
    size: 9,
    font: fontBold,
    color: NAVY,
  });

  const dateText = `Quotation Date: ${formatDateIN(payload.quotationDate)}`;
  page.drawText(dateText, {
    x: metaRightX - fontRegular.widthOfTextAtSize(dateText, 8.5),
    y: y - 31,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  y -= 50;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_WIDTH - MARGIN_X, y },
    thickness: 1.5,
    color: TEAL,
  });

  // Greeting
  y -= 20;
  page.drawText(`Dear ${payload.guestName},`, {
    x: MARGIN_X,
    y,
    size: 11,
    font: fontBold,
    color: NAVY,
  });
  y -= 15;
  page.drawText(
    "Greetings from Ocean6 Holidays! We are delighted to share your customised holiday package quotation.",
    {
      x: MARGIN_X,
      y,
      size: 9.2,
      font: fontRegular,
      color: TEXT_DARK,
    }
  );

  // Section header helper
  const drawSectionHeader = (label: string) => {
    ensureSpace(34);
    y -= 22;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 4,
      width: CONTENT_WIDTH,
      height: 20,
      color: NAVY,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 4,
      width: 4,
      height: 20,
      color: AMBER,
    });
    page.drawText(label, {
      x: MARGIN_X + 12,
      y: y + 2,
      size: 9.5,
      font: fontBold,
      color: WHITE,
    });
    y -= 14;
  };

  // Tour Details grid
  drawSectionHeader("TOUR DETAILS");
  const mealInfo = MEAL_PLAN_LABELS[payload.mealPlan] ?? MEAL_PLAN_LABELS.CP;

  const tourRows: Array<[string, string]> = [
    ["Destination", `${payload.destinations.join(", ")} (${payload.states.join(", ")})`],
    ["Pickup / Drop", `${payload.pickupPoint}  to  ${payload.dropPoint}`],
    ["Travel Dates", `${formatDateIN(payload.checkInDate)} to ${formatDateIN(payload.checkOutDate)}`],
    ["Duration", `${payload.nights} Nights / ${payload.days} Days`],
    [
      "Total Guests",
      `${payload.totalPax} (${payload.adults} Adult${payload.adults > 1 ? "s" : ""}${payload.children > 0 ? `, ${payload.children} Child${payload.children > 1 ? "ren" : ""}` : ""})`,
    ],
    ["Rooms", `${payload.roomCount} Room(s)${payload.extraBeds > 0 ? ` + ${payload.extraBeds} Extra Bed(s)` : ""}`],
    ["Accommodation", `${payload.accommodationCategoryName} (${payload.roomType})`],
    ["Room Occupancy", payload.occupancyLabel],
    ["Meal Plan", mealInfo.label],
    ["Transportation", `${payload.vehicleCount} x ${payload.vehicleCategoryName} (${payload.vehicleType})`],
  ];

  const col1Width = 145;
  const col2Width = CONTENT_WIDTH - col1Width - 16;

  for (let i = 0; i < tourRows.length; i++) {
    const [k, v] = tourRows[i];
    const wrapped = wrapText(v, fontRegular, 8.8, col2Width);
    const rowHeight = Math.max(18, wrapped.length * 12 + 6);
    ensureSpace(rowHeight + 2);

    y -= rowHeight;
    if (i % 2 === 0) {
      page.drawRectangle({
        x: MARGIN_X,
        y,
        width: CONTENT_WIDTH,
        height: rowHeight,
        color: BG_LIGHT,
      });
    }
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: CONTENT_WIDTH,
      height: rowHeight,
      borderColor: BORDER,
      borderWidth: 0.4,
    });
    page.drawText(k, {
      x: MARGIN_X + 8,
      y: y + rowHeight - 12.5,
      size: 8.6,
      font: fontBold,
      color: NAVY,
    });
    wrapped.forEach((line, idx) => {
      page.drawText(line, {
        x: MARGIN_X + col1Width + 8,
        y: y + rowHeight - 12.5 - idx * 11.5,
        size: 8.8,
        font: fontRegular,
        color: TEXT_DARK,
      });
    });
  }

  // Package Cost table
  drawSectionHeader("PACKAGE COST SUMMARY");
  const costRows: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: "Total Package Cost (Before GST)", value: formatRsForPdf(payload.netQuotation) },
    { label: "Per Person Cost (Before GST)", value: formatRsForPdf(payload.perPersonCost) },
    { label: `GST (${payload.gstPercent}%)`, value: formatRsForPdf(payload.gstAmount) },
    {
      label: "TOTAL PAYABLE (INCLUDING GST)",
      value: formatRsForPdf(payload.finalPayable),
      highlight: true,
    },
    {
      label: "Per Person Cost (Including GST)",
      value: formatRsForPdf(payload.perPersonWithGst),
    },
  ];

  for (const row of costRows) {
    ensureSpace(26);
    const h = row.highlight ? 26 : 20;
    y -= h;
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: CONTENT_WIDTH,
      height: h,
      color: row.highlight ? NAVY : WHITE,
      borderColor: row.highlight ? NAVY : BORDER,
      borderWidth: 0.6,
    });
    page.drawText(row.label, {
      x: MARGIN_X + 10,
      y: y + (h - 9) / 2,
      size: row.highlight ? 9.8 : 8.9,
      font: fontBold,
      color: row.highlight ? WHITE : TEXT_DARK,
    });
    const valFont = fontBold;
    const valSize = row.highlight ? 11 : 9.2;
    const valW = valFont.widthOfTextAtSize(row.value, valSize);
    page.drawText(row.value, {
      x: PAGE_WIDTH - MARGIN_X - 10 - valW,
      y: y + (h - valSize) / 2 + 1,
      size: valSize,
      font: valFont,
      color: row.highlight ? AMBER : NAVY,
    });
  }

  // Inclusions & Exclusions
  const { inclusions, exclusions, notes } = buildDynamicInclusionsAndExclusions(payload);

  const drawBulletSection = (title: string, items: string[], bulletColor: typeof TEAL) => {
    drawSectionHeader(title);
    for (const item of items) {
      const wrapped = wrapText(item, fontRegular, 8.6, CONTENT_WIDTH - 22);
      const h = wrapped.length * 11.5 + 3;
      ensureSpace(h + 2);
      y -= 4;
      page.drawCircle({
        x: MARGIN_X + 6,
        y: y - 3,
        size: 2.2,
        color: bulletColor,
      });
      wrapped.forEach((line, idx) => {
        page.drawText(line, {
          x: MARGIN_X + 15,
          y: y - 6 - idx * 11.5,
          size: 8.6,
          font: fontRegular,
          color: TEXT_DARK,
        });
      });
      y -= h - 3;
    }
  };

  drawBulletSection("TOUR INCLUDES", inclusions, TEAL);
  drawBulletSection("TOUR EXCLUDES", exclusions, rgb(0.75, 0.25, 0.25));

  if (payload.specialRemarks && payload.specialRemarks.trim().length > 0) {
    drawSectionHeader("SPECIAL REMARKS");
    const wrapped = wrapText(payload.specialRemarks.trim(), fontRegular, 8.8, CONTENT_WIDTH - 16);
    const boxH = wrapped.length * 12 + 14;
    ensureSpace(boxH + 4);
    y -= boxH + 4;
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: CONTENT_WIDTH,
      height: boxH,
      color: rgb(1, 0.98, 0.91),
      borderColor: AMBER,
      borderWidth: 0.75,
    });
    wrapped.forEach((line, idx) => {
      page.drawText(line, {
        x: MARGIN_X + 8,
        y: y + boxH - 14 - idx * 12,
        size: 8.8,
        font: fontRegular,
        color: TEXT_DARK,
      });
    });
  }

  drawBulletSection("IMPORTANT NOTES", notes, OCEAN);

  // Contact box
  ensureSpace(46);
  y -= 44;
  page.drawRectangle({
    x: MARGIN_X,
    y,
    width: CONTENT_WIDTH,
    height: 36,
    color: BG_LIGHT,
    borderColor: TEAL,
    borderWidth: 0.75,
  });
  page.drawText("NEED ASSISTANCE OR READY TO CONFIRM?", {
    x: MARGIN_X + 10,
    y: y + 21,
    size: 8,
    font: fontBold,
    color: NAVY,
  });
  page.drawText(`Call / WhatsApp: ${payload.contactNumbers}   |   Terms: ${payload.termsUrl}`, {
    x: MARGIN_X + 10,
    y: y + 8,
    size: 8.4,
    font: fontRegular,
    color: OCEAN,
  });

  drawFooter(page, pageCount);

  return pdfDoc.save();
}
