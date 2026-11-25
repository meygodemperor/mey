import type { Metadata } from 'next'
import UnveilClient from './UnveilClient'

export const metadata: Metadata = {
  title: 'MeyCult Unveil — 25.09.2026',
  description:
    'Stellenbosch, 20:00 SAST. Touch the sigil. Join the Unveil of MeyCult.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'MeyCult Unveil',
    description: 'Stellenbosch, 25 Sept 2026, 20:00 SAST. Where foresight becomes fortune.',
  },
}

export default function UnveilPage() {
  return <UnveilClient />
}
