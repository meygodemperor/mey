import { GazeProvider, LaunchStage } from '@meycult/core'

export default function CountdownLayout({ children }: { children: React.ReactNode }) {
  return (
    <GazeProvider>
      <div className="relative">
        <LaunchStage />
        <main className="relative z-10 min-h-dvh overflow-hidden">{children}</main>
      </div>
    </GazeProvider>
  )
}
