import Header from '@/components/Header'
import Hero from '@/components/Hero'
import AuthEmail from '@/components/AuthEmail'
import Mural from '@/components/Mural'
import ShareInvite from '@/components/ShareInvite'
import Footer from '@/components/Footer'
import ReferralTracker from '@/components/ReferralTracker'
import RoomRedirector from '@/components/RoomRedirector'

export default function Home() {
  return (
    <>
      <ReferralTracker />
      <RoomRedirector />
      <Header />
      <Hero />
      <Mural />
      <ShareInvite />
      <div className="mx-auto max-w-[780px] px-5 pb-10">
        <AuthEmail />
      </div>
      <Footer />
    </>
  )
}
