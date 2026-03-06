const steps = [
  {
    num: '01',
    label: 'Upload your image, design',
    desc: 'Drop your screenshot, artwork, or paste a website URL to get started.',
  },
  {
    num: '02',
    label: 'Choose your mockup style',
    desc: 'Browse hundreds of device, apparel, and environment styles.',
  },
  {
    num: '03',
    label: 'Generate your mockup',
    desc: 'Mocku instantly creates a high-resolution photo-realistic mockup.',
  },
]

export default function Steps() {
  return (
    <div className="flex justify-center gap-20 px-20 pb-20 max-md:gap-10 max-md:px-5 max-md:pb-15 max-md:flex-wrap">
      {steps.map((step) => (
        <div
          key={step.num}
          className="flex flex-col items-center text-center gap-2.5 max-w-[200px]"
        >
          <span className="font-syne text-[11px] tracking-[0.15em] text-white/20 font-semibold">
            {step.num}
          </span>
          <span className="font-syne text-[17px] font-bold leading-tight">
            {step.label}
          </span>
          <span className="text-[13px] text-muted leading-relaxed font-light">
            {step.desc}
          </span>
        </div>
      ))}
    </div>
  )
}
