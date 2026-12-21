import { useToastStore } from '../../stores/toastStore'

export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-lg"
    >
      {message}
    </div>
  )
}

/** Shows the message passed to notify() (stores/toastStore.ts). One per workspace. */
export function ToastOutlet() {
  return <Toast message={useToastStore((state) => state.message)} />
}
