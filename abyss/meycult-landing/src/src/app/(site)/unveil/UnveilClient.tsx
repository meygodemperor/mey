'use client'

/**
 * MeyCult Unveil — normal event page (with nav). Festival anatomy:
 * hero, where/when + map, run-of-show, hype + QR, notify.
 */
import {
  CardGrid,
  HypeRow,
  NotifyPanel,
  TabletPanel,
  UnveilHero,
  WhereWhen,
} from '@meycult/core'

const TICKET_URL = 'https://meycult.com/unveil'

export default function UnveilClient() {
  return (
    <>
      <UnveilHero />

      <section className="section">
        <TabletPanel>
          <WhereWhen
            map={{ src: '/maps/unveil.png', alt: 'Map of Stellenbosch — MeyCult Unveil venue area' }}
          />

          <h2 className="section-title text-center mt-16">The night</h2>
          <p className="section-subtitle">One evening in Stellenbosch. Free to attend.</p>
          <CardGrid
            cards={[
              { title: 'Doors 19:30', body: 'Arrive, grab a spot, meet the Cult.' },
              { title: '20:00 live demo', body: 'The Unveil on stage + YouTube stream.' },
              { title: '20:30 playable', body: 'Hands-on quests. 21:30 close.' },
            ]}
          />

          <div className="mt-16">
            <HypeRow qrUrl={TICKET_URL} />
          </div>
        </TabletPanel>
      </section>

      <section className="section">
        <TabletPanel>
          <NotifyPanel />
        </TabletPanel>
      </section>

    </>
  )
}
