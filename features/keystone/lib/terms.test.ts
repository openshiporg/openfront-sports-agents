import test from 'node:test'
import assert from 'node:assert/strict'
import { validateContractTerms, validateContractYear, validateIncentive, paymentDates, validateDealTerms, validateDeliverable } from './terms'
const ct = { contractType: 'veteran', startSeason: '2026', endSeason: '2028', totalValueCents: 1000, guaranteedCents: 500, signingBonusCents: 100 }
test('accepts valid contract terms', () => assert.equal(validateContractTerms(ct).endSeason, '2028'))
for (const [n, p] of [['type', { contractType: 'x' }], ['season order', { endSeason: '2025' }], ['season format', { startSeason: '26' }], ['too long', { endSeason: '2045' }], ['guaranteed over total', { guaranteedCents: 1001 }], ['bonus over total', { signingBonusCents: 1001 }], ['fraction', { totalValueCents: 10.5 }], ['negative', { totalValueCents: -1 }]] as any[]) test('rejects contract ' + n, () => assert.throws(() => validateContractTerms({ ...ct, ...p })))
const yr = { season: '2027', baseSalaryCents: 100, rosterBonusCents: 10, workoutBonusCents: 5, guaranteedCents: 115, paySchedule: 'game_checks', payPeriods: 17, firstPaymentAt: '2027-09-09' }
test('accepts a valid year', () => assert.equal(validateContractYear(yr, '2026', '2028').payPeriods, 17))
for (const [n, p] of [['season outside', { season: '2030' }], ['guaranteed over year', { guaranteedCents: 116 }], ['lump multi', { paySchedule: 'lump_sum', payPeriods: 2 }], ['periods 0', { payPeriods: 0 }], ['far first date', { firstPaymentAt: '2031-01-01' }], ['bad date', { firstPaymentAt: 'nope' }]] as any[]) test('rejects year ' + n, () => assert.throws(() => validateContractYear({ ...yr, ...p }, '2026', '2028')))
test('game checks are weekly', () => assert.deepEqual(paymentDates('game_checks', new Date('2027-09-09T00:00:00Z'), 3).map(d => d.toISOString().slice(0, 10)), ['2027-09-09', '2027-09-16', '2027-09-23']))
test('semi-monthly snaps to 1st and 15th and crosses years', () => { assert.deepEqual(paymentDates('semi_monthly', new Date('2027-11-03T00:00:00Z'), 4).map(d => d.toISOString().slice(0, 10)), ['2027-11-01', '2027-11-15', '2027-12-01', '2027-12-15']); assert.deepEqual(paymentDates('semi_monthly', new Date('2027-12-20T00:00:00Z'), 3).map(d => d.toISOString().slice(0, 10)), ['2027-12-15', '2028-01-01', '2028-01-15']) })
test('lump sum is one date', () => assert.equal(paymentDates('lump_sum', new Date('2027-03-01T00:00:00Z'), 1).length, 1))
test('deal terms need an ordered term', () => { assert.throws(() => validateDealTerms({ termStart: '2027-02-01', termEnd: '2027-01-01', totalValueCents: 1 })); assert.equal(validateDealTerms({ termStart: '2027-01-01', termEnd: '2027-02-01', totalValueCents: 5, paymentTermsDays: ' 30 ' }).paymentTermsDays, 30); assert.equal(validateDealTerms({ termStart: '2027-01-01', termEnd: '2027-02-01', totalValueCents: 5, paymentTermsDays: '' }).paymentTermsDays, null); assert.throws(() => validateDealTerms({ termStart: '2027-01-01', termEnd: '2027-02-01', totalValueCents: 5, paymentTermsDays: 200 }), /0 \(due on receipt\) to 120/) })
test('deliverables must sit inside the term', () => { const s = new Date('2027-01-01'), e = new Date('2027-12-31'); assert.equal(validateDeliverable({ kind: 'appearance', dueAt: '2027-06-01' }, s, e).kind, 'appearance'); assert.throws(() => validateDeliverable({ kind: 'appearance', dueAt: '2028-01-01' }, s, e)); assert.throws(() => validateDeliverable({ kind: 'x', dueAt: '2027-06-01' }, s, e)) })

test('contract year due dates follow the pay schedule when no first payment date is set', async () => {
  const { contractYearDueDates } = await import('./terms')
  const d = (xs: Date[]) => xs.map((x) => x.toISOString().slice(0, 10))
  assert.deepEqual(d(contractYearDueDates({ season: '2027', paySchedule: 'semi_monthly' }, 4)), ['2027-11-01', '2027-11-15', '2027-12-01', '2027-12-15'])
  assert.deepEqual(d(contractYearDueDates({ season: '2027', paySchedule: 'game_checks' }, 3)), ['2027-11-01', '2027-11-08', '2027-11-15'])
  assert.deepEqual(d(contractYearDueDates({ season: '2027', paySchedule: 'lump_sum' }, 1)), ['2027-11-01'])
  assert.deepEqual(d(contractYearDueDates({ season: '2027', paySchedule: 'semi_monthly', firstPaymentAt: new Date('2027-09-15T00:00:00Z') }, 3)), ['2027-09-15', '2027-10-01', '2027-10-15'])
})

test('an incentive needs a description and a positive amount', () => {
  assert.deepEqual(validateIncentive({ description: ' All-Star selection ', amountCents: 5000000, likelyToBeEarned: 1 }), { description: 'All-Star selection', amountCents: 5000000, likelyToBeEarned: true })
  assert.throws(() => validateIncentive({ description: '', amountCents: 100 }), /Describe/)
  assert.throws(() => validateIncentive({ description: 'x', amountCents: 0 }), /Incentive amount/)
})
