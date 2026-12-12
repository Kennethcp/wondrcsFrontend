import type { ReactNode } from 'react'

/** Orange full-screen layout of "Login Page - Final" (1440 × 1024 frame). */
export function AuthTemplate({ brand, form, legal }: { brand: ReactNode; form: ReactNode; legal: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-orange text-ink">
      {/* Decorative shapes, positioned as in the frame */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-75 -left-65 size-140 rounded-full bg-[#f9a9f9]" />
        <div className="absolute -top-107.5 -right-90 size-205 rounded-full border-[170px] border-[#deed5c]" />
        <div className="absolute -right-110 -bottom-94 size-190 rounded-full bg-purple" />
        <div className="absolute -bottom-284 -left-130 size-375 rounded-full bg-[#72dcd3]" />
      </div>

      <div className="relative mx-auto grid min-h-screen max-w-360 items-center gap-12 px-6 py-12 lg:grid-cols-[1fr_480px] lg:gap-10 lg:px-30 lg:pb-28">
        {brand}
        {form}
        <div className="lg:absolute lg:bottom-7.5 lg:left-30">{legal}</div>
      </div>
    </div>
  )
}
