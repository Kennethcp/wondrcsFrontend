import { useResource } from '../../hooks/useResource'
import { areaKey, findArea, type CallLocation } from '../../utilities/location'
import { timeOfDay } from '../../utilities/time'
import { DataItem } from './DataItem'
import { LocationMap } from './LocationMap'

/** A shared caller location: map, area name, coordinates, accuracy and the time it was sent. */
export function LocationDetails({ location }: { location: CallLocation }) {
  const { latitude, longitude, accuracy, sharedAt } = location
  const area = useResource(`area:${areaKey(location)}`, (signal) => findArea(location, signal))
  return (
    <div className="flex flex-col gap-3">
      <LocationMap location={location} />
      <div aria-live="polite">
        <p className="text-xs leading-4.5 text-ink-soft">Perkiraan daerah</p>
        <p className="mt-0.5 text-sm leading-5.5 font-semibold break-words">
          {area.loading ? 'Mencari nama daerah…' : area.data ?? 'Nama daerah tidak tersedia'}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <DataItem label="Koordinat" value={`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`} className="col-span-2" />
        <DataItem label="Akurasi" value={accuracy === null ? 'Tidak diketahui' : `± ${Math.round(accuracy).toLocaleString('id-ID')} m`} />
        <DataItem label="Dibagikan" value={timeOfDay(sharedAt)} />
      </dl>
      <a
        href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`}
        target="_blank"
        rel="noreferrer"
        className="self-start rounded text-[13px] font-bold text-[#c2540a] hover:underline focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none"
      >
        Buka peta lebih besar
      </a>
    </div>
  )
}
