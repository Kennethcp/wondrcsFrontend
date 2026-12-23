import type { DebitCard } from '../types'

// Additional verification before a guest's card is blocked. The API has no endpoint for it: it only returns
// masked numbers with the call's cards, so the caller's answer is compared with the last digits of those.

export type CardProof = 'account' | 'card'

export const PROOF_DIGITS = 4

export const PROOF_LABEL: Record<CardProof, string> = { account: 'Nomor rekening', card: 'Nomor kartu' }

/** The caller's cards whose masked account or card number ends with the digits they read out. */
export function cardsMatching(cards: DebitCard[], proof: CardProof, digits: string): DebitCard[] {
  if (!new RegExp(`^\\d{${PROOF_DIGITS}}$`).test(digits)) return []
  return cards.filter((card) => {
    const masked = proof === 'account' ? card.maskedAccountNumber : card.maskedNumber
    // Only digits visible at the very end count: "5264-****-****-4321" → "4321".
    return /\d+$/.exec(masked ?? '')?.[0].endsWith(digits) ?? false
  })
}
