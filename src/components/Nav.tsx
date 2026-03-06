const StarIcon = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L13.8 8.2L20 10L13.8 11.8L12 18L10.2 11.8L4 10L10.2 8.2L12 2Z" />
  </svg>
)

const navLinks = [
  { label: 'Mockups', hasArrow: true },
  { label: 'Mockup Gallery' },
  { label: 'Video Mockup' },
  { label: 'Blog' },
  { label: 'FAQ' },
  { label: 'Pricing' },
]

export default function Nav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-[200] h-16 px-10 flex items-center justify-between bg-[rgba(10,10,10,0.9)] backdrop-blur-[20px] border-b border-border">
      <a
        href="#"
        className="flex items-center gap-2 font-syne font-bold text-lg tracking-[0.04em] no-underline text-[#f0f0f0]"
      >
        <StarIcon size={14} />
        mocku
      </a>

      <ul className="hidden md:flex items-center gap-8 list-none">
        {navLinks.map((link) => (
          <li key={link.label}>
            <a
              href="#"
              className="no-underline text-muted text-[13.5px] hover:text-[#f0f0f0] transition-colors flex items-center gap-1"
            >
              {link.label}
              {link.hasArrow && (
                <span className="text-[10px] opacity-50">↓</span>
              )}
            </a>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-4">
        <button className="bg-transparent border-none text-muted font-dm text-[13.5px] cursor-pointer hover:text-[#f0f0f0] transition-colors">
          Sign in
        </button>
        <button className="bg-[#f0f0f0] text-black border-none rounded-full px-5 py-2.5 font-dm text-[13.5px] font-medium cursor-pointer flex items-center gap-1.5 whitespace-nowrap hover:bg-[#e0e0e0] hover:-translate-y-px transition-all">
          <StarIcon />
          Try for Free →
        </button>
      </div>
    </nav>
  )
}
