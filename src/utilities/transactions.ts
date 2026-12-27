import type { Transaction } from '../types'
import { formatNumber } from './format'

const TYPE_LABEL: Partial<Record<string, string>> = {
  QRIS: 'Pembayaran QRIS',
  CARD_PAYMENT: 'Pembayaran kartu',
  CASH_WITHDRAWAL: 'Tarik tunai',
  BILL_PAYMENT: 'Pembayaran tagihan',
  SALARY: 'Gaji',
}

/** "Transfer ke Rina Sari", "Pembayaran QRIS · Kopi Senja". A type the app does not know is shown as it is. */
export function transactionTitle({ type, direction, counterparty }: Transaction) {
  const incoming = direction === 'CREDIT'
  if (type === 'TRANSFER') {
    if (!counterparty) return incoming ? 'Transfer masuk' : 'Transfer keluar'
    return `Transfer ${incoming ? 'dari' : 'ke'} ${counterparty}`
  }
  return [TYPE_LABEL[type] ?? type, counterparty].filter(Boolean).join(' · ')
}

/** "+Rp2.000.000" for money coming in, "−Rp87.500" for money going out. */
export function transactionAmount({ amount, direction }: Transaction) {
  return `${direction === 'CREDIT' ? '+' : '−'}Rp${formatNumber(Math.abs(amount))}`
}
