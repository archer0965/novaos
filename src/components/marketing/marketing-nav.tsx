"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { createClient } from "@/lib/supabase/client";
import { PRODUCT_ECOSYSTEM } from "@/lib/product-ecosystem";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#partner", label: "特約店家" },
  { href: "#pricing", label: "定價方案" },
  { href: "#why-us", label: "企業優勢" },
  { href: "#contact", label: "聯絡諮詢" },
] as const;

function ProductLink({
  href,
  external,
  children,
  className,
  onNavigate,
}: {
  href: string;
  external?: boolean;
  children: ReactNode;
  className?: string;
  onNavigate?: () => void;
}) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={onNavigate}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} onClick={onNavigate}>
      {children}
    </Link>
  );
}

export function MarketingNav() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [productsOpenDesktop, setProductsOpenDesktop] = useState(false);
  const [productsOpenMobile, setProductsOpenMobile] = useState(false);
  const desktopProductsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    try {
      const supabase = createClient();
      void supabase.auth.getSession().then(({ data }) => {
        if (!cancelled) setSignedIn(Boolean(data.session?.user));
      }).catch(() => {
        /* ignore auth probe failures */
      });
    } catch {
      /* missing local Supabase env must not blank the marketing nav */
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!productsOpenDesktop) return;
    function onDoc(e: MouseEvent) {
      if (!desktopProductsRef.current?.contains(e.target as Node)) {
        setProductsOpenDesktop(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setProductsOpenDesktop(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [productsOpenDesktop]);

  return (
    <header className="absolute inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <BrandLogo size="md" href="/" variant="light" />

        <nav className="hidden items-center gap-8 md:flex" aria-label="主要導覽">
          <div ref={desktopProductsRef} className="relative">
            <button
              type="button"
              aria-expanded={productsOpenDesktop}
              aria-haspopup="menu"
              onClick={() => setProductsOpenDesktop((v) => !v)}
              className="inline-flex items-center gap-1 text-sm font-medium text-slate-300 transition hover:text-white"
            >
              旗下產品
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  productsOpenDesktop && "rotate-180"
                )}
                aria-hidden
              />
            </button>
            {productsOpenDesktop ? (
              <div
                role="menu"
                className="absolute left-0 top-full z-50 mt-3 w-56 overflow-hidden rounded-xl border border-white/10 bg-[#0b1020] py-1.5 shadow-xl shadow-black/40"
              >
                {PRODUCT_ECOSYSTEM.map((product) => (
                  <ProductLink
                    key={product.id}
                    href={product.href}
                    external={product.external}
                    onNavigate={() => setProductsOpenDesktop(false)}
                    className="block px-3.5 py-2.5 text-sm text-slate-200 transition hover:bg-white/5 hover:text-white"
                  >
                    <span className="font-medium">{product.name}</span>
                    {product.badge ? (
                      <span className="mt-0.5 block text-[10px] text-slate-500">
                        {product.badge}
                      </span>
                    ) : null}
                  </ProductLink>
                ))}
              </div>
            ) : null}
          </div>

          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <>
              <Link
                href="/dashboard/pass"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5 hover:text-white"
              >
                會員中心
              </Link>
              <Link
                href="/dashboard"
                className="rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                進入後台
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5 hover:text-white"
              >
                登入
              </Link>
              <Link
                href="/signup"
                className="rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                免費開始
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-white md:hidden"
          aria-label={open ? "關閉選單" : "開啟選單"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div
        className={cn(
          "border-b border-white/10 bg-[#05070f]/95 px-4 pb-4 backdrop-blur md:hidden",
          open ? "block" : "hidden"
        )}
      >
        <nav className="flex flex-col gap-1" aria-label="手機導覽">
          <div className="rounded-lg">
            <button
              type="button"
              aria-expanded={productsOpenMobile}
              onClick={() => setProductsOpenMobile((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm font-medium text-slate-200"
            >
              旗下產品
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-slate-400 transition-transform",
                  productsOpenMobile && "rotate-180"
                )}
                aria-hidden
              />
            </button>
            {productsOpenMobile ? (
              <ul className="mb-1 space-y-0.5 border-l border-white/10 pb-2 pl-3 ml-3">
                {PRODUCT_ECOSYSTEM.map((product) => (
                  <li key={product.id}>
                    <ProductLink
                      href={product.href}
                      external={product.external}
                      onNavigate={() => {
                        setOpen(false);
                        setProductsOpenMobile(false);
                      }}
                      className="block rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
                    >
                      {product.name}
                    </ProductLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-3 text-sm font-medium text-slate-200"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
          {signedIn ? (
            <>
              <Link
                href="/dashboard/pass"
                className="rounded-lg px-3 py-3 text-sm font-medium text-slate-200"
                onClick={() => setOpen(false)}
              >
                會員中心
              </Link>
              <Link
                href="/dashboard"
                className="mt-1 rounded-xl bg-cyan-400 px-3 py-3 text-center text-sm font-semibold text-slate-950"
                onClick={() => setOpen(false)}
              >
                進入後台
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-3 text-sm font-medium text-slate-200"
                onClick={() => setOpen(false)}
              >
                登入
              </Link>
              <Link
                href="/signup"
                className="mt-1 rounded-xl bg-cyan-400 px-3 py-3 text-center text-sm font-semibold text-slate-950"
                onClick={() => setOpen(false)}
              >
                免費開始
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
