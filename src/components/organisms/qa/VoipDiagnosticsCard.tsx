import { useId } from 'react'
import type { CallNetwork } from '../../../types'
import { Card, Pill } from '../../atoms'
import { LoadingSkeleton, RttChart, StatCard } from '../../molecules'

/**
 * Connection quality of the recording's call, as the backend records it: the ICE
 * path reported by the browsers and the media/signaling drops in the CALL_EVENT trail,
 * plus the RTT chart of the design (empty until the backend stores RTT readings).
 */
export function VoipDiagnosticsCard({ network }: { network: CallNetwork | undefined }) {
  const id = useId()
  const relay = network?.path === 'RELAY'
  return (
    <Card labelledBy={id} className="gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="text-lg leading-6 font-bold">
          Diagnostik koneksi WebRTC
        </h2>
        {network?.path && (
          <Pill tone={relay ? 'orange' : 'teal'} dot size="md">
            {relay ? 'Lewat relay' : 'Langsung'}
          </Pill>
        )}
      </div>
      {network ? (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            tone="inset"
            label="Jalur"
            value={network.path ? (relay ? 'Relay' : 'Langsung') : '—'}
            caption={network.path ? (relay ? 'Lewat server relay TURN' : 'Tanpa server relay') : 'Tidak dilaporkan'}
          />
          <StatCard tone="inset" label="Audio terputus" value={network.mediaDrops} caption="Kali audio terputus" alert={network.mediaDrops > 0} />
          <StatCard
            tone="inset"
            label="Sinyal terputus"
            value={network.signalingDrops}
            caption="Kali koneksi sinyal terputus"
            alert={network.signalingDrops > 0}
          />
          <StatCard tone="inset" label="Pulih kembali" value={network.reconnects} caption="Reconnect berhasil" />
        </dl>
      ) : (
        <LoadingSkeleton message="Memuat data koneksi…" layout="cards" />
      )}
      {network && <RttChart id={`${id}-rtt`} samples={network.rtt ?? []} />}
    </Card>
  )
}
