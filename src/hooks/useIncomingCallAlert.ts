import { useEffect, useState } from 'react'
import { playRingtone } from '../utilities/audio/ringtone'

const supported = () => typeof Notification !== 'undefined'

/** Whether the browser may show call notifications. It only asks the agent after a click, so `request` belongs on a button. */
export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() => supported() ? Notification.permission : 'unsupported')
  return { permission, request: async () => setPermission(await Notification.requestPermission()) }
}

function notify(body: string) {
  if (!supported() || Notification.permission !== 'granted') return null
  try {
    const notification = new Notification('Panggilan masuk', { body, icon: '/call-cs-icons.svg', tag: 'callcs-incoming-call', requireInteraction: true })
    notification.onclick = () => {
      window.focus()
      notification.close()
    }
    return notification
  } catch {
    // Some mobile browsers only allow notifications from a service worker.
    return null
  }
}

/**
 * While a call rings: a ringtone, "Panggilan masuk" in the tab title, and a browser notification when
 * the agent is looking at another tab or app. Everything stops as soon as `callUuid` is null.
 * `summary` may show on a locked screen, so it must not name the caller.
 */
export function useIncomingCallAlert(callUuid: string | null, summary: string) {
  useEffect(() => {
    if (!callUuid) return
    const title = document.title
    document.title = `Panggilan masuk · ${summary}`
    const stopRingtone = playRingtone()

    let notification: Notification | null = null
    const notifyWhenAway = () => {
      if (!notification && (document.hidden || !document.hasFocus())) notification = notify(summary)
    }
    notifyWhenAway()
    window.addEventListener('blur', notifyWhenAway)
    document.addEventListener('visibilitychange', notifyWhenAway)

    return () => {
      document.title = title
      stopRingtone()
      window.removeEventListener('blur', notifyWhenAway)
      document.removeEventListener('visibilitychange', notifyWhenAway)
      notification?.close()
    }
  }, [callUuid, summary])
}
