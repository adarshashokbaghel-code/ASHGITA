"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "#edge", label: "Our Edge" },
  { href: "#safety", label: "Brand Safety" },
  { href: "#technology", label: "Technology" },
];

export function MarketingHeader() {
  const router = useRouter();
  const { authenticated, checking, openLogin } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function handleLoginClick() {
    if (authenticated) {
      router.push("/campaign");
      return;
    }
    openLogin("/campaign");
  }

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-border/80 bg-card/95 backdrop-blur-md"
          : "bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-5 lg:h-[72px] lg:px-8">
        <BrandLogo variant="header" href="/" />

        <nav className="hidden items-center gap-8 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Button
            size="sm"
            className="bg-brand-gradient border-0 px-5 text-white hover:brightness-110"
            onClick={handleLoginClick}
            disabled={checking}
          >
            {authenticated ? "Workspace" : "Login"}
          </Button>
        </div>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center border border-border md:hidden"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-card px-5 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-2 py-2.5 text-sm"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              className="mt-2 bg-brand-gradient px-4 py-2.5 text-center text-sm font-medium text-white"
              onClick={() => {
                setOpen(false);
                handleLoginClick();
              }}
            >
              {authenticated ? "Workspace" : "Login"}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
