/** One waiting call past its SLA (render inside a <ul>). */
export function SlaAlertItem({ title, detail, waited }: { title: string; detail: string; waited: string }) {
  return (
    <li className="flex items-center gap-2.5 rounded-[14px] bg-[#fde8e8] py-2.5 pr-4 pl-3.5">
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#e5484d]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] leading-4.5 font-bold">{title}</p>
        <p className="text-xs leading-4.5 text-[#b42318]">{detail}</p>
      </div>
      <span className="text-base leading-5.5 font-bold text-[#b42318] tabular-nums">{waited}</span>
    </li>
  )
}
