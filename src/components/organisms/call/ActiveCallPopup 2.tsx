import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react'
import { CALLER_MODE_LABEL, categoryLabel } from '../../../utilities/labels'
import { formatClock } from '../../../utilities/time'
import { Button, CollapseIcon, ExpandIcon, GripIcon } from '../../atoms'
import { ActiveCallCard } from './ActiveCallCard'

// Design: "Popup/Panggilan aktif" (State=Expanded, State=Minimized) on the page "Panggilan Aktif".

const KEY_STEP = 0.1
const ARROWS: Partial<Record<string, [number, number]>> = {
  ArrowLeft: [-KEY_STEP, 0], ArrowRight: [KEY_STEP, 0], ArrowUp: [0, -KEY_STEP], ArrowDown: [0, KEY_STEP],
}
const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** The call controls, floating above the page: draggable, and minimized to one bar until the agent expands them. */
export function ActiveCallPopup(props: Omit<ComponentProps<typeof ActiveCallCard>, 'topBar'>) {
  const { call, durationSeconds, onEnd, pendingAction, holding = false } = props
  const { caller } = call
  const [expanded, setExpanded] = useState(false)
  /** The agent has used the toggle: keep keyboard focus on it when the popup changes shape. */
  const [toggled, setToggled] = useState(false)
  /** Share of the free space left of and above the popup (0–1), so it stays on screen at any size. */
  const [position, setPosition] = useState({ x: 0.5, y: 1 })
  const area = useRef<HTMLDivElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; from: typeof position } | null>(null)

  const toggle = () => {
    setExpanded(!expanded)
    setToggled(true)
  }

  const dragHandlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || (event.target as Element).closest('button:not([data-drag])')) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { x: event.clientX, y: event.clientY, from: position }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const start = drag.current
      if (!start || !area.current || !popup.current) return
      const freeX = area.current.clientWidth - popup.current.offsetWidth
      const freeY = area.current.clientHeight - popup.current.offsetHeight
      setPosition({
        x: freeX > 0 ? clamp(start.from.x + (event.clientX - start.x) / freeX) : start.from.x,
        y: freeY > 0 ? clamp(start.from.y + (event.clientY - start.y) / freeY) : start.from.y,
      })
    },
    onPointerUp: () => { drag.current = null },
    onPointerCancel: () => { drag.current = null },
  }

  const moveWithKeys = (event: KeyboardEvent) => {
    const step = ARROWS[event.key]
    if (!step) return
    event.preventDefault()
    setPosition((current) => ({ x: clamp(current.x + step[0]), y: clamp(current.y + step[1]) }))
  }

  const handleProps = {
    type: 'button',
    'data-drag': true,
    'aria-label': 'Geser pop-up panggilan',
    title: 'Geser pop-up (atau pakai tombol panah)',
    onKeyDown: moveWithKeys,
  } as const

  return (
    <div ref={area} className="pointer-events-none fixed inset-x-2 top-4 bottom-4 z-30 flex flex-col sm:inset-x-6 sm:bottom-6">
      <div style={{ flexGrow: position.y }} />
      <div className="flex">
        <div style={{ flexGrow: position.x }} />
        <div ref={popup} className="pointer-events-auto w-full max-w-100">
          {expanded ? (
            <ActiveCallCard
              {...props}
              topBar={
                <div {...dragHandlers} className="relative h-9 cursor-grab touch-none select-none active:cursor-grabbing">
                  <button {...handleProps} className="absolute top-0 left-1/2 grid h-8 w-16 -translate-x-1/2 cursor-inherit place-items-center rounded-full">
                    <span aria-hidden="true" className="h-1 w-10 rounded-full bg-ink/30" />
                  </button>
                  <button
                    type="button"
                    autoFocus={toggled}
                    onClick={toggle}
                    aria-label="Kecilkan pop-up panggilan"
                    className="absolute top-2 right-5 grid size-7 cursor-pointer place-items-center rounded-full bg-white transition-colors hover:bg-[#fff3ea]"
                  >
                    <CollapseIcon className="size-3.5" />
                  </button>
                </div>
              }
            />
          ) : (
            <section
              {...dragHandlers}
              aria-label="Panggilan aktif"
              className="flex h-14 cursor-grab touch-none items-center gap-3 rounded-full bg-orange pr-2 pl-4 shadow-popup select-none active:cursor-grabbing"
            >
              <button {...handleProps} className="-m-2 shrink-0 cursor-inherit rounded-full p-2">
                <GripIcon className="h-4 w-2.5 opacity-40" />
              </button>
              <span className="inline-flex h-5.25 shrink-0 items-center gap-1 rounded-full bg-white px-2 text-[11px] leading-3.25 font-bold max-[420px]:hidden">
                <span aria-hidden="true" className={`size-1.5 rounded-full bg-[#e5484d] ${call.onHold ? '' : 'animate-pulse'}`} />
                {call.onHold ? 'DITAHAN' : 'LIVE'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex text-sm leading-4.25 font-bold">
                  <span className="truncate">{caller.name}</span>
                  <span className="shrink-0 whitespace-pre"> · </span>
                  <span role="timer" aria-label="Durasi panggilan" className="shrink-0 tabular-nums">{formatClock(durationSeconds)}</span>
                </p>
                <p className="truncate text-xs leading-3.75 font-medium">
                  {[call.muted && 'Mikrofon dibisukan', categoryLabel(caller.category), CALLER_MODE_LABEL[caller.mode]].filter(Boolean).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                autoFocus={toggled}
                onClick={toggle}
                aria-label="Besarkan pop-up panggilan"
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-white transition-colors hover:bg-[#fff3ea]"
              >
                <ExpandIcon className="size-4.5" />
              </button>
              <Button variant="dark" onClick={onEnd} disabled={Boolean(pendingAction) || holding}>
                {pendingAction === 'end' ? 'Mengakhiri…' : 'Akhiri'}
              </Button>
            </section>
          )}
        </div>
        <div style={{ flexGrow: 1 - position.x }} />
      </div>
      <div style={{ flexGrow: 1 - position.y }} />
    </div>
  )
}
