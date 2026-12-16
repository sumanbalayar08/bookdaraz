const DAY_MS = 24 * 60 * 60 * 1000;

/** Penalty per late day, as a fraction of the book's sale price. */
export const PENALTY_RATE_PER_DAY = 0.1;
export const APP_SHARE_RATE = 0.7;

export interface PenaltyInput {
  dueDate: Date;
  returnedAt: Date;
  salePrice: number;
  deposit: number;
}

export interface PenaltyResult {
  lateDays: number;
  penaltyTotal: number;
  deductedFromDeposit: number;
  extraDue: number;
  refundAmount: number;
  appShare: number;
  ownerShare: number;
}

/**
 * Late-return penalty. All money rounded to whole NPR.
 * ownerShare is penalty - appShare so the two shares always add up to the penalty exactly.
 */
export function calculatePenalty({ dueDate, returnedAt, salePrice, deposit }: PenaltyInput): PenaltyResult {
  const lateMs = returnedAt.getTime() - dueDate.getTime();
  const lateDays = Math.max(0, Math.ceil(lateMs / DAY_MS));

  const penaltyTotal = Math.round(lateDays * PENALTY_RATE_PER_DAY * salePrice);
  const deductedFromDeposit = Math.min(penaltyTotal, deposit);
  const extraDue = Math.max(0, penaltyTotal - deposit);
  const refundAmount = deposit - deductedFromDeposit;
  const appShare = Math.round(penaltyTotal * APP_SHARE_RATE);
  const ownerShare = penaltyTotal - appShare;

  return { lateDays, penaltyTotal, deductedFromDeposit, extraDue, refundAmount, appShare, ownerShare };
}
