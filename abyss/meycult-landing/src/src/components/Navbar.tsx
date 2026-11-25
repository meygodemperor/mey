'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Logo } from '@meycult/core'
import { LaunchButton } from '@meycult/core'

interface NavLink {
  label: string
  href: string
  external: boolean
  branded?: boolean
  unveilBrand?: boolean
}

const links: NavLink[] = [
  { label: 'MeyCult Unveil', href: '/unveil', external: false, unveilBrand: true },
  { label: 'Shop', href: 'https://shop.meycult.com', branded: true, external: true },
  { label: 'Whitepaper', href: '/whitepaper', external: false },
]

export default function Navbar() {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <nav
      className="hidden sm:flex fixed z-50 left-1/2 -translate-x-1/2 items-center rounded-[20px] px-6"
      style={{
        top: '20px',
        height: '68px',
        width: 'calc(100% - 48px)',
        maxWidth: '1200px',
        background: 'rgba(255,255,255,0.05)',
        backdropFilter: 'blur(24px) saturate(160%)',
        WebkitBackdropFilter: 'blur(24px) saturate(160%)',
        border: '1px solid rgba(255,230,0,0.12)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.06), 0 0 40px rgba(255,230,0,0.12)',
      }}
    >
      <div
        className="absolute top-0 left-[15%] right-[15%] h-px"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(255,230,0,0.4), rgba(255,247,161,0.5), transparent)',
        }}
      />
      <Link href="/" aria-label="MeyCult home">
        <Logo size={24} className="!gap-2" />
      </Link>

      <div className="flex items-center ml-6 gap-1" suppressHydrationWarning>
        {links.map((link) => {
          const active = link.external ? false : pathname.startsWith(link.href)
          const cls = `relative text-xs font-medium uppercase tracking-wider py-2 px-3 rounded-lg transition-colors ${
            mounted && active
              ? 'text-text bg-accent/8'
              : 'text-text-muted hover:text-text hover:bg-accent/5'
          }`
          const content = link.branded ? (
            <span className="whitespace-nowrap">
              <span style={{ fontFamily: 'var(--font-logo)', fontWeight: 700, textTransform: 'none' }}>
                <span className="brand-mey">Mey</span>
                <span className="brand-cult">Cult</span>
              </span>{' '}
              <span className="uppercase tracking-wider">SHOP</span>
            </span>
          ) : link.unveilBrand ? (
            <span className="whitespace-nowrap" style={{ textTransform: 'none' }}>
              <span style={{ fontFamily: 'var(--font-logo)', fontWeight: 700 }}>
                <span className="brand-mey">Mey</span>
                <span className="brand-cult">Cult</span>
              </span>{' '}
              <span className="brand-unveil">Unveil</span>
            </span>
          ) : (
            link.label
          )
          return link.external ? (
            <a key={link.href} href={link.href} className={cls}>{content}</a>
          ) : (
            <Link key={link.href} href={link.href} className={cls}>{content}</Link>
          )
        })}
      </div>

      <div className="flex-1" />

      <LaunchButton label="Enter" />
    </nav>
  )
}
