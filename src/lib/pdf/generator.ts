import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import fs from "node:fs/promises";
import path from "node:path";
import {
  buildDynamicInclusionsAndExclusions,
  type ClientQuotationPayload,
} from "@/lib/costing/client-quote";
import { MEAL_PLAN_LABELS } from "@/lib/constants/india";
import { formatDateIN } from "@/lib/utils/format";

// Brand palette sampled directly from public/ocean6-logo.png
const NAVY = rgb(0.004, 0.137, 0.365);    // #01235D (logo blue)
const OCEAN = rgb(0.04, 0.43, 0.60);      // #0B6E99
const TEAL = rgb(0.05, 0.60, 0.65);       // #0E9AA7
const AMBER = rgb(0.980, 0.776, 0.114);   // #FAC61D (logo gold)
const GOLD_BG = rgb(0.996, 0.955, 0.812); // #FEF4CF (mild light yellow-gold tint from logo)
const CORAL = rgb(0.75, 0.25, 0.25);      // Exclusions bullet
const TEXT_DARK = rgb(0.11, 0.16, 0.23);  // #1E293B
const TEXT_MUTED = rgb(0.39, 0.45, 0.55); // #64748B
const BG_LIGHT = rgb(0.955, 0.973, 0.992);// #F4F8FD
const BG_DAY_HEAD = rgb(0.91, 0.945, 0.98);// #E8F1FA
const BORDER = rgb(0.83, 0.875, 0.925);   // #D4DFEC
const WHITE = rgb(1, 1, 1);

const PAGE_WIDTH = 595.28;  // A4 width in pt
const PAGE_HEIGHT = 841.89; // A4 height in pt
const MARGIN_X = 38;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const FOOTER_SAFE_Y = 58;

const MONTHS_UPPER = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

function formatRsForPdf(amount: number): string {
  const num = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(num));
  return `${num < 0 ? "-" : ""}Rs. ${formatted}`;
}

function formatDayDateUpper(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return formatDateIN(iso).toUpperCase();
  return `${m[3]} ${MONTHS_UPPER[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
}

function safeAscii(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = safeAscii(text);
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
 * Generates a clean, spacious A4 portrait corporate PDF quotation for Ocean6 Holidays.
 * Uses the original classic layout with increased font sizes, generous spacing,
 * and the complete Day-wise Travel & Stay Itinerary.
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

  // Embed official Ocean6 logo if available
  let logoImage: Awaited<ReturnType<PDFDocument["embedPng"]>> | null = null;
  try {
    const relPath = (logoPathOverride || "/ocean6-logo.png").replace(/^\/+/, "");
    const absPath = path.join(process.cwd(), "public", relPath);
    const logoBytes = await fs.readFile(absPath);
    logoImage = await pdfDoc.embedPng(logoBytes);
  } catch {
    logoImage = null;
  }

  const drawTopBrandBar = (p: PDFPage) => {
    p.drawRectangle({
      x: 0,
      y: PAGE_HEIGHT - 8,
      width: PAGE_WIDTH,
      height: 8,
      color: NAVY,
    });
    p.drawRectangle({
      x: 0,
      y: PAGE_HEIGHT - 11.5,
      width: PAGE_WIDTH,
      height: 3.5,
      color: AMBER,
    });
  };

  const pages: PDFPage[] = [];
  let page: PDFPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  pages.push(page);
  drawTopBrandBar(page);
  let y = PAGE_HEIGHT - 36;

  const ensureSpace = (needed: number) => {
    if (y - needed < FOOTER_SAFE_Y) {
      page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      pages.push(page);
      drawTopBrandBar(page);
      y = PAGE_HEIGHT - 42;
    }
  };

  const drawSectionHeader = (title: string, gapBefore = 20) => {
    ensureSpace(gapBefore + 42);
    y -= gapBefore;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 22,
      width: CONTENT_WIDTH,
      height: 22,
      color: GOLD_BG,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 22,
      width: 4.5,
      height: 22,
      color: NAVY,
    });
    page.drawText(title, {
      x: MARGIN_X + 12,
      y: y - 14.8,
      size: 10.2,
      font: fontBold,
      color: NAVY,
    });
    y -= 28;
  };

  // ==================== HEADER WITH OFFICIAL LOGO ====================
  if (logoImage) {
    const logoWidth = 195;
    const logoHeight = (logoImage.height / logoImage.width) * logoWidth;
    page.drawImage(logoImage, {
      x: MARGIN_X,
      y: y - logoHeight + 4,
      width: logoWidth,
      height: logoHeight,
    });
  } else {
    page.drawText("OCEAN6 HOLIDAYS", {
      x: MARGIN_X,
      y: y - 24,
      size: 19,
      font: fontBold,
      color: NAVY,
    });
  }

  // Right-aligned quotation reference badge
  const refBoxW = 192;
  const refBoxH = 52;
  const refBoxX = PAGE_WIDTH - MARGIN_X - refBoxW;
  page.drawRectangle({
    x: refBoxX,
    y: y - refBoxH + 4,
    width: refBoxW,
    height: refBoxH,
    color: BG_LIGHT,
    borderColor: BORDER,
    borderWidth: 0.75,
  });
  page.drawRectangle({
    x: refBoxX,
    y: y - refBoxH + 4,
    width: 4,
    height: refBoxH,
    color: TEAL,
  });
  page.drawText("QUOTATION REFERENCE", {
    x: refBoxX + 11,
    y: y - 9,
    size: 7.8,
    font: fontBold,
    color: TEXT_MUTED,
  });
  page.drawText(payload.quoteId, {
    x: refBoxX + 11,
    y: y - 24,
    size: 12,
    font: fontBold,
    color: NAVY,
  });
  page.drawText(`Date: ${formatDateIN(payload.quotationDate)}`, {
    x: refBoxX + 11,
    y: y - 39,
    size: 9,
    font: fontRegular,
    color: TEXT_DARK,
  });

  y -= 66;

  // Title divider & heading
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_WIDTH - MARGIN_X, y },
    thickness: 1.2,
    color: TEAL,
  });
  y -= 26;
  page.drawText("CUSTOMISED HOLIDAY QUOTATION", {
    x: MARGIN_X,
    y,
    size: 16,
    font: fontBold,
    color: NAVY,
  });
  y -= 24;

  // Greeting
  page.drawText(`Dear ${safeAscii(payload.guestName)},`, {
    x: MARGIN_X,
    y,
    size: 11,
    font: fontBold,
    color: TEXT_DARK,
  });
  y -= 17;
  const introLines = wrapText(
    "Greetings from Ocean6 Holidays! We are delighted to share your customised holiday package quotation.",
    fontRegular,
    10.2,
    CONTENT_WIDTH
  );
  for (const line of introLines) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: 10.2,
      font: fontRegular,
      color: TEXT_DARK,
    });
    y -= 14.5;
  }

  // ==================== TOUR DETAILS TABLE ====================
  drawSectionHeader("TOUR DETAILS", 12);

  const mealInfo = MEAL_PLAN_LABELS[payload.mealPlan] ?? MEAL_PLAN_LABELS.CP;
  const tourRows: Array<[string, string]> = [
    ["Destination", `${payload.destinations.join(", ")} (${payload.states.join(", ")})`],
    ["Pickup Point", payload.pickupPoint],
    ["Drop Point", payload.dropPoint],
    ["Check-in / Check-out", `${formatDateIN(payload.checkInDate)}  to  ${formatDateIN(payload.checkOutDate)}`],
    ["Duration", `${payload.nights} Nights / ${payload.days} Days`],
    [
      "Total Guests",
      `${payload.totalPax} Guests (${payload.adults} Adult${payload.adults > 1 ? "s" : ""}${payload.children > 0 ? `, ${payload.children} Child${payload.children > 1 ? "ren" : ""}` : ""})`,
    ],
    ["Rooms", `${payload.roomCount} Room(s)${payload.extraBeds > 0 ? ` + ${payload.extraBeds} Extra Bed(s)` : ""}`],
    ["Accommodation", `${payload.accommodationCategoryName} (${payload.roomType})`],
    ["Room Occupancy", payload.occupancyLabel],
    ["Meal Plan", mealInfo.label],
    ["Transportation", `${payload.vehicleCategoryName} (${payload.vehicleType})`],
    ["Number of Vehicles", `${payload.vehicleCount}`],
  ];

  const col1Width = 165;
  const col2Width = CONTENT_WIDTH - col1Width - 18;

  for (let i = 0; i < tourRows.length; i++) {
    const [k, v] = tourRows[i];
    const wrapped = wrapText(v, fontRegular, 9.6, col2Width);
    const rowHeight = Math.max(23, wrapped.length * 13.5 + 9);
    ensureSpace(rowHeight + 2);

    y -= rowHeight;
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: CONTENT_WIDTH,
      height: rowHeight,
      color: i % 2 === 0 ? BG_LIGHT : WHITE,
      borderColor: BORDER,
      borderWidth: 0.45,
    });
    page.drawText(k, {
      x: MARGIN_X + 10,
      y: y + rowHeight - 15.2,
      size: 9.5,
      font: fontBold,
      color: NAVY,
    });
    wrapped.forEach((line, idx) => {
      page.drawText(line, {
        x: MARGIN_X + col1Width + 10,
        y: y + rowHeight - 15.2 - idx * 13.5,
        size: 9.6,
        font: fontRegular,
        color: TEXT_DARK,
      });
    });
  }

  // ==================== DAY-WISE TRAVEL & STAY ITINERARY ====================
  if (payload.stayDays && payload.stayDays.length > 0) {
    drawSectionHeader("DAY-WISE TRAVEL & STAY ITINERARY", 22);

    const orderedDays = [...payload.stayDays].sort(
      (a, b) => a.stayDate.localeCompare(b.stayDate) || a.dayNumber - b.dayNumber
    );

    const dayLabelW = 112;
    const dayValW = CONTENT_WIDTH - dayLabelW - 26;

    orderedDays.forEach((sd, idx) => {
      const fields: Array<[string, string]> = [];
      if (sd.destination?.trim()) fields.push(["Destination", sd.destination.trim()]);
      if (sd.propertyName?.trim()) fields.push(["Hotel / Property", sd.propertyName.trim()]);
      if (sd.roomType?.trim()) fields.push(["Room Type", sd.roomType.trim()]);
      if (sd.notes?.trim()) fields.push(["Plan / Activities", sd.notes.trim()]);

      const wrappedFields = fields.map(([k, v]) => ({
        k,
        lines: wrapText(v, fontRegular, 9.6, dayValW),
      }));

      const headerH = 22;
      const bodyPadTop = 8;
      const bodyPadBottom = 8;
      const lineStep = 13.5;
      const fieldGap = 4;
      const bodyH =
        wrappedFields.length > 0
          ? bodyPadTop +
            bodyPadBottom +
            wrappedFields.reduce((s, f) => s + f.lines.length * lineStep + fieldGap, 0) -
            fieldGap
          : 22;
      const totalCardH = headerH + bodyH;

      ensureSpace(totalCardH + 10);
      y -= 8;
      const cardBottom = y - totalCardH;

      // Outer day card
      page.drawRectangle({
        x: MARGIN_X,
        y: cardBottom,
        width: CONTENT_WIDTH,
        height: totalCardH,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.65,
      });

      // Left accent bar
      page.drawRectangle({
        x: MARGIN_X,
        y: cardBottom,
        width: 4,
        height: totalCardH,
        color: OCEAN,
      });

      // Soft header bar
      page.drawRectangle({
        x: MARGIN_X + 4,
        y: cardBottom + bodyH,
        width: CONTENT_WIDTH - 4,
        height: headerH,
        color: BG_DAY_HEAD,
      });
      // Derive Check-in – Check-out date range (no Day 1 / Day 2 label)
      const checkInLabel = formatDayDateUpper(sd.stayDate);
      const nextDateIso =
        sd.checkOutDate?.trim() ||
        orderedDays[idx + 1]?.stayDate ||
        payload.checkOutDate;
      const hasRange =
        Boolean(nextDateIso) && nextDateIso.trim() !== sd.stayDate.trim();
      const cardHeading = hasRange
        ? `${checkInLabel}  -  ${formatDayDateUpper(nextDateIso)}`
        : checkInLabel;

      page.drawText(cardHeading, {
        x: MARGIN_X + 13,
        y: cardBottom + bodyH + 7,
        size: 10,
        font: fontBold,
        color: NAVY,
      });

      // Body rows (omitting empty fields)
      let cy = cardBottom + bodyH - bodyPadTop - 10;
      for (const f of wrappedFields) {
        page.drawText(`${f.k}:`, {
          x: MARGIN_X + 13,
          y: cy,
          size: 9.4,
          font: fontBold,
          color: NAVY,
        });
        f.lines.forEach((line, li) => {
          page.drawText(line, {
            x: MARGIN_X + dayLabelW + 13,
            y: cy - li * lineStep,
            size: 9.6,
            font: f.k === "Hotel / Property" ? fontBold : fontRegular,
            color: TEXT_DARK,
          });
        });
        cy -= f.lines.length * lineStep + fieldGap;
      }

      y = cardBottom - 2;
    });
  }

  // ==================== PACKAGE COST SUMMARY ====================
  // Keep header + all 5 rows together on the same page
  ensureSpace(172);
  drawSectionHeader("PACKAGE COST SUMMARY", 22);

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
    const h = row.highlight ? 32 : 25;
    y -= h;
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: CONTENT_WIDTH,
      height: h,
      color: row.highlight ? NAVY : WHITE,
      borderColor: row.highlight ? NAVY : BORDER,
      borderWidth: row.highlight ? 0.8 : 0.55,
    });
    page.drawText(row.label, {
      x: MARGIN_X + 12,
      y: y + (h - 10) / 2 + 1,
      size: row.highlight ? 10.8 : 9.9,
      font: fontBold,
      color: row.highlight ? WHITE : TEXT_DARK,
    });
    const valSize = row.highlight ? 12.6 : 10.4;
    const valW = fontBold.widthOfTextAtSize(row.value, valSize);
    page.drawText(row.value, {
      x: PAGE_WIDTH - MARGIN_X - 12 - valW,
      y: y + (h - valSize) / 2 + 1.5,
      size: valSize,
      font: fontBold,
      color: row.highlight ? AMBER : NAVY,
    });
  }

  // ==================== INCLUSIONS, EXCLUSIONS & NOTES ====================
  const { inclusions, exclusions, notes } = buildDynamicInclusionsAndExclusions(payload);

  const drawBulletSection = (title: string, items: string[], bulletColor: typeof TEAL) => {
    drawSectionHeader(title, 22);
    for (const item of items) {
      const wrapped = wrapText(item, fontRegular, 9.7, CONTENT_WIDTH - 24);
      const lineStep = 14;
      const itemGap = 6;
      const h = wrapped.length * lineStep + itemGap;
      ensureSpace(h + 2);
      y -= 5;
      page.drawCircle({
        x: MARGIN_X + 7,
        y: y - 4,
        size: 2.6,
        color: bulletColor,
      });
      wrapped.forEach((line, idx) => {
        page.drawText(line, {
          x: MARGIN_X + 18,
          y: y - 7.5 - idx * lineStep,
          size: 9.7,
          font: fontRegular,
          color: TEXT_DARK,
        });
      });
      y -= h - 4;
    }
  };

  drawBulletSection("TOUR INCLUDES", inclusions, TEAL);
  drawBulletSection("TOUR EXCLUDES", exclusions, CORAL);

  if (payload.specialRemarks && payload.specialRemarks.trim().length > 0) {
    drawSectionHeader("SPECIAL REMARKS", 22);
    const wrapped = wrapText(payload.specialRemarks.trim(), fontRegular, 9.8, CONTENT_WIDTH - 22);
    const boxH = wrapped.length * 14 + 18;
    ensureSpace(boxH + 6);
    y -= boxH + 6;
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: CONTENT_WIDTH,
      height: boxH,
      color: rgb(1, 0.98, 0.91),
      borderColor: AMBER,
      borderWidth: 0.85,
    });
    wrapped.forEach((line, idx) => {
      page.drawText(line, {
        x: MARGIN_X + 11,
        y: y + boxH - 17 - idx * 14,
        size: 9.8,
        font: fontRegular,
        color: TEXT_DARK,
      });
    });
  }

  drawBulletSection("IMPORTANT NOTES", notes, OCEAN);

  // ==================== CONTACT BOX ====================
  ensureSpace(74);
  y -= 64;
  page.drawRectangle({
    x: MARGIN_X,
    y,
    width: CONTENT_WIDTH,
    height: 46,
    color: BG_LIGHT,
    borderColor: TEAL,
    borderWidth: 0.9,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y,
    width: 4.5,
    height: 46,
    color: TEAL,
  });
  page.drawText("NEED ASSISTANCE OR READY TO CONFIRM?", {
    x: MARGIN_X + 14,
    y: y + 27,
    size: 9.6,
    font: fontBold,
    color: NAVY,
  });
  page.drawText(`Call / WhatsApp: ${payload.contactNumbers}   |   Terms: ${payload.termsUrl}`, {
    x: MARGIN_X + 14,
    y: y + 11,
    size: 9.2,
    font: fontRegular,
    color: OCEAN,
  });

  // ==================== TWO-PASS FOOTER (Page X of Y) ====================
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    p.drawLine({
      start: { x: MARGIN_X, y: 40 },
      end: { x: PAGE_WIDTH - MARGIN_X, y: 40 },
      thickness: 0.75,
      color: BORDER,
    });
    p.drawText(`Ocean6 Holidays  |  ${payload.contactNumbers}  |  ${payload.termsUrl}`, {
      x: MARGIN_X,
      y: 25,
      size: 8.2,
      font: fontRegular,
      color: TEXT_MUTED,
    });
    const pageLabel = `Page ${idx + 1} of ${totalPages}`;
    const labelW = fontBold.widthOfTextAtSize(pageLabel, 8.2);
    p.drawText(pageLabel, {
      x: PAGE_WIDTH - MARGIN_X - labelW,
      y: 25,
      size: 8.2,
      font: fontBold,
      color: NAVY,
    });
  });

  return pdfDoc.save();
}
