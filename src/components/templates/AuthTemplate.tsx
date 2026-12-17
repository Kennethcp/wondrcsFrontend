import type { ReactNode } from 'react'

/**
 * Orange full-screen layout of "Login Page - Final" (1440 × 1024 frame).
 * - Desktop / landscape tablet (≥ 1024 px): brand on the left with the legal line at its foot,
 *   the form on the right; everything fits one screen.
 * - Portrait tablet and phone: one centred column (brand, form, legal).
 */
export function AuthTemplate({ brand, form, legal }: { brand: ReactNode; form: ReactNode; legal: ReactNode }) {
  return (
    <div data-layout="auth" className="relative min-h-dvh overflow-hidden bg-orange text-ink">
      {/* Decorative shapes, positioned as in the frame */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-75 -left-65 size-140 rounded-full bg-[#f9a9f9]" />
        <div className="absolute -top-107.5 -right-90 size-205 rounded-full border-[170px] border-[#deed5c]" />
        <div className="absolute -right-110 -bottom-94 size-190 rounded-full bg-purple" />
        <div className="absolute -bottom-284 -left-130 size-375 rounded-full bg-[#72dcd3]" />
      </div>

      <div className="relative mx-auto grid min-h-dvh w-full max-w-xl content-center gap-6 px-6 py-6 sm:px-8 lg:max-w-360 lg:grid-cols-[minmax(0,1fr)_480px] lg:grid-rows-[1fr_auto] lg:content-stretch lg:gap-x-12 lg:gap-y-6 lg:px-12 xl:gap-x-16 xl:px-30 tall:lg:py-12">
        <div className="lg:col-start-1 lg:row-start-1 lg:self-center">{brand}</div>
        <div className="w-full lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">{form}</div>
        <div className="lg:col-start-1 lg:row-start-2 lg:self-end">{legal}</div>
      </div>
    </div>
  )
}
