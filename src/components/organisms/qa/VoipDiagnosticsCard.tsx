import { useId } from 'react'
import { VOIP_LIMITS } from '../../../data/supervisorSample'
import { formatPercent } from '../../../lib/format'
import type { NetworkStats } from '../../../types'
import { Card, Pill } from '../../atoms'
import { LegendItem, StatCard } from '../../molecules'

const p95 = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)]
}

/** WebRTC path, RTT, jitter and packet loss for the recording's call. */
export function VoipDiagnosticsCard({ network }: { network: NetworkStats }) {
  const id = useId()
  const rtt = network.rttMs
  const avg = Math.round(rtt.reduce((a, b) => a + b, 0) / rtt.length)
  const peak = Math.max(...rtt)
  const scaleMax = Math.max(150, Math.ceil(peak / 50) * 50)
  const over = rtt.filter((v) => v > VOIP_LIMITS.rttMs).length
  const relay = network.path === 'RELAY'

  return (
    <Card labelledBy={id} className="gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="text-lg leading-6 font-bold">
          Diagnostik jaringan WebRTC
        </h2>
        <Pill tone={relay ? 'orange' : 'teal'} dot size="md">
          {relay ? 'RELAY · coturn' : 'DIRECT · P2P'}
        </Pill>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard tone="inset" label="Jalur" value={network.path} caption={relay ? 'Fallback dari DIRECT' : 'Tanpa relay TURN'} />
        <StatCard tone="inset" label="RTT" value={`${avg} ms`} caption={`p95 ${p95(rtt)} ms`} alert={avg > VOIP_LIMITS.rttMs} />
        <StatCard tone="inset" label="Jitter" value={`${network.jitterMs} ms`} caption={`Batas ${VOIP_LIMITS.jitterMs} ms`} alert={network.jitterMs > VOIP_LIMITS.jitterMs} />
        <StatCard
          tone="inset"
          label="Packet loss"
          value={formatPercent(network.lossPct / 100, 1)}
          caption={`Batas ${VOIP_LIMITS.lossPct}%`}
          alert={network.lossPct > VOIP_LIMITS.lossPct}
        />
      </dl>

      <figure className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <figcaption className="text-[13px] leading-4.5 font-bold">RTT selama panggilan</figcaption>
          <ul className="flex gap-4 text-ink-soft">
            <LegendItem color="bg-[#72dcd3]" label={`≤ ${VOIP_LIMITS.rttMs} ms`} />
            <LegendItem color="bg-orange" label={`> ${VOIP_LIMITS.rttMs} ms`} />
          </ul>
        </div>
        <p className="sr-only">
          {rtt.length} sampel, rata-rata {avg} ms, puncak {peak} ms, {over} sampel di atas {VOIP_LIMITS.rttMs} ms.
        </p>
        <div aria-hidden="true" className="relative flex h-25 items-end gap-0.5 rounded-2xl bg-surface px-4 pt-3 pb-3">
          <span
            className="absolute right-4 left-4 border-t border-dashed border-[#b8541a]/50"
            style={{ bottom: `calc(12px + (100% - 24px) * ${VOIP_LIMITS.rttMs / scaleMax})` }}
          />
          {rtt.map((v, i) => (
            <span key={i} className="group relative flex h-full flex-1 items-end justify-center">
              <span
                className={`w-full max-w-2.5 rounded-t-[3px] transition-opacity group-hover:opacity-80 ${v > VOIP_LIMITS.rttMs ? 'bg-orange' : 'bg-[#72dcd3]'}`}
                style={{ height: `${(v / scaleMax) * 100}%` }}
              />
              <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md bg-ink px-2 py-1 text-[11px] font-bold whitespace-nowrap text-white group-hover:block">
                {v} ms
              </span>
            </span>
          ))}
        </div>
      </figure>
    </Card>
  )
}
