import { useNavigate } from 'react-router'
import { Button, Logo } from '../components/atoms'

/** Shown for a URL that is not a page of the signed-in staff member's workspace. */
export function NotFoundPage({ homePath }: { homePath: string }) {
  const navigate = useNavigate()
  return (
    <main className="grid min-h-dvh place-items-center bg-surface p-6">
      <section className="flex max-w-md flex-col items-center gap-4 rounded-3xl bg-white px-8 py-10 text-center shadow-sm">
        <Logo className="h-8 w-auto" />
        <p className="text-sm leading-5 font-bold text-brand">404</p>
        <h1 className="text-2xl leading-8 font-bold text-ink">Halaman tidak ditemukan</h1>
        <p className="text-sm leading-5 text-ink-soft">
          Alamat yang Anda buka tidak ada atau sudah dipindahkan. Periksa kembali alamatnya, atau kembali ke workspace Anda.
        </p>
        <Button variant="dark" onClick={() => void navigate(homePath, { replace: true })}>
          Kembali ke workspace
        </Button>
      </section>
    </main>
  )
}
