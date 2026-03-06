import { useEffect } from 'react'
import Lenis from 'lenis'
import BackgroundParallax from './components/BackgroundParallax'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Steps from './components/Steps'

export default function App() {
  useEffect(() => {
    const lenis = new Lenis()

    function raf(time: number) {
      lenis.raf(time)
      requestAnimationFrame(raf)
    }
    requestAnimationFrame(raf)

    return () => lenis.destroy()
  }, [])

  return (
    <>
      <BackgroundParallax />
      <Nav />
      <Hero />
      <Steps />
    </>
  )
}
