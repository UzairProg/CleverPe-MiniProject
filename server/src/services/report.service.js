import PDFDocument from 'pdfkit';
import { Order } from '../models/Order.model.js';
import { formatINR, paiseToINR } from '../utils/currency.js';
import { formatIST, getISTDateRange } from '../utils/dateRange.js';
import { buildSettlementWorkbook, calculateMerchantSettlement } from './settlement.service.js';

async function fetchSettlementDataset({ range = 'month', from, to } = {}) {
  const { range: resolvedRange, start, end, startIST, endIST } = getISTDateRange(range, from, to);

  const [merchantAgg, orders] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          status: { $in: ['Delivered', 'Refunded'] },
        },
      },
      {
        $group: {
          _id: '$merchant',
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, 1, 0] },
          },
          unsettledDeliveredCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', 'Delivered'] },
                    { $eq: ['$settlementStatus', 'unsettled'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          grossPaise: {
            $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, '$amountPaise', 0] },
          },
          refundsPaise: {
            $sum: { $cond: [{ $eq: ['$status', 'Refunded'] }, '$amountPaise', 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'merchants',
          localField: '_id',
          foreignField: '_id',
          as: 'merchantDoc',
        },
      },
      { $unwind: '$merchantDoc' },
      { $sort: { grossPaise: -1 } },
    ]),
    Order.find({ createdAt: { $gte: start, $lte: end } })
      .sort({ createdAt: -1 })
      .populate('merchant', 'businessName name')
      .populate('customer', 'name city')
      .lean(),
  ]);

  const merchantRows = merchantAgg.map((entry) => ({
    merchantId: String(entry._id),
    merchantName: entry.merchantDoc.name,
    businessName: entry.merchantDoc.businessName,
    city: entry.merchantDoc.city,
    commissionRate: entry.merchantDoc.commissionRate,
    completedOrders: entry.completedOrders,
    unsettledDeliveredCount: entry.unsettledDeliveredCount,
    grossPaise: entry.grossPaise,
    refundsPaise: entry.refundsPaise,
  }));

  const orderRows = orders.map((o) => ({
    orderId: o.orderId,
    createdAtIST: formatIST(o.createdAt, 'YYYY-MM-DD HH:mm:ss'),
    merchantName: o.merchant?.businessName || o.merchant?.name || '',
    customerName: o.customer?.name || '',
    city: o.customer?.city || '',
    paymentMethod: o.paymentMethod,
    status: o.status,
    settlementStatus: o.settlementStatus,
    amountPaise: o.amountPaise,
  }));

  const dateStamp = endIST.format('YYYY-MM-DD');

  return {
    resolvedRange,
    dateStamp,
    periodStartIST: startIST.format('YYYY-MM-DD HH:mm'),
    periodEndIST: endIST.format('YYYY-MM-DD HH:mm'),
    generatedAtIST: formatIST(new Date()),
    merchantRows,
    orderRows,
  };
}

export async function getSettlementsReport(query = {}) {
  const dataset = await fetchSettlementDataset(query);
  const search = String(query.q || '')
    .trim()
    .toLowerCase();

  let settlements = dataset.merchantRows.map((m) => {
    const calc = calculateMerchantSettlement({
      grossPaise: m.grossPaise,
      commissionRate: m.commissionRate,
      refundsPaise: m.refundsPaise,
    });

    return {
      merchantId: m.merchantId,
      merchantName: m.businessName,
      ownerName: m.merchantName,
      city: m.city,
      commissionRate: m.commissionRate,
      completedOrders: m.completedOrders,
      gross: calc.gross,
      refunds: calc.refunds,
      netSales: paiseToINR(calc.grossPaise - calc.refundsPaise),
      commission: calc.commission,
      gst: calc.gst,
      gatewayFee: calc.gatewayFee,
      netPayable: calc.netPayable,
      status: m.unsettledDeliveredCount === 0 ? 'Completed' : 'Pending',
    };
  });

  if (search) {
    settlements = settlements.filter(
      (row) =>
        row.merchantName.toLowerCase().includes(search) ||
        row.ownerName.toLowerCase().includes(search)
    );
  }

  const summary = settlements.reduce(
    (acc, row) => ({
      merchantCount: acc.merchantCount + 1,
      completedOrders: acc.completedOrders + row.completedOrders,
      gross: Number((acc.gross + row.gross).toFixed(2)),
      refunds: Number((acc.refunds + row.refunds).toFixed(2)),
      netSales: Number((acc.netSales + row.netSales).toFixed(2)),
      commission: Number((acc.commission + row.commission).toFixed(2)),
      gst: Number((acc.gst + row.gst).toFixed(2)),
      gatewayFee: Number((acc.gatewayFee + row.gatewayFee).toFixed(2)),
      netPayable: Number((acc.netPayable + row.netPayable).toFixed(2)),
    }),
    {
      merchantCount: 0,
      completedOrders: 0,
      gross: 0,
      refunds: 0,
      netSales: 0,
      commission: 0,
      gst: 0,
      gatewayFee: 0,
      netPayable: 0,
    }
  );

  return {
    range: dataset.resolvedRange,
    periodStartIST: dataset.periodStartIST,
    periodEndIST: dataset.periodEndIST,
    generatedAtIST: dataset.generatedAtIST,
    settlements,
    summary,
  };
}

export async function generateSettlementExcel(query = {}) {
  const dataset = await fetchSettlementDataset(query);
  const workbook = buildSettlementWorkbook({
    rangeLabel: dataset.resolvedRange,
    periodStartIST: dataset.periodStartIST,
    periodEndIST: dataset.periodEndIST,
    generatedAtIST: dataset.generatedAtIST,
    merchantRows: dataset.merchantRows,
    orderRows: dataset.orderRows,
  });

  const filename = `settlement-report-${dataset.resolvedRange}-${dataset.dateStamp}.xlsx`;
  return { workbook, filename };
}

export async function generateSettlementPdf(query = {}) {
  const dataset = await fetchSettlementDataset(query);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  const chunks = [];

  const pdfBufferPromise = new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  doc.fontSize(18).fillColor('#4A1FB0').text('CleverPe Settlement Report', { align: 'left' });
  doc.moveDown(0.3);
  doc
    .fontSize(10)
    .fillColor('#4B5563')
    .text(`Period (IST): ${dataset.periodStartIST} to ${dataset.periodEndIST}`)
    .text(`Range: ${dataset.resolvedRange}   |   Generated At (IST): ${dataset.generatedAtIST}`);

  doc.moveDown(1);

  let totalOrders = 0;
  let totalGrossPaise = 0;
  let totalCommissionPaise = 0;
  let totalGstPaise = 0;
  let totalGatewayPaise = 0;
  let totalRefundsPaise = 0;
  let totalNetPaise = 0;

  const calculatedRows = dataset.merchantRows.map((m) => {
    const calc = calculateMerchantSettlement(m);
    totalOrders += m.completedOrders;
    totalGrossPaise += calc.grossPaise;
    totalCommissionPaise += calc.commissionPaise;
    totalGstPaise += calc.gstPaise;
    totalGatewayPaise += calc.gatewayFeePaise;
    totalRefundsPaise += calc.refundsPaise;
    totalNetPaise += calc.netPayablePaise;
    return { ...m, ...calc };
  });

  doc.fontSize(12).fillColor('#111827').text('Executive Summary');
  doc.moveDown(0.4);
  doc
    .fontSize(10)
    .fillColor('#1F2937')
    .text(`Completed Orders: ${totalOrders.toLocaleString('en-IN')}`)
    .text(`Gross Value (GMV): ${formatINR(totalGrossPaise)}`)
    .text(`Total Commission: ${formatINR(totalCommissionPaise)}`)
    .text(`Total GST (18%): ${formatINR(totalGstPaise)}`)
    .text(`Total Gateway Fees (2%): ${formatINR(totalGatewayPaise)}`)
    .text(`Total Refunds: ${formatINR(totalRefundsPaise)}`)
    .text(`Net Payable: ${formatINR(totalNetPaise)}`);

  doc.moveDown(1);
  doc.fontSize(12).fillColor('#111827').text('Merchant Settlements (Top 25)');
  doc.moveDown(0.4);

  calculatedRows.slice(0, 25).forEach((row, index) => {
    const line = `${index + 1}. ${row.businessName} (${row.city}) — Orders: ${row.completedOrders}, Gross: Rs.${paiseToINR(row.grossPaise).toLocaleString('en-IN')}, Net: Rs.${paiseToINR(row.netPayablePaise).toLocaleString('en-IN')}`;
    doc.fontSize(9).fillColor('#374151').text(line);
  });

  doc.end();
  const buffer = await pdfBufferPromise;
  const filename = `settlement-report-${dataset.resolvedRange}-${dataset.dateStamp}.pdf`;
  return { buffer, filename };
}
