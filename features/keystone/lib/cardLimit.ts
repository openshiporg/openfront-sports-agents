// Owner decision 2026-11-30 (Board #214): the public invoice page takes card payments only up to this balance.
// Larger balances are paid by bank transfer, arranged with the agency.
export const CARD_PAYMENT_LIMIT_CENTS = 2_500_000
export const cardPayable = (balanceCents: number) => balanceCents > 0 && balanceCents <= CARD_PAYMENT_LIMIT_CENTS
