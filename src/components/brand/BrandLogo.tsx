import Link from "next/link";
import { cn } from "@/lib/utils";

/** Icon mark — viewfinder + play + growth arrow. Use in headers, favicon, compact UI. */
export const LOGO_MARK = "/images/logo-mark.png";

/** Full ASHGITA wordmark. Use in footer, auth screens, wide branding blocks. */
export const LOGO_WORDMARK = "/images/logo-wordmark.png";

type BrandLogoProps = {
  variant?: "mark" | "wordmark" | "header";
  href?: string;
  className?: string;
  /** Show ASHGITA product name beside the mark (header variant only). */
  showProductName?: boolean;
  /** Wrap in home link (default true). */
  linked?: boolean;
};

const sizes = {
  mark: { className: "h-11 w-11" },
  wordmark: { className: "h-6 w-auto sm:h-6" },
  header: { className: "h-6 w-6" },
} as const;

/** Native img — preserves PNG alpha (next/image optimizer can flatten transparency). */
function LogoImg({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={cn("bg-transparent object-contain", className)}
      style={{ background: "transparent" }}
      decoding="async"
    />
  );
}

export function BrandLogo({
  variant = "header",
  href = "/",
  className,
  showProductName = true,
  linked = true,
}: BrandLogoProps) {
  const content =
    variant === "wordmark" ? (
      <LogoImg
        src={LOGO_WORDMARK}
        alt="ASHGITA"
        className={cn(sizes.wordmark.className, className)}
      />
    ) : (
      <div className={cn("flex items-center gap-3 bg-transparent", className)}>
        <LogoImg
          src={LOGO_MARK}
          alt="ASHGITA"
          className={sizes.header.className}
        />
        {showProductName && variant === "header" && (
          <div className="leading-none">  
            <span className="text-xs font-semibold tracking-tight">ASHGITA</span>
            <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              AI-powered contextual targeting for YouTube
            </span>
          </div>
        )}
      </div>
    );

  if (!linked) {
    return (
      <div className={cn("inline-flex shrink-0 items-center bg-transparent", className)}>
        {content}
      </div>
    );
  }

  return (
    <Link href={href} className="inline-flex shrink-0 items-center bg-transparent">
      {content}
    </Link>
  );
}
