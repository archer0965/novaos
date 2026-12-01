import Link from "next/link";
import { CALCBOOM_LEGAL_LINKS } from "@/lib/calcboom/legal";
import { CALCBOOM_PRODUCT } from "@/lib/calcboom/constants";

/** 模組 Footer 上方的輕量法律入口，不干擾主流程 */
export function CalcBoomLegalFooter() {
  return (
    <div className="border-t border-white/10 bg-[#05070f]">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          {CALCBOOM_PRODUCT.name} 為拓新雲端 NovaOS
          主站模組；試算僅供參考，請詳閱條款後再付費解鎖。
        </p>
        <nav
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
          aria-label="CalcBoom 法律文件"
        >
          {CALCBOOM_LEGAL_LINKS.map((link, index) => (
            <span key={link.href} className="inline-flex items-center gap-3">
              {index > 0 ? (
                <span className="text-slate-700" aria-hidden>
                  ·
                </span>
              ) : null}
              <Link
                href={link.href}
                className="text-slate-400 transition hover:text-cyan-200"
              >
                {link.label}
              </Link>
            </span>
          ))}
        </nav>
      </div>
    </div>
  );
}
