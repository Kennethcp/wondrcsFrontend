import { Logo } from '../../atoms'

/** Brand column of "Login Page - Final". */
export function LoginBrand() {
  return (
    <section className="flex flex-col">
      <Logo variant="white" className="h-auto w-56 lg:w-78.25" />
      <p className="mt-6 text-sm leading-5 font-bold tracking-wider uppercase lg:mt-7.5">Workspace Call Center</p>
      <h1 className="mt-1 text-4xl leading-11 font-bold tracking-tight lg:text-5xl lg:leading-14">CallCS</h1>
      <p className="mt-3 max-w-115 text-lg leading-7 text-pretty">Satu workspace untuk setiap panggilan nasabah wondr.</p>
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
