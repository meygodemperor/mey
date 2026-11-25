/** Pure countdown time math. Zero brand logic. */

export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

export function diffParts(target: number, now: number = Date.now()): CountdownParts {
  const delta = target - now
  if (delta <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true }
  return {
    days: Math.floor(delta / 86_400_000),
    hours: Math.floor(delta / 3_600_000) % 24,
    minutes: Math.floor(delta / 60_000) % 60,
    seconds: Math.floor(delta / 1_000) % 60,
    done: false,
  }
}

export const pad2 = (n: number) => String(n).padStart(2, '0')
