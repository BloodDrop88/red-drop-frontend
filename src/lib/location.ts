// The donor's location from the browser, for alerts within 10 km (domain-rules.md). When it fails, the message says
// why and how to fix it, because most donors without a location simply could not see what went wrong.
export type Coords = { lat: number; lng: number }

// Apps whose built-in browser often cannot share a location. Telegram opens links in a full browser, so it is not here.
function inAppBrowser(): string | null {
  const ua = navigator.userAgent
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return 'Facebook'
  if (/Messenger/i.test(ua)) return 'Messenger'
  if (/Instagram/i.test(ua)) return 'Instagram'
  if (/\bLine\//.test(ua)) return 'LINE'
  return null
}

function problem(code: number | 'unsupported'): string {
  const app = inAppBrowser()
  if (app) {
    return `You opened Red Drop inside ${app}, which often cannot share your location. Open ${window.location.host} in Chrome or Safari, then tap the button again.`
  }
  if (code === 'unsupported') return 'This browser cannot share your location. Open Red Drop in Chrome or Safari.'
  if (code === 1) {
    return 'Location is blocked for Red Drop. iPhone: Settings, Privacy & Security, Location Services, Safari Websites, While Using the App. Android or computer: tap the icon next to the web address, then allow Location. Then tap the button again.'
  }
  if (code === 3) return 'Finding your location took too long. Turn on Location (or Wi-Fi on a computer) and try again.'
  return "Your device could not find where you are. Turn on Location in your phone's settings (or Wi-Fi on a computer), then try again."
}

export function getCurrentLocation(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error(problem('unsupported')))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      (error) => reject(new Error(problem(error.code))),
      { enableHighAccuracy: false, timeout: 15000 },
    )
  })
}
