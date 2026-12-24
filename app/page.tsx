import TopBanner from '@/components/TopBanner'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import AuthEmail from '@/components/AuthEmail'
import Mural from '@/components/Mural'
import AtomicNetwork from '@/components/AtomicNetwork'
import ShareInvite from '@/components/ShareInvite'
import HowItWorks from '@/components/HowItWorks'
import Footer from '@/components/Footer'
import ReferralTracker from '@/components/ReferralTracker'
import RoomRedirector from '@/components/RoomRedirector'

export default function Home() {
  return (
    <>
      <ReferralTracker />
      <RoomRedirector />
      <TopBanner />
      <Header />
      <Hero />
      <AtomicNetwork />
      <Mural />
      <ShareInvite />
      <HowItWorks />
      <div className="px-6 pb-10">
        <AuthEmail />
      </div>
      <Footer />
    </>
  )
}
