import { calculatePenalty } from '../penalty';

const DAY = 24 * 60 * 60 * 1000;
const due = new Date('2026-12-01T10:00:00+05:45');
const after = (days: number) => new Date(due.getTime() + days * DAY);
const base = { dueDate: due, salePrice: 1000, deposit: 1000 };

describe('calculatePenalty', () => {
  it('returns no penalty when returned on time', () => {
    expect(calculatePenalty({ ...base, returnedAt: after(-2) })).toEqual({
      lateDays: 0,
      penaltyTotal: 0,
      deductedFromDeposit: 0,
      extraDue: 0,
      refundAmount: 1000,
      appShare: 0,
      ownerShare: 0,
    });
  });

  it('returns no penalty when returned exactly at the due time', () => {
    expect(calculatePenalty({ ...base, returnedAt: due }).lateDays).toBe(0);
  });

  it('charges 10% of sale price for 1 day late', () => {
    expect(calculatePenalty({ ...base, returnedAt: after(1) })).toEqual({
      lateDays: 1,
      penaltyTotal: 100,
      deductedFromDeposit: 100,
      extraDue: 0,
      refundAmount: 900,
      appShare: 70,
      ownerShare: 30,
    });
  });

  it('rounds a partial late day up to a full day', () => {
    expect(calculatePenalty({ ...base, returnedAt: after(0.1) }).lateDays).toBe(1);
  });

  it('consumes the whole deposit at exactly 10 days late', () => {
    expect(calculatePenalty({ ...base, returnedAt: after(10) })).toEqual({
      lateDays: 10,
      penaltyTotal: 1000,
      deductedFromDeposit: 1000,
      extraDue: 0,
      refundAmount: 0,
      appShare: 700,
      ownerShare: 300,
    });
  });

  it('charges extra beyond the deposit at 15 days late', () => {
    expect(calculatePenalty({ ...base, returnedAt: after(15) })).toEqual({
      lateDays: 15,
      penaltyTotal: 1500,
      deductedFromDeposit: 1000,
      extraDue: 500,
      refundAmount: 0,
      appShare: 1050,
      ownerShare: 450,
    });
  });

  it('rounds money to whole NPR and keeps shares summing to the penalty', () => {
    const r = calculatePenalty({ dueDate: due, returnedAt: after(1), salePrice: 1255, deposit: 1255 });
    expect(r.penaltyTotal).toBe(126); // 125.5 → 126
    expect(r.appShare + r.ownerShare).toBe(r.penaltyTotal);
    expect(Number.isInteger(r.appShare)).toBe(true);
  });
});
