import Link from "next/link";
import { SUBKEEPER_PRODUCT } from "@/lib/subkeeper";

/** Homepage intro for 訂閱管家. Public CTAs land here instead of a random Vercel host. */
export function SubkeeperIntro() {
  return (
    <section id="subkeeper" className="relative scroll-mt-24 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-emerald-400/25 bg-emerald-500/10 px-6 py-8 sm:px-10">
          <p className="text-sm font-semibold tracking-[0.18em] text-emerald-300/90">
            SUBSCRIPTION KEEPER
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-tight text-white">
            {SUBKEEPER_PRODUCT.name}
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-50/90">
            集中管理月費訂閱、續訂提醒與當月費用，財務狀況一目了然。永久免費，不需購買付費方案。
            用同一個 NovaOS 帳號登入後即可使用。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={SUBKEEPER_PRODUCT.siteUrl}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              免費使用{SUBKEEPER_PRODUCT.name}
            </Link>
            <Link
              href={SUBKEEPER_PRODUCT.signupHref}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              免費註冊 NovaOS 帳號
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
