"use client";

const ZIP_SIGNATURES = {
  eocd: 0x06054b50,
  centralFileHeader: 0x02014b50,
  localFileHeader: 0x04034b50,
};

const textDecoder = new TextDecoder();

const readUint16 = (view, offset) => view.getUint16(offset, true);
const readUint32 = (view, offset) => view.getUint32(offset, true);

const inflateRaw = async (bytes) => {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
};

const unzipEntries = async (arrayBuffer) => {
  const view = new DataView(arrayBuffer);
  let eocdOffset = -1;

  for (let offset = view.byteLength - 22; offset >= 0; offset -= 1) {
    if (readUint32(view, offset) === ZIP_SIGNATURES.eocd) {
      eocdOffset = offset;
      break;
    }
  }

  if (eocdOffset < 0) {
    throw new Error("Invalid XLSX file");
  }

  const centralDirectorySize = readUint32(view, eocdOffset + 12);
  const centralDirectoryOffset = readUint32(view, eocdOffset + 16);
  const entries = new Map();
  let offset = centralDirectoryOffset;
  const centralDirectoryEnd = centralDirectoryOffset + centralDirectorySize;

  while (offset < centralDirectoryEnd) {
    if (readUint32(view, offset) !== ZIP_SIGNATURES.centralFileHeader) {
      throw new Error("Invalid XLSX central directory");
    }

    const compressionMethod = readUint16(view, offset + 10);
    const compressedSize = readUint32(view, offset + 20);
    const fileNameLength = readUint16(view, offset + 28);
    const extraFieldLength = readUint16(view, offset + 30);
    const fileCommentLength = readUint16(view, offset + 32);
    const localHeaderOffset = readUint32(view, offset + 42);
    const fileName = textDecoder.decode(
      new Uint8Array(arrayBuffer, offset + 46, fileNameLength)
    );

    const localFileNameLength = readUint16(view, localHeaderOffset + 26);
    const localExtraFieldLength = readUint16(view, localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localFileNameLength + localExtraFieldLength;
    const compressedBytes = new Uint8Array(arrayBuffer, dataStart, compressedSize);

    let fileBytes;

    if (compressionMethod === 0) {
      fileBytes = compressedBytes;
    } else if (compressionMethod === 8) {
      fileBytes = await inflateRaw(compressedBytes);
    } else {
      throw new Error("Unsupported XLSX compression method");
    }

    entries.set(fileName, textDecoder.decode(fileBytes));
    offset += 46 + fileNameLength + extraFieldLength + fileCommentLength;
  }

  return entries;
};

const getCellText = (cell, sharedStrings) => {
  const type = cell.getAttribute("t");

  if (type === "inlineStr") {
    return Array.from(cell.getElementsByTagName("t"))
      .map((node) => node.textContent ?? "")
      .join("");
  }

  const valueNode = cell.getElementsByTagName("v")[0];
  const value = valueNode?.textContent ?? "";

  if (type === "s") {
    return sharedStrings[Number(value)] ?? "";
  }

  return value;
};

const getColumnIndex = (cellReference) => {
  const columnLetters = (cellReference.match(/[A-Z]+/i)?.[0] ?? "").toUpperCase();
  let columnIndex = 0;

  for (const letter of columnLetters) {
    columnIndex = columnIndex * 26 + (letter.charCodeAt(0) - 64);
  }

  return Math.max(columnIndex - 1, 0);
};

const parseSheetRows = (sheetXmlText, sharedStrings) => {
  const xml = new DOMParser().parseFromString(sheetXmlText, "application/xml");
  const rows = Array.from(xml.getElementsByTagName("row"));

  return rows.map((row) => {
    const cells = Array.from(row.getElementsByTagName("c"));
    const values = [];

    cells.forEach((cell) => {
      values[getColumnIndex(cell.getAttribute("r") ?? "")] = getCellText(cell, sharedStrings);
    });

    return values.map((value) => value ?? "");
  });
};

const parseWorkbookSheets = (workbookXmlText, workbookRelsXmlText) => {
  const workbookXml = new DOMParser().parseFromString(workbookXmlText, "application/xml");
  const workbookRelsXml = new DOMParser().parseFromString(workbookRelsXmlText, "application/xml");
  const relationshipMap = new Map(
    Array.from(workbookRelsXml.getElementsByTagName("Relationship")).map((relationship) => [
      relationship.getAttribute("Id"),
      relationship.getAttribute("Target"),
    ])
  );

  return Array.from(workbookXml.getElementsByTagName("sheet")).map((sheet) => ({
    name: sheet.getAttribute("name") ?? "",
    target: relationshipMap.get(
      sheet.getAttributeNS(
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
        "id"
      )
    ),
  }));
};

const normalizeHeader = (header) =>
  `${header ?? ""}`
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

const rowsToObjects = (rows) => {
  const [headers = [], ...dataRows] = rows;
  const normalizedHeaders = headers.map(normalizeHeader);

  return dataRows
    .filter((row) => row.some((value) => `${value ?? ""}`.trim() !== ""))
    .map((row) =>
      normalizedHeaders.reduce((accumulator, header, index) => {
        if (header) {
          accumulator[header] = row[index] ?? "";
        }

        return accumulator;
      }, {})
    );
};

export const parseOrderImportFile = async (file) => {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension === "csv") {
    const text = await file.text();
    return { type: "csv", text };
  }

  if (extension !== "xlsx") {
    throw new Error("Please upload a CSV or XLSX orders file");
  }

  const entries = await unzipEntries(await file.arrayBuffer());
  const workbookXmlText = entries.get("xl/workbook.xml");
  const workbookRelsXmlText = entries.get("xl/_rels/workbook.xml.rels");

  if (!workbookXmlText || !workbookRelsXmlText) {
    throw new Error("Invalid XLSX workbook structure");
  }

  const sheets = parseWorkbookSheets(workbookXmlText, workbookRelsXmlText);
  const ordersSheet =
    sheets.find((sheet) => sheet.name.toLowerCase() === "orders") ??
    sheets.find((sheet) => sheet.name.toLowerCase() !== "help") ??
    sheets[0];

  if (!ordersSheet?.target) {
    throw new Error("Could not find an orders sheet in the workbook");
  }

  const sharedStringsXmlText = entries.get("xl/sharedStrings.xml");
  const sharedStrings = sharedStringsXmlText
    ? Array.from(
        new DOMParser()
          .parseFromString(sharedStringsXmlText, "application/xml")
          .getElementsByTagName("si")
      ).map((item) =>
        Array.from(item.getElementsByTagName("t"))
          .map((node) => node.textContent ?? "")
          .join("")
      )
    : [];

  const normalizedTarget = ordersSheet.target.replace(/^\/+/, "");
  const sheetXmlText =
    entries.get(`xl/${normalizedTarget}`) ??
    entries.get(normalizedTarget);

  if (!sheetXmlText) {
    throw new Error("Could not read the orders worksheet");
  }

  const rows = parseSheetRows(sheetXmlText, sharedStrings);
  return {
    type: "xlsx",
    rows: rowsToObjects(rows),
    sheetName: ordersSheet.name,
  };
};
