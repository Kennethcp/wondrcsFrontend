import type { CallSession } from '../../../types'
import { Avatar, Card, Divider, Heading, Pill } from '../../atoms'
import { DataItem } from '../../molecules'

/** What the backend knows about the caller: identity from the call, history from GET /api/customers/:cif/calls. */
export function Customer360Card({ call }: { call: CallSession }) {
  const { caller } = call
  const p = caller.profile
  const guest = caller.mode === 'GUEST'
  return (
    <Card className="gap-5 pt-5" labelledBy="c360-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading id="c360-title" size="lg">Customer 360</Heading>
        {guest ? (
          <Pill tone="teal" size="md">
            Tamu terverifikasi · Core Banking
          </Pill>
        ) : (
          <Pill tone="teal" size="md">
            Terhubung otomatis · JWT wondr
          </Pill>
        )}
      </div>

      <div className="flex items-center gap-4">
        <Avatar initials={caller.initials} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-xl leading-6.5 font-bold">{caller.name}</p>
          <p className="mt-1 text-[13px] leading-4.5 text-ink-soft">
            {guest ? `Tamu · callback ${caller.maskedPhone}` : (caller.maskedCif ?? 'CIF tidak tersedia')}
          </p>
        </div>
      </div>

      <Divider />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
        <DataItem label={guest ? 'Nomor callback' : 'No. HP'} value={caller.maskedPhone} />
        {guest ? (
          <DataItem label="Verifikasi" value={`Berhasil · percobaan ${call.attempts.length || 1}`} />
        ) : (
          <DataItem label="Panggilan 30 hari" value={p ? p.calls30d : '…'} />
        )}
        <DataItem label="Kategori" value={caller.category} />
      </dl>

      {p && p.recent.length > 0 && (
        <>
          <Divider />
          <div>
            <p className="text-[13px] leading-4.5 font-bold">Riwayat terakhir</p>
            <ul className="mt-1.5 flex flex-wrap gap-x-10 gap-y-1 text-[13px] leading-4.5 text-ink-soft">
              {p.recent.map((r, i) => (
                <li key={`${i}-${r}`}>{r}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </Card>
  )
}
