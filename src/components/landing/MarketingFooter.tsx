import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-[#0a0f1a] text-white">
      <div className="mx-auto max-w-[1280px] px-5 py-14 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <BrandLogo variant="wordmark" href="/" />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60">
              ASHGITA — an AI-powered YouTube contextual engine aligning your brand with the perfect moment for
              Indian advertisers with INR budgets and IST-optimised scheduling.
            </p>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">
              Platform
            </p>
            <ul className="mt-4 space-y-2 text-sm text-white/70">
              <li>
                <a href="#edge" className="hover:text-white">
                  Our Edge
                </a>
              </li>
              <li>
                <a href="#safety" className="hover:text-white">
                  Brand Safety
                </a>
              </li>
              <li>
                <a href="#technology" className="hover:text-white">
                  Technology
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">
              Workspace
            </p>
            <ul className="mt-4 space-y-2 text-sm text-white/70">
              <li>
                <Link href="/campaign" className="hover:text-white">
                  Launch Campaign Analysis
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/40">
            &copy; {new Date().getFullYear()} ASHGITA. All rights reserved.
          </p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-white/30">
            Original design · India · YouTube Context Intelligence
          </p>
        </div>
      </div>
    </footer>
  );
}
