import { CheckIcon, CrossIcon } from './icons'

/**
 * Renders a checklist state indicator.
 * @param props - Checklist status, optional size and softer success palette.
 */
export function CheckMark({
  state,
  size = 'md',
  soft = false,
}: {
  state: 'done' | 'todo' | 'denied'
  size?: 'sm' | 'md'
  soft?: boolean
}) {
  const box = size === 'sm' ? 'size-4.5' : 'size-6'
  if (state === 'denied') {
    return (
      <span aria-hidden="true" className={`grid ${box} shrink-0 place-items-center rounded-full bg-[#fde8e8] text-[#b42318]`}>
        <CrossIcon className={size === 'sm' ? 'size-2' : 'size-2.5'} />
      </span>
    )
  }
  const done = soft ? 'bg-[#def4f1] text-[#0e6b63]' : 'bg-[#c2f0ed] text-[#138a84]'
  return (
    <span aria-hidden="true" className={`grid ${box} shrink-0 place-items-center rounded-full ${state === 'done' ? done : 'bg-[#ededed]'}`}>
      {state === 'done' && <CheckIcon className="h-2 w-3" />}
    </span>
  )
}
