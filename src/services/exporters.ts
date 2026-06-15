import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { strToU8, zipSync } from "fflate";
import type { AppData, ExportOptions, GroceryItem } from "../types";
import {
  budgetRows,
  categoryById,
  categoryTotals,
  expensesForMonth,
  groceryListSummary,
  itemActualTotal,
  itemTotal,
  listItems,
  monthlySummary,
  paymentTotals,
} from "../utils/calculations";
import { formatDate, getMonthKey, monthLabel } from "../utils/format";

type Rgb = [number, number, number];

const rgb = (red: number, green: number, blue: number): Rgb => [red, green, blue];

const colors = {
  forest: rgb(18, 60, 47),
  sage: rgb(95, 127, 103),
  mint: rgb(190, 224, 202),
  gold: rgb(190, 151, 76),
  ivory: rgb(248, 244, 234),
  charcoal: rgb(39, 43, 40),
  coral: rgb(192, 83, 79),
  slate: rgb(93, 104, 100),
};

const PDF_FONT_SIZE = 12;
const PDF_MARGIN = 24;
const PDF_CONTENT_WIDTH = 547;

function setPdfFontSize(pdf: jsPDF, _size = PDF_FONT_SIZE) {
  pdf.setFontSize(PDF_FONT_SIZE);
}

function currencyPdf(value: number) {
  return `INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(value))}`;
}

function setFill(pdf: jsPDF, rgb: readonly number[]) {
  pdf.setFillColor(rgb[0], rgb[1], rgb[2]);
}

function setText(pdf: jsPDF, rgb: readonly number[]) {
  pdf.setTextColor(rgb[0], rgb[1], rgb[2]);
}

function brandHeader(pdf: jsPDF, title: string, subtitle: string, includeBranding: boolean) {
  const width = pdf.internal.pageSize.getWidth();
  setFill(pdf, colors.ivory);
  pdf.rect(0, 0, width, 88, "F");
  setFill(pdf, colors.forest);
  pdf.roundedRect(PDF_MARGIN, 20, 36, 36, 8, 8, "F");
  setText(pdf, colors.ivory);
  pdf.setFont("helvetica", "bold");
  setPdfFontSize(pdf, 16);
  pdf.text("GK", PDF_MARGIN + 8, 44);
  setText(pdf, colors.forest);
  setPdfFontSize(pdf, 20);
  pdf.text(title, 72, 38, { maxWidth: width - 190 });
  setText(pdf, colors.slate);
  pdf.setFont("helvetica", "normal");
  setPdfFontSize(pdf, 14);
  pdf.text(subtitle, 72, 60, { maxWidth: width - 190 });
  if (includeBranding) {
    setText(pdf, colors.gold);
    pdf.setFont("helvetica", "bold");
    setPdfFontSize(pdf, 14);
    pdf.text("Grocery Khata", width - 124, 38);
  }
}

function footer(pdf: jsPDF) {
  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    setText(pdf, colors.slate);
    setPdfFontSize(pdf, 14);
    pdf.text(`Generated ${formatDate(new Date().toISOString())}`, PDF_MARGIN, pdf.internal.pageSize.getHeight() - 18);
    pdf.text(`Page ${page} of ${pageCount}`, pdf.internal.pageSize.getWidth() - 100, pdf.internal.pageSize.getHeight() - 18);
  }
}

function groupItemsByCategory(data: AppData, items: GroceryItem[]) {
  const grouped = new Map<string, GroceryItem[]>();
  items.forEach((item) => {
    const category = categoryById(data.categories, item.categoryId)?.name ?? "Other";
    grouped.set(category, [...(grouped.get(category) ?? []), item]);
  });
  return Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b));
}

function purchasedMonthGroceryItems(data: AppData, monthKey: string) {
  const listIds = new Set(data.groceryLists.filter((list) => !list.archived && list.monthKey === monthKey).map((list) => list.id));
  return data.groceryItems
    .filter((item) => listIds.has(item.listId) && item.purchased)
    .sort((a, b) => {
      const categoryA = categoryById(data.categories, a.categoryId)?.name ?? "Other";
      const categoryB = categoryById(data.categories, b.categoryId)?.name ?? "Other";
      return categoryA.localeCompare(categoryB) || a.name.localeCompare(b.name);
    });
}

export function exportGroceryPdf(data: AppData, options: ExportOptions) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const list = data.groceryLists.find((entry) => entry.id === options.groceryListId) ?? data.groceryLists[0];
  const filteredItems = list
    ? listItems(data, list.id).filter((item) => (item.purchased ? options.includePurchased : options.includePending))
    : [];
  const summary = groceryListSummary(filteredItems);
  brandHeader(pdf, list?.title ?? "Grocery List", `${monthLabel(options.monthKey)} | ${summary.totalItems} items`, options.includeBranding);

  setFill(pdf, colors.forest);
  pdf.roundedRect(PDF_MARGIN, 104, 255, 54, 10, 10, "F");
  setText(pdf, colors.ivory);
  pdf.setFont("helvetica", "bold");
  setPdfFontSize(pdf, 14);
  pdf.text("Estimated Total", 38, 124);
  setPdfFontSize(pdf, 20);
  pdf.text(currencyPdf(summary.estimatedTotal), 38, 150);

  setFill(pdf, colors.mint);
  pdf.roundedRect(287, 104, 134, 54, 10, 10, "F");
  setText(pdf, colors.forest);
  setPdfFontSize(pdf, 14);
  pdf.text("Purchased", 301, 124);
  setPdfFontSize(pdf, 18);
  pdf.text(String(summary.purchasedItems), 301, 150);

  setFill(pdf, colors.gold);
  pdf.roundedRect(429, 104, 134, 54, 10, 10, "F");
  setText(pdf, colors.ivory);
  setPdfFontSize(pdf, 14);
  pdf.text("Pending", 443, 124);
  setPdfFontSize(pdf, 18);
  pdf.text(String(summary.pendingItems), 443, 150);

  let y = 184;
  groupItemsByCategory(data, filteredItems).forEach(([category, items]) => {
    const categoryTotal = items.reduce((total, item) => total + itemTotal(item), 0);
    setFill(pdf, colors.ivory);
    pdf.roundedRect(PDF_MARGIN, y - 12, PDF_CONTENT_WIDTH, 24, 6, 6, "F");
    setText(pdf, colors.forest);
    pdf.setFont("helvetica", "bold");
    setPdfFontSize(pdf, 14);
    pdf.text(category, 36, y + 6, { maxWidth: 350 });
    if (options.includeCategoryTotals) {
      setText(pdf, colors.gold);
      pdf.text(currencyPdf(categoryTotal), 448, y + 6);
    }
    y += 20;

    autoTable(pdf, {
      startY: y,
      head: [["Item", "Qty", "Status", ...(options.includePrices ? ["Estimate", "Actual"] : []), ...(options.includeNotes ? ["Notes"] : [])]],
      body: items.map((item) => [
        item.name,
        `${item.quantity} ${item.unit}`,
        item.purchased ? "Purchased" : "Pending",
        ...(options.includePrices ? [currencyPdf(itemTotal(item)), currencyPdf(itemActualTotal(item))] : []),
        ...(options.includeNotes ? [item.notes || "-"] : []),
      ]),
      theme: "grid",
      styles: {
        fontSize: PDF_FONT_SIZE,
        cellPadding: { top: 2, right: 3, bottom: 2, left: 3 },
        lineColor: [224, 217, 202],
        lineWidth: 0.4,
        textColor: colors.charcoal,
        overflow: "ellipsize",
      },
      headStyles: { fillColor: colors.forest, textColor: colors.ivory, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [252, 249, 242] },
      margin: { left: PDF_MARGIN, right: PDF_MARGIN, bottom: 36 },
    });
    y = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30;
    y += 12;
    if (y > 766) {
      pdf.addPage();
      y = 44;
    }
  });

  footer(pdf);
  pdf.save(`grocery-khata-${list?.title.replace(/\s+/g, "-").toLowerCase() ?? "list"}.pdf`);
}

export function exportPurchasedGroceryMonthPdf(data: AppData, monthKey = getMonthKey()) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const items = purchasedMonthGroceryItems(data, monthKey);
  const categoryCount = new Set(items.map((item) => item.categoryId)).size;
  const actualTotal = items.reduce((total, item) => total + itemActualTotal(item), 0);

  brandHeader(pdf, "Purchased Grocery", `${monthLabel(monthKey)} | ${items.length} purchased items`, true);

  setFill(pdf, colors.forest);
  pdf.roundedRect(PDF_MARGIN, 104, 255, 54, 10, 10, "F");
  setText(pdf, colors.ivory);
  pdf.setFont("helvetica", "bold");
  setPdfFontSize(pdf);
  pdf.text("Actual Total", 38, 124);
  pdf.text(currencyPdf(actualTotal), 38, 150, { maxWidth: 222 });

  setFill(pdf, colors.mint);
  pdf.roundedRect(287, 104, 134, 54, 10, 10, "F");
  setText(pdf, colors.forest);
  pdf.text("Purchased", 301, 124);
  pdf.text(String(items.length), 301, 150);

  setFill(pdf, colors.gold);
  pdf.roundedRect(429, 104, 134, 54, 10, 10, "F");
  setText(pdf, colors.ivory);
  pdf.text("Categories", 443, 124);
  pdf.text(String(categoryCount), 443, 150);

  let y = 184;
  const groupedItems = groupItemsByCategory(data, items);
  if (!groupedItems.length) {
    setText(pdf, colors.slate);
    pdf.setFont("helvetica", "normal");
    setPdfFontSize(pdf);
    pdf.text("No purchased grocery items found for this month.", PDF_MARGIN, y);
  }

  groupedItems.forEach(([category, groupItems]) => {
    const categoryTotal = groupItems.reduce((total, item) => total + itemActualTotal(item), 0);
    setFill(pdf, colors.ivory);
    pdf.roundedRect(PDF_MARGIN, y - 12, PDF_CONTENT_WIDTH, 24, 6, 6, "F");
    setText(pdf, colors.forest);
    pdf.setFont("helvetica", "bold");
    setPdfFontSize(pdf);
    pdf.text(category, 36, y + 6, { maxWidth: 350 });
    setText(pdf, colors.gold);
    pdf.text(currencyPdf(categoryTotal), 448, y + 6);
    y += 20;

    autoTable(pdf, {
      startY: y,
      head: [["Item", "Category", "Qty", "Unit", "Actual Price", "Actual Total", "Notes"]],
      body: groupItems.map((item) => [
        item.name,
        categoryById(data.categories, item.categoryId)?.name ?? "Other",
        item.quantity,
        item.unit,
        currencyPdf(item.actualPricePerUnit),
        currencyPdf(itemActualTotal(item)),
        item.notes || "-",
      ]),
      theme: "grid",
      styles: {
        fontSize: PDF_FONT_SIZE,
        cellPadding: { top: 2, right: 3, bottom: 2, left: 3 },
        lineColor: [224, 217, 202],
        lineWidth: 0.4,
        textColor: colors.charcoal,
        overflow: "ellipsize",
      },
      headStyles: { fillColor: colors.forest, textColor: colors.ivory, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [252, 249, 242] },
      columnStyles: {
        0: { cellWidth: 116 },
        1: { cellWidth: 82 },
        2: { cellWidth: 45, halign: "right" },
        3: { cellWidth: 65 },
        4: { cellWidth: 80, halign: "right" },
        5: { cellWidth: 86, halign: "right" },
        6: { cellWidth: 73 },
      },
      margin: { left: PDF_MARGIN, right: PDF_MARGIN, bottom: 36 },
    });
    y = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30;
    y += 12;
    if (y > 766) {
      pdf.addPage();
      y = 44;
    }
  });

  footer(pdf);
  pdf.save(`grocery-khata-purchased-${monthKey}.pdf`);
}

export function exportExpensePdf(data: AppData, options: ExportOptions) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const monthExpenses = expensesForMonth(data.expenses, options.monthKey);
  const summary = monthlySummary(data, options.monthKey);
  const rows = budgetRows(data, options.monthKey);
  brandHeader(pdf, "Monthly Expense Report", `${monthLabel(options.monthKey)} | ${monthExpenses.length} entries`, options.includeBranding);

  const cards = [
    ["Budget", summary.budget, colors.forest],
    ["Spent", summary.spent, colors.coral],
    ["Remaining", summary.remaining, summary.remaining >= 0 ? colors.sage : colors.coral],
    ["Grocery", summary.grocerySpent, colors.gold],
  ] as const;

  cards.forEach(([label, value, color], index) => {
    const x = PDF_MARGIN + index * 138;
    setFill(pdf, color);
    pdf.roundedRect(x, 102, 130, 50, 10, 10, "F");
    setText(pdf, colors.ivory);
    pdf.setFont("helvetica", "bold");
    setPdfFontSize(pdf, 14);
    pdf.text(label, x + 10, 122);
    setPdfFontSize(pdf, 16);
    pdf.text(currencyPdf(value), x + 10, 144, { maxWidth: 112 });
  });

  let y = 182;
  pdf.setFont("helvetica", "bold");
  setText(pdf, colors.forest);
  setPdfFontSize(pdf, 14);
  pdf.text("Budget vs Actual", PDF_MARGIN, y);
  y += 16;
  rows.slice(0, 8).forEach((row) => {
    const percent = Math.min(1, row.planned > 0 ? row.actual / row.planned : 1);
    setText(pdf, colors.charcoal);
    setPdfFontSize(pdf, 14);
    pdf.text(row.category.name, PDF_MARGIN, y + 10, { maxWidth: 126 });
    setFill(pdf, [232, 226, 213]);
    pdf.roundedRect(154, y, 238, 10, 5, 5, "F");
    setFill(pdf, row.actual > row.planned && row.planned > 0 ? colors.coral : colors.sage);
    pdf.roundedRect(154, y, 238 * percent, 10, 5, 5, "F");
    setText(pdf, colors.slate);
    pdf.text(`${currencyPdf(row.actual)} / ${currencyPdf(row.planned)}`, 404, y + 10, { maxWidth: 166 });
    y += 22;
  });

  autoTable(pdf, {
    startY: y + 8,
    head: [["Date", "Title", "Category", "Method", "State", "Amount"]],
    body: monthExpenses.map((expense) => [
      formatDate(expense.date),
      expense.title,
      categoryById(data.categories, expense.categoryId)?.name ?? "Other",
      data.paymentMethods.find((method) => method.id === expense.paymentMethodId)?.name ?? "Custom",
      expense.paid ? "Paid" : "Unpaid",
      currencyPdf(expense.amount),
    ]),
    theme: "grid",
    styles: {
      fontSize: PDF_FONT_SIZE,
      cellPadding: { top: 2, right: 3, bottom: 2, left: 3 },
      lineColor: [224, 217, 202],
      lineWidth: 0.4,
      textColor: colors.charcoal,
      overflow: "ellipsize",
    },
    headStyles: { fillColor: colors.forest, textColor: colors.ivory, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [252, 249, 242] },
    columnStyles: {
      0: { cellWidth: 76 },
      1: { cellWidth: 144 },
      2: { cellWidth: 92 },
      3: { cellWidth: 82 },
      4: { cellWidth: 62 },
      5: { cellWidth: 91, halign: "right" },
    },
    margin: { left: PDF_MARGIN, right: PDF_MARGIN, bottom: 36 },
  });

  footer(pdf);
  pdf.save(`grocery-khata-expense-${options.monthKey}.pdf`);
}

type SheetRow = Array<string | number | boolean | null>;
interface WorkbookSheet {
  name: string;
  rows: SheetRow[];
  widths: number[];
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function xmlEscape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function columnName(index: number) {
  let value = index;
  let name = "";
  while (value > 0) {
    const mod = (value - 1) % 26;
    name = String.fromCharCode(65 + mod) + name;
    value = Math.floor((value - mod) / 26);
  }
  return name;
}

function safeSheetName(name: string) {
  return name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31);
}

function styleIndex(rows: SheetRow[], rowIndex: number, columnIndex: number, value: SheetRow[number]) {
  if (rowIndex === 1) return 1;
  if (typeof value !== "number") return 0;
  const header = String(rows[0]?.[columnIndex - 1] ?? "");
  if (/percent/i.test(header)) return 3;
  if (/amount|budget|actual|remaining|total|price|spent|grocery spending/i.test(header)) return 2;
  return 0;
}

function cellXml(rows: SheetRow[], value: SheetRow[number], rowIndex: number, columnIndex: number) {
  if (value === null || value === undefined || value === "") return "";
  const ref = `${columnName(columnIndex)}${rowIndex}`;
  const style = styleIndex(rows, rowIndex, columnIndex, value);
  const styleAttr = style ? ` s="${style}"` : "";
  if (typeof value === "number") {
    return `<c r="${ref}"${styleAttr}><v>${Number.isFinite(value) ? value : 0}</v></c>`;
  }
  if (typeof value === "boolean") {
    return `<c r="${ref}" t="b"${styleAttr}><v>${value ? 1 : 0}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${xmlEscape(value)}</t></is></c>`;
}

function worksheetXml(sheet: WorkbookSheet) {
  const maxColumns = Math.max(...sheet.rows.map((row) => row.length), 1);
  const columns = sheet.widths
    .slice(0, maxColumns)
    .map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`)
    .join("");
  const rows = sheet.rows
    .map((row, rowIndex) => {
      const rowNumber = rowIndex + 1;
      const cells = row.map((cell, columnIndex) => cellXml(sheet.rows, cell, rowNumber, columnIndex + 1)).join("");
      return `<row r="${rowNumber}">${cells}</row>`;
    })
    .join("");
  const lastRef = `${columnName(maxColumns)}${Math.max(sheet.rows.length, 1)}`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <dimension ref="A1:${lastRef}"/>
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <cols>${columns}</cols>
  <sheetData>${rows}</sheetData>
</worksheet>`;
}

function stylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="&quot;INR&quot; #,##0.00"/>
    <numFmt numFmtId="165" formatCode="0%"/>
  </numFmts>
  <fonts count="2">
    <font><sz val="11"/><color rgb="FF222824"/><name val="Manrope"/></font>
    <font><b/><sz val="11"/><color rgb="FFF8F1DF"/><name val="Manrope"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF123C2F"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"><color rgb="FFE1D8C5"/></left><right style="thin"><color rgb="FFE1D8C5"/></right><top style="thin"><color rgb="FFE1D8C5"/></top><bottom style="thin"><color rgb="FFE1D8C5"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFill="1" applyFont="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function workbookXml(sheets: WorkbookSheet[]) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheets.map((sheet, index) => `<sheet name="${xmlEscape(safeSheetName(sheet.name))}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join("")}</sheets>
</workbook>`;
}

function workbookRelsXml(sheets: WorkbookSheet[]) {
  const sheetRels = sheets
    .map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheetRels}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;
}

function contentTypesXml(sheets: WorkbookSheet[]) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;
}

function rootRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;
}

function corePropsXml() {
  const created = new Date().toISOString();
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:creator>Grocery Khata</dc:creator>
  <cp:lastModifiedBy>Grocery Khata</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${created}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${created}</dcterms:modified>
</cp:coreProperties>`;
}

function appPropsXml(sheetCount: number) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>Grocery Khata</Application>
  <DocSecurity>0</DocSecurity>
  <ScaleCrop>false</ScaleCrop>
  <Worksheets>${sheetCount}</Worksheets>
</Properties>`;
}

function createXlsx(sheets: WorkbookSheet[]) {
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(contentTypesXml(sheets)),
    "_rels/.rels": strToU8(rootRelsXml()),
    "docProps/core.xml": strToU8(corePropsXml()),
    "docProps/app.xml": strToU8(appPropsXml(sheets.length)),
    "xl/workbook.xml": strToU8(workbookXml(sheets)),
    "xl/_rels/workbook.xml.rels": strToU8(workbookRelsXml(sheets)),
    "xl/styles.xml": strToU8(stylesXml()),
  };
  sheets.forEach((sheet, index) => {
    files[`xl/worksheets/sheet${index + 1}.xml`] = strToU8(worksheetXml(sheet));
  });
  return zipSync(files, { level: 6 });
}

export async function exportPurchasedGroceryMonthExcel(data: AppData, monthKey = getMonthKey()) {
  const items = purchasedMonthGroceryItems(data, monthKey);
  const sheet: WorkbookSheet = {
    name: "Purchased Grocery",
    widths: [30, 20, 10, 16, 16, 16, 34],
    rows: [
      ["Item", "Category", "Qty", "Unit", "Actual Price", "Actual Total", "Notes"],
      ...items.map((item) => [
        item.name,
        categoryById(data.categories, item.categoryId)?.name ?? "Other",
        item.quantity,
        item.unit,
        item.actualPricePerUnit,
        itemActualTotal(item),
        item.notes || "-",
      ]),
    ],
  };
  const buffer = createXlsx([sheet]);
  downloadBlob(
    new Blob([buffer as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `grocery-khata-purchased-${monthKey}.xlsx`,
  );
}

export async function exportWorkbook(data: AppData, monthKey = getMonthKey()) {
  const activeList = data.groceryLists.find((list) => !list.archived && list.monthKey === monthKey) ?? data.groceryLists[0];
  const items = activeList ? listItems(data, activeList.id) : [];
  const expenses = expensesForMonth(data.expenses, monthKey);
  const categories = categoryTotals(expenses, data.categories);
  const methods = paymentTotals(data, expenses);
  const rows = budgetRows(data, monthKey);
  const summary = monthlySummary(data, monthKey);
  const monthlyGroceryRecords = Array.from(
    data.groceryLists
      .filter((list) => !list.archived)
      .reduce((records, list) => {
        const listSummary = groceryListSummary(listItems(data, list.id));
        const record = records.get(list.monthKey) ?? {
          monthKey: list.monthKey,
          lists: 0,
          totalItems: 0,
          purchasedItems: 0,
          pendingItems: 0,
          estimatedTotal: 0,
          purchasedAmount: 0,
        };
        record.lists += 1;
        record.totalItems += listSummary.totalItems;
        record.purchasedItems += listSummary.purchasedItems;
        record.pendingItems += listSummary.pendingItems;
        record.estimatedTotal += listSummary.estimatedTotal;
        record.purchasedAmount += listSummary.actualPurchasedAmount;
        records.set(list.monthKey, record);
        return records;
      }, new Map<string, { monthKey: string; lists: number; totalItems: number; purchasedItems: number; pendingItems: number; estimatedTotal: number; purchasedAmount: number }>()),
  ).map(([, record]) => record).sort((a, b) => b.monthKey.localeCompare(a.monthKey));

  const sheets: WorkbookSheet[] = [
    {
      name: "Summary",
      widths: [28, 18],
      rows: [
        ["Grocery Khata Summary", monthLabel(monthKey)],
        ["Total Budget", summary.budget],
        ["Total Spent", summary.spent],
        ["Remaining", summary.remaining],
        ["Grocery Spending", summary.grocerySpent],
        ["Pending Grocery Items", summary.pendingGroceryItems],
        ["Unpaid Bills", summary.unpaidBills],
      ],
    },
    {
      name: "All Items",
      widths: [24, 18, 10, 14, 16, 16, 14, 14, 12, 12, 24],
      rows: [
        ["Item", "Category", "Quantity", "Unit", "Estimate Price", "Actual Price", "Estimate Total", "Actual Total", "Status", "Priority", "Notes"],
        ...items.map((item) => [
          item.name,
          categoryById(data.categories, item.categoryId)?.name ?? "Other",
          item.quantity,
          item.unit,
          item.pricePerUnit,
          item.actualPricePerUnit,
          itemTotal(item),
          itemActualTotal(item),
          item.purchased ? "Purchased" : "Pending",
          item.priority,
          item.notes,
        ]),
      ],
    },
    {
      name: "Purchased Items",
      widths: [26, 14, 14],
      rows: [["Item", "Estimate Total", "Actual Total"], ...items.filter((item) => item.purchased).map((item) => [item.name, itemTotal(item), itemActualTotal(item)])],
    },
    {
      name: "Pending Items",
      widths: [26, 14, 14],
      rows: [["Item", "Estimate Total", "Actual Total"], ...items.filter((item) => !item.purchased).map((item) => [item.name, itemTotal(item), itemActualTotal(item)])],
    },
    {
      name: "Master Grocery",
      widths: [26, 18, 12, 14, 16, 16, 14, 14, 12, 12, 22],
      rows: [
        ["Item", "Category", "Quantity", "Unit", "Estimate Price", "Actual Price", "Estimate Total", "Actual Total", "Priority", "Favorite", "Notes"],
        ...data.masterGroceryItems
          .filter((item) => item.active)
          .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
          .map((item) => [
            item.name,
            categoryById(data.categories, item.categoryId)?.name ?? "Other",
            item.defaultQuantity,
            item.defaultUnit,
            item.defaultPricePerUnit,
            item.defaultActualPricePerUnit,
            item.defaultQuantity * item.defaultPricePerUnit,
            item.defaultQuantity * item.defaultActualPricePerUnit,
            item.priority,
            item.favorite ? "Yes" : "No",
            item.notes,
          ]),
      ],
    },
    {
      name: "Monthwise Grocery",
      widths: [18, 12, 14, 16, 14, 16, 16],
      rows: [
        ["Month", "Lists", "Total Items", "Purchased Items", "Pending Items", "Estimated Total", "Purchased Amount"],
        ...monthlyGroceryRecords.map((record) => [
          record.monthKey,
          record.lists,
          record.totalItems,
          record.purchasedItems,
          record.pendingItems,
          record.estimatedTotal,
          record.purchasedAmount,
        ]),
      ],
    },
    {
      name: "Master Lists",
      widths: [26, 12, 16, 18, 80],
      rows: [
        ["Master List", "Items", "Usage Count", "Last Used Month", "Item Names"],
        ...data.masterGroceryLists
          .filter((list) => list.active)
          .sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title))
          .map((list) => {
            const names = list.itemIds
              .map((id) => data.masterGroceryItems.find((item) => item.id === id)?.name)
              .filter(Boolean)
              .join(", ");
            return [list.title, list.itemIds.length, list.usageCount, list.lastUsedMonthKey ?? "", names];
          }),
      ],
    },
    {
      name: "All Expenses",
      widths: [14, 26, 18, 16, 14, 12, 12, 12, 26],
      rows: [
        ["Date", "Title", "Category", "Method", "Amount", "Paid", "Recurring", "Planned", "Notes"],
        ...expenses.map((expense) => [
          expense.date,
          expense.title,
          categoryById(data.categories, expense.categoryId)?.name ?? "Other",
          data.paymentMethods.find((method) => method.id === expense.paymentMethodId)?.name ?? "Custom",
          expense.amount,
          expense.paid ? "Paid" : "Unpaid",
          expense.recurring ? "Yes" : "No",
          expense.plannedState,
          expense.notes,
        ]),
      ],
    },
    {
      name: "Category Breakdown",
      widths: [22, 14],
      rows: [["Category", "Amount"], ...categories.map((entry) => [entry.category.name, entry.amount])],
    },
    {
      name: "Budget vs Actual",
      widths: [22, 14, 14, 14, 14],
      rows: [["Category", "Budget", "Actual", "Remaining", "Used Percent"], ...rows.map((row) => [row.category.name, row.planned, row.actual, row.remaining, row.percent])],
    },
    {
      name: "Payment Methods",
      widths: [22, 14],
      rows: [["Method", "Amount"], ...methods.map((entry) => [entry.method.name, entry.amount])],
    },
    {
      name: "Recurring Bills",
      widths: [24, 14, 18, 14, 12, 12, 12],
      rows: [
        ["Title", "Amount", "Category", "Frequency", "Due Day", "Status", "Active"],
        ...data.recurringBills.map((bill) => [
          bill.title,
          bill.amount,
          categoryById(data.categories, bill.categoryId)?.name ?? "Other",
          bill.frequency,
          bill.dueDay,
          bill.paid ? "Paid" : "Unpaid",
          bill.active ? "Yes" : "No",
        ]),
      ],
    },
  ];

  const buffer = createXlsx(sheets);
  downloadBlob(
    new Blob([buffer as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `grocery-khata-${monthKey}.xlsx`,
  );
}
