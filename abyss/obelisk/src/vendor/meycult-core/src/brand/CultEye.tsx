'use client'

/**
 * CultEye — MeyCult hero eye. Thin preset over MeyEye (variant="cult");
 * tracking math, blink, and positions come from @meyvoid/core geometry.
 */
import { MeyEye, type MeyEyeProps } from '@meyvoid/core/eye'

export default function CultEye(props: Omit<MeyEyeProps, 'variant'>) {
  return <MeyEye variant="cult" label="MeyCult watchful eye" {...props} />
}

export { GazeProvider, useGaze } from '@meyvoid/core/eye'
export type { EyeVariant } from '@meyvoid/core/eye'
