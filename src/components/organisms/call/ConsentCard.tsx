import { timeOfDay } from '../../../lib/time'
import type { CallSession } from '../../../types'
import { Card, Pill } from '../../atoms'

export function ConsentCard({ call }: { call: CallSession }) {
  return (
    <Card className="gap-2.5 py-5" labelledBy="consent-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="consent-title" className="text-[15px] leading-5.5 font-bold">
          Persetujuan rekaman
        </h2>
        {call.consent === 'agreed' ? (
          <Pill tone="mint" dot size="md">
            Disetujui · Tombol 1
          </Pill>
        ) : call.consent === 'declined' ? (
          <Pill tone="red" dot size="md">
            Ditolak
          </Pill>
        ) : (
          <Pill tone="lime" dot size="md">
            Menunggu jawaban
          </Pill>
        )}
      </div>
      <p className="text-[13px] leading-4.5 text-ink-soft" aria-live="polite">
        {call.consent === 'agreed'
          ? call.recordingSince
            ? `Nasabah menekan 1. Rekaman SFU berjalan sejak ${timeOfDay(call.recordingSince)}.`
            : 'Nasabah menekan 1. Menunggu SFU mulai merekam.'
          : call.consent === 'declined'
            ? 'Nasabah menolak direkam. Panggilan tetap berjalan tanpa rekaman.'
            : 'Prompt “Tekan 1 untuk setuju direkam” tampil di layar nasabah.'}
      </p>
    </Card>
  )
}
