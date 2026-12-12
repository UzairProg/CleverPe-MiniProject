import ExcelJS from 'exceljs';
import { paiseToINR } from '../utils/currency.js';

export const GST_RATE = 0.18;
export const GATEWAY_FEE_RATE = 0.02;
export const INR_NUMBER_FORMAT = '₹#,##0.00';

/**
 * Pure settlement calculation in integer paise (plus INR values at the edge).
 * - Commission = gross * (commissionRate / 100)
 * - GST = 18% of commission
 * - Gateway Fee = 2% of gross
 * - Net Payable = gross - commission - gst - gatewayFee - refunds
 */
export function calculateMerchantSettlement({
  grossPaise = 0,
  commissionRate = 0,
  refundsPaise = 0,
}) {
  const safeGross = Math.max(0, Math.round(Number(grossPaise) || 0));
  const safeRate = Math.max(0, Number(commissionRate) || 0);
  const safeRefunds = Math.max(0, Math.round(Number(refundsPaise) || 0));

  const commissionPaise = Math.round(safeGross * (safeRate / 100));
  const gstPaise = Math.round(commissionPaise * GST_RATE);
  const gatewayFeePaise = Math.round(safeGross * GATEWAY_FEE_RATE);
  const netPayablePaise = safeGross - commissionPaise - gstPaise - gatewayFeePaise - safeRefunds;

  return {
    grossPaise: safeGross,
    commissionRate: safeRate,
    commissionPaise,
    gstPaise,
    gatewayFeePaise,
    refundsPaise: safeRefunds,
    netPayablePaise,
    gross: paiseToINR(safeGross),
    commission: paiseToINR(commissionPaise),
    gst: paiseToINR(gstPaise),
    gatewayFee: paiseToINR(gatewayFeePaise),
    refunds: paiseToINR(safeRefunds),
    netPayable: paiseToINR(netPayablePaise),
  };
}

function styleHeaderRow(row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4A1FB0' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FF3B1A8C' } },
    };
  });
}

function applyBandedRowStyle(row, isEven) {
  if (!isEven) return;
  row.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF8F7FC' },
    };
  });
}

/**
 * Build a styled 3-sheet ExcelJS workbook with live Excel formulas.
 */
export function buildSettlementWorkbook({
  rangeLabel,
  periodStartIST,
  periodEndIST,
  generatedAtIST,
  merchantRows = [],
  orderRows = [],
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CleverPe Admin Dashboard';
  workbook.created = new Date();
  workbook.calcProperties.fullCalcOnLoad = true;

  const summarySheet = workbook.addWorksheet('Summary', {
    views: [{ showGridLines: true }],
  });
  const merchantsSheet = workbook.addWorksheet('Merchant Settlements', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const ordersSheet = workbook.addWorksheet('Order Details', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const hasMerchants = merchantRows.length > 0;
  const firstDataRow = 2;
  const lastDataRow = hasMerchants ? firstDataRow + merchantRows.length - 1 : 2;
  const totalsRowIndex = hasMerchants ? lastDataRow + 1 : 2;

  // --- Sheet 1: Summary ---
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Value', key: 'value', width: 34 },
  ];
  styleHeaderRow(summarySheet.getRow(1));

  const summaryMetaRows = [
    ['Report Period', `${periodStartIST} to ${periodEndIST} (IST)`],
    ['Range Filter', rangeLabel],
    ['Generated At (IST)', generatedAtIST],
    ['Active Merchants in Report', merchantRows.length],
  ];
  for (const [metric, value] of summaryMetaRows) {
    const r = summarySheet.addRow({ metric, value });
    r.getCell(1).font = { bold: true };
  }

  summarySheet.addRow({});

  const refSheet = "'Merchant Settlements'";
  const formulaMetrics = [
    {
      metric: 'Total Completed Orders',
      formula: `${refSheet}!D${totalsRowIndex}`,
      numFmt: '#,##0',
    },
    {
      metric: 'Gross Value (GMV)',
      formula: `${refSheet}!E${totalsRowIndex}`,
      numFmt: INR_NUMBER_FORMAT,
    },
    {
      metric: 'Total Commission',
      formula: `${refSheet}!G${totalsRowIndex}`,
      numFmt: INR_NUMBER_FORMAT,
    },
    {
      metric: 'Total GST (18% on Commission)',
      formula: `${refSheet}!H${totalsRowIndex}`,
      numFmt: INR_NUMBER_FORMAT,
    },
    {
      metric: 'Total Gateway Fees (2%)',
      formula: `${refSheet}!I${totalsRowIndex}`,
      numFmt: INR_NUMBER_FORMAT,
    },
    {
      metric: 'Total Refunds',
      formula: `${refSheet}!J${totalsRowIndex}`,
      numFmt: INR_NUMBER_FORMAT,
    },
    {
      metric: 'Net Payable',
      formula: `${refSheet}!K${totalsRowIndex}`,
      numFmt: INR_NUMBER_FORMAT,
      isNetPayable: true,
    },
  ];

  formulaMetrics.forEach((item, index) => {
    const row = summarySheet.addRow({
      metric: item.metric,
      value: { formula: item.formula },
    });
    row.getCell(1).font = { bold: true };
    const valCell = row.getCell(2);
    valCell.numFmt = item.numFmt;
    if (item.isNetPayable) {
      valCell.font = { bold: true, size: 12 };
      row.eachCell((c) => {
        c.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFEDE9FE' },
        };
      });
      summarySheet.addConditionalFormatting({
        ref: valCell.address,
        rules: [
          {
            type: 'cellIs',
            operator: 'lessThan',
            formulae: ['0'],
            style: {
              fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFEE2E2' } },
              font: { bold: true, color: { argb: 'FFB91C1C' } },
            },
          },
        ],
      });
    } else if (index % 2 === 1) {
      applyBandedRowStyle(row, true);
    }
  });

  // --- Sheet 2: Merchant Settlements ---
  merchantsSheet.columns = [
    { header: 'Merchant', key: 'merchantName', width: 22 },
    { header: 'Business Name', key: 'businessName', width: 26 },
    { header: 'City', key: 'city', width: 16 },
    { header: 'Orders', key: 'orders', width: 12 },
    { header: 'Gross (INR)', key: 'gross', width: 18 },
    { header: 'Commission %', key: 'commissionPct', width: 15 },
    { header: 'Commission (INR)', key: 'commission', width: 18 },
    { header: 'GST 18% (INR)', key: 'gst', width: 16 },
    { header: 'Gateway Fee 2% (INR)', key: 'gatewayFee', width: 20 },
    { header: 'Refunds (INR)', key: 'refunds', width: 16 },
    { header: 'Net Payable (INR)', key: 'netPayable', width: 20 },
  ];
  styleHeaderRow(merchantsSheet.getRow(1));

  merchantRows.forEach((m, index) => {
    const rowIdx = firstDataRow + index;
    const calc = calculateMerchantSettlement({
      grossPaise: m.grossPaise,
      commissionRate: m.commissionRate,
      refundsPaise: m.refundsPaise,
    });

    const row = merchantsSheet.addRow({
      merchantName: m.merchantName,
      businessName: m.businessName,
      city: m.city,
      orders: m.completedOrders,
      gross: calc.gross,
      commissionPct: m.commissionRate / 100,
      commission: { formula: `E${rowIdx}*F${rowIdx}`, result: calc.commission },
      gst: { formula: `G${rowIdx}*${GST_RATE}`, result: calc.gst },
      gatewayFee: { formula: `E${rowIdx}*${GATEWAY_FEE_RATE}`, result: calc.gatewayFee },
      refunds: calc.refunds,
      netPayable: {
        formula: `E${rowIdx}-G${rowIdx}-H${rowIdx}-I${rowIdx}-J${rowIdx}`,
        result: calc.netPayable,
      },
    });

    row.getCell(4).numFmt = '#,##0';
    row.getCell(5).numFmt = INR_NUMBER_FORMAT;
    row.getCell(6).numFmt = '0.00%';
    row.getCell(7).numFmt = INR_NUMBER_FORMAT;
    row.getCell(8).numFmt = INR_NUMBER_FORMAT;
    row.getCell(9).numFmt = INR_NUMBER_FORMAT;
    row.getCell(10).numFmt = INR_NUMBER_FORMAT;
    row.getCell(11).numFmt = INR_NUMBER_FORMAT;

    applyBandedRowStyle(row, index % 2 === 1);
  });

  const totalsRow = merchantsSheet.addRow({
    merchantName: 'Total',
    businessName: '',
    city: '',
    orders: hasMerchants ? { formula: `SUM(D${firstDataRow}:D${lastDataRow})` } : 0,
    gross: hasMerchants ? { formula: `SUM(E${firstDataRow}:E${lastDataRow})` } : 0,
    commissionPct: '',
    commission: hasMerchants ? { formula: `SUM(G${firstDataRow}:G${lastDataRow})` } : 0,
    gst: hasMerchants ? { formula: `SUM(H${firstDataRow}:H${lastDataRow})` } : 0,
    gatewayFee: hasMerchants ? { formula: `SUM(I${firstDataRow}:I${lastDataRow})` } : 0,
    refunds: hasMerchants ? { formula: `SUM(J${firstDataRow}:J${lastDataRow})` } : 0,
    netPayable: hasMerchants ? { formula: `SUM(K${firstDataRow}:K${lastDataRow})` } : 0,
  });

  totalsRow.height = 22;
  totalsRow.eachCell((cell, colNumber) => {
    cell.font = { bold: true };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFEDE9FE' },
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF4A1FB0' } },
      bottom: { style: 'double', color: { argb: 'FF4A1FB0' } },
    };
    if (colNumber === 4) cell.numFmt = '#,##0';
    if ([5, 7, 8, 9, 10, 11].includes(colNumber)) cell.numFmt = INR_NUMBER_FORMAT;
  });

  merchantsSheet.autoFilter = `A1:K${hasMerchants ? lastDataRow : 1}`;

  merchantsSheet.addConditionalFormatting({
    ref: `K2:K${totalsRowIndex}`,
    rules: [
      {
        type: 'cellIs',
        operator: 'lessThan',
        formulae: ['0'],
        style: {
          fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFEE2E2' } },
          font: { bold: true, color: { argb: 'FFB91C1C' } },
        },
      },
    ],
  });

  // --- Sheet 3: Order Details ---
  ordersSheet.columns = [
    { header: 'Order ID', key: 'orderId', width: 20 },
    { header: 'Order Date (IST)', key: 'createdAtIST', width: 22 },
    { header: 'Merchant', key: 'merchantName', width: 26 },
    { header: 'Customer', key: 'customerName', width: 24 },
    { header: 'City', key: 'city', width: 16 },
    { header: 'Payment Method', key: 'paymentMethod', width: 16 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Settlement Status', key: 'settlementStatus', width: 18 },
    { header: 'Amount (INR)', key: 'amount', width: 18 },
  ];
  styleHeaderRow(ordersSheet.getRow(1));

  orderRows.forEach((order, index) => {
    const row = ordersSheet.addRow({
      orderId: order.orderId,
      createdAtIST: order.createdAtIST,
      merchantName: order.merchantName,
      customerName: order.customerName,
      city: order.city,
      paymentMethod: order.paymentMethod,
      status: order.status,
      settlementStatus: order.settlementStatus,
      amount: paiseToINR(order.amountPaise),
    });
    row.getCell(9).numFmt = INR_NUMBER_FORMAT;
    applyBandedRowStyle(row, index % 2 === 1);
  });

  ordersSheet.autoFilter = `A1:I${Math.max(1, orderRows.length + 1)}`;

  return workbook;
}
