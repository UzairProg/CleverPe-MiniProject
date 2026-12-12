import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import {
  buildSettlementWorkbook,
  calculateMerchantSettlement,
} from '../src/services/settlement.service.js';

describe('settlement.service', () => {
  describe('calculateMerchantSettlement', () => {
    it('computes commission, 18% GST on commission, 2% gateway fee, and net payable in paise and INR', () => {
      // Gross = Rs 10,000 (1,000,000 paise), Commission = 2.5%, Refunds = Rs 500 (50,000 paise)
      // Commission = 25,000 paise (Rs 250)
      // GST = 18% of 25,000 = 4,500 paise (Rs 45)
      // Gateway Fee = 2% of 1,000,000 = 20,000 paise (Rs 200)
      // Net = 1,000,000 - 25,000 - 4,500 - 20,000 - 50,000 = 900,500 paise (Rs 9,005)
      const result = calculateMerchantSettlement({
        grossPaise: 1000000,
        commissionRate: 2.5,
        refundsPaise: 50000,
      });

      expect(result.commissionPaise).toBe(25000);
      expect(result.gstPaise).toBe(4500);
      expect(result.gatewayFeePaise).toBe(20000);
      expect(result.netPayablePaise).toBe(900500);
      expect(result.gross).toBe(10000);
      expect(result.commission).toBe(250);
      expect(result.gst).toBe(45);
      expect(result.gatewayFee).toBe(200);
      expect(result.refunds).toBe(500);
      expect(result.netPayable).toBe(9005);
    });

    it('handles negative net payable when refunds exceed gross minus fees', () => {
      const result = calculateMerchantSettlement({
        grossPaise: 100000,
        commissionRate: 2,
        refundsPaise: 150000,
      });

      expect(result.netPayablePaise).toBeLessThan(0);
      expect(result.netPayable).toBe(-543.6);
    });

    it('returns all zeros when gross and refunds are zero', () => {
      const result = calculateMerchantSettlement({
        grossPaise: 0,
        commissionRate: 3,
        refundsPaise: 0,
      });

      expect(result.commissionPaise).toBe(0);
      expect(result.gstPaise).toBe(0);
      expect(result.gatewayFeePaise).toBe(0);
      expect(result.netPayablePaise).toBe(0);
    });
  });

  describe('buildSettlementWorkbook', () => {
    it('creates Summary, Merchant Settlements, and Order Details sheets with live Excel formulas', async () => {
      const workbook = buildSettlementWorkbook({
        rangeLabel: 'month',
        periodStartIST: '2026-12-01 00:00',
        periodEndIST: '2026-12-11 23:59',
        generatedAtIST: '2026-12-11 17:30:00',
        merchantRows: [
          {
            merchantName: 'Rajesh Patil',
            businessName: 'FreshMart 1',
            city: 'Mumbai',
            commissionRate: 2.5,
            completedOrders: 10,
            grossPaise: 1000000,
            refundsPaise: 0,
          },
          {
            merchantName: 'Neha Desai',
            businessName: 'TechZone 2',
            city: 'Pune',
            commissionRate: 2.0,
            completedOrders: 2,
            grossPaise: 100000,
            refundsPaise: 150000,
          },
        ],
        orderRows: [
          {
            orderId: 'ORD-2026-000001',
            createdAtIST: '2026-12-11 10:15:00',
            merchantName: 'FreshMart 1',
            customerName: 'Aarav Mehta',
            city: 'Mumbai',
            paymentMethod: 'UPI',
            status: 'Delivered',
            settlementStatus: 'unsettled',
            amountPaise: 100000,
          },
        ],
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const parsed = new ExcelJS.Workbook();
      await parsed.xlsx.load(buffer);

      expect(parsed.worksheets.map((ws) => ws.name)).toEqual([
        'Summary',
        'Merchant Settlements',
        'Order Details',
      ]);

      const summary = parsed.getWorksheet('Summary');
      const merchants = parsed.getWorksheet('Merchant Settlements');
      const orders = parsed.getWorksheet('Order Details');

      // Row 2 formulas on Merchant Settlements
      expect(merchants.getCell('G2').value.formula).toBe('E2*F2');
      expect(merchants.getCell('H2').value.formula).toBe('G2*0.18');
      expect(merchants.getCell('I2').value.formula).toBe('E2*0.02');
      expect(merchants.getCell('K2').value.formula).toBe('E2-G2-H2-I2-J2');

      // Totals row at row 4
      expect(merchants.getCell('A4').value).toBe('Total');
      expect(merchants.getCell('D4').value.formula).toBe('SUM(D2:D3)');
      expect(merchants.getCell('E4').value.formula).toBe('SUM(E2:E3)');
      expect(merchants.getCell('K4').value.formula).toBe('SUM(K2:K3)');

      // Summary references Merchant Settlements totals row (row 4)
      expect(summary.getCell('B7').value.formula).toBe("'Merchant Settlements'!D4");
      expect(summary.getCell('B8').value.formula).toBe("'Merchant Settlements'!E4");
      expect(summary.getCell('B13').value.formula).toBe("'Merchant Settlements'!K4");

      // Order Details row 2
      expect(orders.getCell('A2').value).toBe('ORD-2026-000001');
      expect(orders.getCell('I2').value).toBe(1000);
    });
  });
});
