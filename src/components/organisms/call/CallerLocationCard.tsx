import { useCallLocationsStore } from '../../../stores/callLocationsStore'
import { Card } from '../../atoms'
import { LocationDetails } from '../../molecules'

/** Where the caller is, once they choose to share it. Updates when they share again. */
export function CallerLocationCard({ callUuid }: { callUuid: string }) {
  const location = useCallLocationsStore((state) => state.locations[callUuid])
  return (
    <Card className="gap-3 py-5" labelledBy="caller-location-title">
      <h2 id="caller-location-title" className="text-[15px] leading-5.5 font-bold">Lokasi nasabah</h2>
      {location
        ? <LocationDetails location={location} />
        : <p className="text-[13px] leading-4.5 text-ink-soft">Nasabah belum membagikan lokasi.</p>}
    </Card>
  )
}
