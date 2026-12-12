import { Logo } from '../../atoms'

/** Brand column of "Login Page - Final". */
export function LoginBrand() {
  return (
    <section className="flex flex-col">
      <Logo variant="white" className="h-auto w-56 lg:w-78.25" />
      <h1 className="mt-6 text-5xl leading-14 font-bold lg:mt-7.5">CallCs</h1>
      <p className="mt-4 max-w-115 text-lg leading-7">
        Workspace Call Center wondr by BNI untuk Agent, Supervisor, dan Admin. Masuk untuk menangani panggilan,
        verifikasi nasabah, dan memantau antrean.
      </p>
    </section>
  )
}

export function LegalNotice() {
  return (
    <p className="max-w-140 text-[13px] leading-4.5">
      PT Bank Negara Indonesia (Persero) Tbk berizin dan diawasi oleh Otoritas Jasa Keuangan (OJK) &amp; Bank Indonesia
      (BI), serta merupakan peserta penjaminan Lembaga Penjamin Simpanan (LPS).
    </p>
  )
}
