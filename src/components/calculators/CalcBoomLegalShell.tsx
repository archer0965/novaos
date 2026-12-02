import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { NovaOSHeader } from "@/components/novaos/NovaOSHeader";
import { CalcBoomLegalFooter } from "@/components/calculators/CalcBoomLegalFooter";
import { SiteFooter } from "@/components/site-footer";
import {
  CALCBOOM_LEGAL_LAST_UPDATED,
  CALCBOOM_PRIVACY_PATH,
  CALCBOOM_TERMS_PATH,
} from "@/lib/calcboom/legal";
import { CALCBOOM_BASE_PATH, CALCBOOM_PRODUCT } from "@/lib/calcboom/constants";
import { cn } from "@/lib/utils";

export function CalcBoomLegalShell({
  title,
  description,
  active,
  children,
}: {
  title: string;
  description: string;
  active: "terms" | "privacy";
  children: ReactNode;
}) {
  return (
    <div className="marketing-site min-h-screen bg-[#05070f] text-slate-50">
      <Suspense
        fallback={
          <header className="sticky top-0 z-40 h-14 border-b border-white/10 bg-[#070b16]/85" />
        }
      >
        <NovaOSHeader activeApp="calcboom" variant="calcboom" showAuthLinks />
      </Suspense>

      <main className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-300/80">
          CALCBOOM LEGAL
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-white md:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400 md:text-base">
          {description}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          最後更新日期：{CALCBOOM_LEGAL_LAST_UPDATED} · 適用於{" "}
          {CALCBOOM_PRODUCT.name}（拓新雲端 NovaOS 主站模組）
        </p>

        <nav
          className="mt-6 flex flex-wrap gap-2"
          aria-label="CalcBoom 條款切換"
        >
          <DocChip href={CALCBOOM_TERMS_PATH} active={active === "terms"}>
            使用條款
          </DocChip>
          <DocChip href={CALCBOOM_PRIVACY_PATH} active={active === "privacy"}>
            隱私權聲明
          </DocChip>
          <DocChip href="/legal" active={false}>
            NovaOS 法律中心
          </DocChip>
          <DocChip href={CALCBOOM_BASE_PATH} active={false}>
            返回算爆它
          </DocChip>
        </nav>

        <article className="mt-8 space-y-6 text-sm leading-relaxed text-slate-300">
          {children}
        </article>
      </main>

      <CalcBoomLegalFooter />
      <div className="border-t border-white/10 bg-[#05070f]">
        <SiteFooter />
      </div>
    </div>
  );
}

function DocChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-full px-3 py-1.5 text-xs font-semibold transition",
        active
          ? "bg-cyan-400/20 text-cyan-100 ring-1 ring-cyan-300/40"
          : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
      )}
    >
      {children}
    </Link>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-2xl border border-white/10 bg-[#0b1220]/80 p-5"
    >
      <h2 className="text-base font-bold text-white">{title}</h2>
      <div className="mt-3 space-y-3 [&_a]:text-cyan-300 [&_a]:underline-offset-2 hover:[&_a]:underline [&_li]:mt-1.5 [&_strong]:text-slate-100 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}
