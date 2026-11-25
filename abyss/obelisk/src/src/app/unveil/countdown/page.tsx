import type { Metadata } from 'next'
import CountdownClient from './CountdownClient'

export const metadata: Metadata = {
  title: 'MeyCult Unveil — Countdown',
  description: 'The hour approaches. MeyCult Unveil, Stellenbosch, 25 Sept 2026, 20:00 SAST.',
  robots: { index: false, follow: false },
}

export default function CountdownPage() {
  return <CountdownClient />
}
