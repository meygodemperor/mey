import Navbar from '@/components/Navbar'
import MobileNavbar from '@/components/MobileNavbar'
import Footer from '@/components/Footer'
import { LaunchStage } from '@meycult/core'

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <LaunchStage />
      <MobileNavbar />
      <Navbar />
      <main className="relative z-10">{children}</main>
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  )
}
