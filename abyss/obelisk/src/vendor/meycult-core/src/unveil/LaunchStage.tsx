'use client'

/** Fixed ambient stage behind the Unveil countdown. Kept set only. */
import { useEffect } from 'react'
import { GrainVeil, VOID_BG_STYLES } from '@meyvoid/core/backgrounds'
import { BG_STYLES } from './bgStyles'
import { parseBgQuery, useUnveilBg } from './bg'
import { AshCanvas, BreathVignette, RuneCanvas, VeilFog, WallCanvas } from './effects'

export function LaunchStage() {
  const { effects, density, speed, opacity, grain, setMany } = useUnveilBg()

  useEffect(() => {
    useUnveilBg.persist.rehydrate()
    const next = parseBgQuery(window.location.search)
    if (next) setMany(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fx = { density, speed, opacity }

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <style>{VOID_BG_STYLES}</style>
      <style>{BG_STYLES}</style>
      {effects.includes('wall') && <WallCanvas opacity={opacity} />}
      {effects.includes('veil') && <VeilFog opacity={opacity} />}
      {effects.includes('ash') && <AshCanvas {...fx} />}
      {effects.includes('runes') && <RuneCanvas {...fx} />}
      {effects.includes('breath') && <BreathVignette />}
      {grain && <GrainVeil />}
    </div>
  )
}
