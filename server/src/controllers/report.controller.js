import { asyncHandler } from '../middlewares/asyncHandler.js';
import * as reportService from '../services/report.service.js';
export const downloadSettlementExcel = asyncHandler(async (req, res) => {
  const { workbook, filename } = await reportService.generateSettlementExcel(req.query);

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  await workbook.xlsx.write(res);
  res.end();
});

export const downloadSettlementPdf = asyncHandler(async (req, res) => {
  const { buffer, filename } = await reportService.generateSettlementPdf(req.query);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  return res.status(200).send(buffer);
});
