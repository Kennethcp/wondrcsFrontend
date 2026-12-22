import { categoryLabel } from '../../../utilities/labels'
import type { CallSession } from '../../../types'
import { Avatar, Card, Divider, Heading, Pill } from '../../atoms'
import { DataItem, LoadingSkeleton } from '../../molecules'

export function Customer360Card({ call, loading = false }: { call: CallSession; loading?: boolean }) {
  const { caller } = call
  const p = caller.profile
  const guest = caller.mode === 'GUEST'
  /** A guest not yet matched to a customer: shown by call reason, not the number they typed. */
  const anonymousGuest = guest && !caller.identified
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
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-[13px] leading-4.5 text-ink-soft">
              {anonymousGuest
                ? `Tamu · ${categoryLabel(caller.category)}`
                : [caller.maskedCif, p?.since && `Nasabah sejak ${p.since}`].filter(Boolean).join(' · ')}
            </span>
            {p && <Pill tone="limeStrong">{p.tier}</Pill>}
          </div>
        </div>
      </div>

      <Divider />
      {loading && <LoadingSkeleton message="Memuat detail nasabah…" layout={p ? "compact" : "cards"} />}
      {p ? (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          <DataItem label="No. HP" value={caller.maskedPhone} />
          <DataItem label="Email" value={p.maskedEmail} />
          <DataItem label="Kanal" value={p.channel} />
          <DataItem label="Status KYC" value={p.kyc} />
          <DataItem label="Kota" value={p.city} />
          <DataItem label="Panggilan 30 hari" value={p.calls30d} />
        </dl>
      ) : (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          {anonymousGuest ? (
            <DataItem label="Alasan menelepon" value={categoryLabel(caller.category)} />
          ) : (
            <DataItem label="No. HP" value={caller.maskedPhone} />
          )}
          <DataItem label="Verifikasi" value={call.verified ? 'Terverifikasi' : 'Belum terverifikasi'} />
          {caller.identified && caller.guestName && caller.guestName !== caller.name && (
            <DataItem label="Nama saat menelepon" value={caller.guestName} />
          )}
        </dl>
      )}

      {p && (
        <>
          <Divider />
          <div>
            <p className="text-[13px] leading-4.5 font-bold">Riwayat terakhir</p>
            <ul className="mt-1.5 flex flex-wrap gap-x-10 gap-y-1 text-[13px] leading-4.5 text-ink-soft">
              {p.recent.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </Card>
  )
}
