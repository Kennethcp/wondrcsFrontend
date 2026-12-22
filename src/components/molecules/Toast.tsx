export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 break-words rounded-2xl sm:rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-lg"
    >
      {message}
    </div>
  )
}
