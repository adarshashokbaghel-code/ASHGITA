const PARTNERS = [
  { label: "SaaS", color: "marquee-saas" },
  { label: "FinTech", color: "marquee-fintech" },
  { label: "Health", color: "marquee-health" },
  { label: "Auto", color: "marquee-auto" },
  { label: "Ed-Tech", color: "marquee-edtech" },
  { label: "D2C", color: "marquee-d2c" },
];

export function PartnerMarquee() {
  const items = [...PARTNERS, ...PARTNERS, ...PARTNERS];

  return (
    <section
      className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden bg-[#0a0f1a] py-2 md:py-2.5"
      aria-label="Industries served"
    >
      <div className="landing-marquee overflow-hidden">
        <div className="landing-marquee-track flex items-center gap-8 md:gap-12">
          {items.map((p, i) => (
            <span
              key={`${p.label}-${i}`}
              className={`marquee-label shrink-0 text-base font-semibold tracking-wide md:text-lg ${p.color}`}
            >
              {p.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
