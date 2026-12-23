import ExcelJS from "exceljs";

export interface ExcelColumnDef {
  header: string;
  key: string;
  width?: number;
  format?: "date" | "datetime" | "currency" | "number" | "text";
}

export async function generateExcelReport(params: {
  title: string;
  subtitle?: string;
  columns: ExcelColumnDef[];
  data: Record<string, any>[];
  totalsRow?: Record<string, any>;
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Brand Store Visitor Management System";
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet(params.title.substring(0, 31));

  // Set page gridlines visible
  worksheet.views = [{ showGridLines: true }];

  // Title Row (Row 1)
  const titleRow = worksheet.addRow([params.title.toUpperCase()]);
  titleRow.height = 30;
  worksheet.mergeCells(1, 1, 1, params.columns.length);
  const titleCell = worksheet.getCell("A1");
  titleCell.font = { name: "Calibri", size: 16, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF00193B" }, // Brand Navy
  };
  titleCell.alignment = { vertical: "middle", horizontal: "center" };

  // Subtitle / Date Row (Row 2)
  const subtitleText = params.subtitle || `Generated on: ${new Date().toLocaleString("en-IN")}`;
  const subRow = worksheet.addRow([subtitleText]);
  subRow.height = 20;
  worksheet.mergeCells(2, 1, 2, params.columns.length);
  const subCell = worksheet.getCell("A2");
  subCell.font = { name: "Calibri", size: 11, italic: true, color: { argb: "FF475569" } };
  subCell.alignment = { vertical: "middle", horizontal: "center" };

  // Empty separator row
  worksheet.addRow([]);

  // Header Row (Row 4)
  const headerValues = params.columns.map((col) => col.header);
  const headerRow = worksheet.addRow(headerValues);
  headerRow.height = 25;

  headerRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F2E59" }, // Brand Slate Navy
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "medium", color: { argb: "FF00193B" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });

  // Data Rows
  params.data.forEach((item, index) => {
    const rowValues = params.columns.map((col) => {
      const val = item[col.key];
      return val !== undefined && val !== null ? val : "—";
    });

    const dataRow = worksheet.addRow(rowValues);
    dataRow.height = 22;

    const isEven = index % 2 === 0;

    dataRow.eachCell((cell, colNumber) => {
      const colDef = params.columns[colNumber - 1];

      cell.font = { name: "Calibri", size: 10, color: { argb: "FF0B1C30" } };
      cell.border = {
        top: { style: "hair", color: { argb: "FFE2E8F0" } },
        left: { style: "hair", color: { argb: "FFE2E8F0" } },
        bottom: { style: "hair", color: { argb: "FFE2E8F0" } },
        right: { style: "hair", color: { argb: "FFE2E8F0" } },
      };

      if (!isEven) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }

      // Alignment and Number Formats
      if (colDef?.format === "currency") {
        cell.numFmt = "₹#,##0";
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else if (colDef?.format === "number") {
        cell.numFmt = "#,##0";
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      }
    });
  });

  // Totals Row if provided
  if (params.totalsRow) {
    const totalsValues = params.columns.map((col) => {
      const val = params.totalsRow![col.key];
      return val !== undefined ? val : "";
    });

    const totalsRow = worksheet.addRow(totalsValues);
    totalsRow.height = 24;

    totalsRow.eachCell((cell, colNumber) => {
      const colDef = params.columns[colNumber - 1];
      cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF00193B" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE2E8F0" },
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FF00193B" } },
        bottom: { style: "double", color: { argb: "FF00193B" } },
      };

      if (colDef?.format === "currency") {
        cell.numFmt = "₹#,##0";
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else if (colDef?.format === "number") {
        cell.numFmt = "#,##0";
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      }
    });
  }

  // Adjust column widths
  params.columns.forEach((col, idx) => {
    const sheetCol = worksheet.getColumn(idx + 1);
    sheetCol.width = col.width || 18;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
