import { DomainError } from './errors';
/** Pure rules for settling agent splits. Splits are positive ledger entries; refund reversals of a split are negative. */
export type OwedEntry = { id: string; amountCents: number; occurredAt: Date | null; currencyCode: string };
export function netOwed(entries: OwedEntry[]) {
  const currencies = new Set(entries.map((e) => e.currencyCode));
  return { entries: entries.length, netCents: entries.reduce((n, e) => n + e.amountCents, 0), mixedCurrency: currencies.size > 1, currencyCode: [...currencies][0] ?? 'USD' };
}
export type PayoutInput = { payeeUserId?: string; reference?: string; paidOn?: string; method?: string; note?: string; expectedCents?: number };
export function validatePayout(i: PayoutInput, today: Date) {
  const reference = (i.reference ?? '').trim();
  if (!i.payeeUserId) throw new DomainError('Choose the agent being paid');
  if (reference.length < 3) throw new DomainError('A payment reference is required (bank reference, cheque number or transfer id)');
  if (reference.length > 120) throw new DomainError('Payment reference is too long');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.paidOn ?? '') || Number.isNaN(Date.parse(i.paidOn + 'T00:00:00Z'))) throw new DomainError('Paid date must be a valid date');
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (Date.parse(i.paidOn + 'T00:00:00Z') > t) throw new DomainError('Paid date cannot be in the future');
  if (!Number.isSafeInteger(i.expectedCents) || (i.expectedCents as number) <= 0) throw new DomainError('Expected amount must be a positive number of cents');
  const note = (i.note ?? '').trim();
  if (note.length > 500) throw new DomainError('Note is too long');
  return { reference, paidOn: i.paidOn as string, method: (i.method ?? '').trim().slice(0, 60), note, expectedCents: i.expectedCents as number };
}
/** The unsettled balance must still equal what the operator saw; otherwise nothing is recorded. */
export function checkSettlement(owed: ReturnType<typeof netOwed>, expectedCents: number) {
  if (owed.entries === 0) throw new DomainError('Nothing is owed to this agent');
  if (owed.mixedCurrency) throw new DomainError('This agent has splits in more than one currency; settle them separately');
  if (owed.netCents <= 0) throw new DomainError('The unsettled balance is not positive, so there is nothing to pay');
  if (owed.netCents !== expectedCents) throw new DomainError('The amount owed changed since you loaded this page; reload and check it again');
}

export type StatementEntry = { amountCents: number; entryType: 'split_to_agent' | 'reversal'; settled: boolean };
/** Per-agent reconciliation: owed = allocated - reversed - settled. Settled is the net of entries already paid out. */
export function agentStatement(entries: StatementEntry[]) {
  let allocatedCents = 0, reversedCents = 0, settledCents = 0, allocations = 0, reversals = 0;
  for (const e of entries) {
    if (e.entryType === 'split_to_agent') { allocatedCents += e.amountCents; allocations++; } else { reversedCents += -e.amountCents; reversals++; }
    if (e.settled) settledCents += e.amountCents;
  }
  return { allocations, reversals, allocatedCents, reversedCents, settledCents, owedCents: allocatedCents - reversedCents - settledCents };
}
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export function validateVoid(i: { payoutId?: string; reason?: string }) {
  if (!i.payoutId) throw new DomainError('Choose the payment to void');
  const reason = (i.reason ?? '').trim();
  if (reason.length < 5) throw new DomainError('A reason of at least 5 characters is required to void a payment');
  if (reason.length > 500) throw new DomainError('Reason is too long');
  return { payoutId: i.payoutId, reason };
}

type Stmt = { allocations: number; reversals: number; allocatedCents: number; reversedCents: number; settledCents: number };
/** Explanation of an owed figure. Zero terms are left out, so the breakdown only appears where it explains a difference. */
export function breakdownParts(s: Stmt, money: (c: number) => string): string[] {
  if (!s.reversedCents && !s.settledCents) return [];
  const parts = [`${money(s.allocatedCents)} allocated`];
  if (s.reversedCents) parts.push(`${money(s.reversedCents)} reversed`);
  if (s.settledCents) parts.push(`${money(s.settledCents)} paid`);
  return parts;
}
export const breakdownText = (s: Stmt, money: (c: number) => string) => breakdownParts(s, money).join(' − ');
/** "6 allocations, 1 reversal" for the entries behind a figure. */
export const entriesText = (allocations: number, reversals: number) => [allocations && plural(allocations, 'allocation'), reversals && plural(reversals, 'reversal')].filter(Boolean).join(', ') || 'no entries';

/** Who shares a client's commission. Shares are basis points and must add up to 100%; an empty list means the agency keeps it all. */
export function validateSplits(rows: unknown): { userId: string; shareBps: number }[] {
  if (!Array.isArray(rows) || rows.length > 10) throw new DomainError('Give up to 10 people and their shares');
  const out = rows.map((r: any) => ({ userId: String(r?.userId ?? '').trim(), shareBps: Number(r?.shareBps) }));
  if (out.some((r) => !r.userId)) throw new DomainError('Choose a person for every share');
  if (out.some((r) => !Number.isInteger(r.shareBps) || r.shareBps < 1 || r.shareBps > 10000)) throw new DomainError('Each share must be more than 0% and at most 100%');
  if (new Set(out.map((r) => r.userId)).size !== out.length) throw new DomainError('Each person can appear once');
  if (out.length && out.reduce((n, r) => n + r.shareBps, 0) !== 10000) throw new DomainError('Shares must add up to 100%');
  return out;
}
