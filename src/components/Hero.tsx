import CircularGallery from './CircularGallery'

const StarIcon = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L13.8 8.2L20 10L13.8 11.8L12 18L10.2 11.8L4 10L10.2 8.2L12 2Z" />
  </svg>
)

const avatars = [
  { letter: 'A', gradient: 'from-[#e57373] to-[#c2185b]' },
  { letter: 'J', gradient: 'from-[#64b5f6] to-[#1565c0]' },
  { letter: 'M', gradient: 'from-[#aed581] to-[#558b2f]' },
  { letter: 'R', gradient: 'from-[#ffb74d] to-[#e65100]' },
]

export default function Hero() {
  return (
    <section className="min-h-screen flex flex-col items-center pt-[148px]">
      <div className="flex flex-col items-center">
        {/* Social proof pill */}
        <div className="inline-flex items-center gap-2.5 bg-pill border border-border rounded-full py-1.5 pl-2 pr-3.5 mb-3.5">
          <div className="flex">
            {avatars.map((av, i) => (
              <div
                key={av.letter}
                className={`w-[26px] h-[26px] rounded-full border-2 border-[#0a0a0a] bg-gradient-to-br ${av.gradient} text-[11px] flex items-center justify-center font-semibold text-white ${i > 0 ? '-ml-1.5' : ''}`}
              >
                {av.letter}
              </div>
            ))}
          </div>
          <span className="text-[12.5px] text-muted">
            700+ happy customers
          </span>
        </div>

        <p className="text-xs text-white/25 mb-6.5 tracking-[0.03em]">
          Over 1,500 mockups created
        </p>

        <h1 className="font-syne font-extrabold text-[clamp(46px,6vw,82px)] leading-none text-center tracking-[-0.03em] max-w-[800px] mb-5">
          The Fastest Way to
          <br />
          Generate Mockups
        </h1>

        <p className="text-[15px] text-muted text-center max-w-[500px] leading-relaxed mb-9 font-light">
          Create stunning AI-powered mockups in seconds. Upload your screenshot
          or website URL, choose a style, and generate high-resolution mockups
          instantly.
        </p>

        <div className="flex flex-col items-center gap-3">
          <button className="bg-white text-black border-none rounded-full py-[15px] px-9 font-dm text-[15px] font-medium cursor-pointer flex items-center gap-2 hover:bg-[#efefef] hover:-translate-y-0.5 hover:shadow-[0_8px_40px_rgba(255,255,255,0.12)] transition-all">
            <StarIcon />
            Create Mockup now
          </button>
          {/* <span className="text-[11.5px] text-white/[0.22]">
            Sign up to receive 2 free credits — no credit card required
          </span> */}
        </div>
      </div>

      <CircularGallery />
    </section>
  )
}
