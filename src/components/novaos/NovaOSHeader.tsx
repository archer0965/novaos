"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { GlobalNavbar } from "@/components/global-nav";
import { CALCBOOM_BASE_PATH, CALCBOOM_PRODUCT } from "@/lib/calcboom/constants";
import { resolveAuthNext } from "@/lib/trusted-returns";
import { NOVA_MODULES } from "@/lib/novaos";
import { SUBKEEPER_PRODUCT } from "@/lib/subkeeper";
import { cn } from "@/lib/utils";

export type NovaOSActiveApp =
  | "hub"
  | "calcboom"
  | "store"
  | "booking"
  | "ai_doc"
  | "pass"
  | "subkeeper"
  | "dimension"
  | "novashield";

const APP_SWITCHER: {
  id: NovaOSActiveApp;
  href: string;
  label: string;
  external?: boolean;
}[] = [
  { id: "hub", href: "/", label: "NovaOS" },
  { id: "store", href: "https://novastore-omega.vercel.app", label: "NovaStore", external: true },
  {
    id: "ai_doc",
    href: NOVA_MODULES.ai_doc.href,
    label: "Nova AI Doc",
  },
  {
    id: "subkeeper",
    href: SUBKEEPER_PRODUCT.siteUrl,
    label: "訂閱管家",
    external: true,
  },
  {
    id: "dimension",
    href: "https://novadimension.vercel.app",
    label: "拓維空間",
    external: true,
  },
  { id: "calcboom", href: CALCBOOM_BASE_PATH, label: "算爆它" },
  { id: "novashield", href: "/novashield", label: "商譽寶" },
];

export type NovaOSHeaderProps = {
  activeApp?: NovaOSActiveApp;
  /** marketing = 深色透明；app = 一般後台列 */
  variant?: "marketing" | "app" | "calcboom";
  className?: string;
  showAuthLinks?: boolean;
};

/**
 * NovaOS 統一頂部導航。
 * CalcBoom 等公開模組使用深色 switcher；後台仍委派 GlobalNavbar。
 */
export function NovaOSHeader({
  activeApp = "hub",
  variant = "app",
  className,
  showAuthLinks = true,
}: NovaOSHeaderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (variant === "app" && activeApp !== "calcboom") {
    return (
      <GlobalNavbar
        variant="app"
        showAuthLinks={showAuthLinks}
        className={className}
      />
    );
  }

  const resolvedActive =
    activeApp === "hub" && pathname.startsWith(CALCBOOM_BASE_PATH)
      ? "calcboom"
      : activeApp;

  // 登入回跳：優先保留目前 calcboom query；過長時退回純路徑（狀態已在 sessionStorage）
  const returnPath = (() => {
    if (!pathname.startsWith(CALCBOOM_BASE_PATH)) return CALCBOOM_BASE_PATH;
    const qs = searchParams?.toString() || "";
    if (!qs) return pathname || CALCBOOM_BASE_PATH;
    const full = `${pathname}?${qs}`;
    return full.length > 180 ? CALCBOOM_BASE_PATH : full;
  })();
  const loginHref = `/login?next=${encodeURIComponent(
    resolveAuthNext(returnPath, CALCBOOM_BASE_PATH)
  )}`;

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-white/10 bg-[#070b16]/92 backdrop-blur-xl",
        className
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo size="sm" href="/" className="text-sky-50" />
          {resolvedActive === "calcboom" ? (
            <span className="hidden truncate text-sm text-cyan-200/90 sm:inline">
              {CALCBOOM_PRODUCT.name}
            </span>
          ) : null}
        </div>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="NovaOS 模組切換"
        >
          {APP_SWITCHER.map((item) => {
            const active = item.id === resolvedActive;
            return (
              <Link
                key={item.id}
                href={item.href}
                prefetch={!item.external}
                {...(item.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-cyan-400/20 text-cyan-100 ring-1 ring-cyan-300/40"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="relative z-50 flex items-center gap-2">
          {showAuthLinks ? (
            <>
              <a
                href={loginHref}
                className="inline-flex min-h-10 min-w-[3.25rem] items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10"
              >
                登入
              </a>
              <a
                href="#workbench"
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-cyan-400 px-3.5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
              >
                開始算
              </a>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
