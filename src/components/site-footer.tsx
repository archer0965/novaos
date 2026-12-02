import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { LEGAL_DOC_LINKS } from "@/lib/legal";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

export function SiteFooter({
  variant = "default",
}: {
  /** dark = 深色行銷／CalcBoom 等頁，避免淺色 token 看起來像灰幕 */
  variant?: "default" | "dark";
}) {
  const year = new Date().getFullYear();
  const dark = variant === "dark";

  return (
    <footer
      className={cn(
        "relative z-10 border-t",
        dark
          ? "border-white/10 bg-[#070b16] text-slate-300"
          : "border-border/60 bg-card/40"
      )}
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <BrandLogo
            size="sm"
            className={dark ? "text-sky-50" : undefined}
          />
          <p
            className={cn(
              "mt-2 max-w-sm text-sm",
              dark ? "text-slate-400" : "text-muted-foreground"
            )}
          >
            {siteConfig.tagline}。客服信箱與 LINE 官方帳號如下。
          </p>
        </div>

        <div className="text-sm">
          <p
            className={cn(
              "font-medium",
              dark ? "text-slate-100" : "text-foreground"
            )}
          >
            客服聯絡
          </p>
          <ul
            className={cn(
              "mt-3 space-y-2",
              dark ? "text-slate-400" : "text-muted-foreground"
            )}
          >
            <li>
              Email：{" "}
              <a
                className={cn(
                  "underline-offset-2 hover:underline",
                  dark ? "text-cyan-300" : "text-primary"
                )}
                href={`mailto:${siteConfig.supportEmail}`}
              >
                {siteConfig.supportEmail}
              </a>
            </li>
            <li>
              LINE 官方帳號：{" "}
              <a
                className={cn(
                  "underline-offset-2 hover:underline",
                  dark ? "text-cyan-300" : "text-primary"
                )}
                href={siteConfig.lineOfficialUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                點此加入
              </a>
            </li>
            <li>
              <Link
                href="/contact"
                className={dark ? "hover:text-cyan-200" : "hover:text-primary"}
              >
                聯絡我們
              </Link>
            </li>
          </ul>
        </div>

        <div className="text-sm">
          <p
            className={cn(
              "font-medium",
              dark ? "text-slate-100" : "text-foreground"
            )}
          >
            條款與法律
          </p>
          <ul
            className={cn(
              "mt-3 space-y-2",
              dark ? "text-slate-400" : "text-muted-foreground"
            )}
          >
            <li>
              <Link
                href="/legal"
                className={cn(
                  "font-medium",
                  dark
                    ? "text-slate-100 hover:text-cyan-200"
                    : "text-foreground hover:text-primary"
                )}
              >
                條款與法律中心
              </Link>
            </li>
            {LEGAL_DOC_LINKS.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={doc.href}
                  className={dark ? "hover:text-cyan-200" : "hover:text-primary"}
                >
                  {doc.shortTitle}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-sm">
          <p
            className={cn(
              "font-medium",
              dark ? "text-slate-100" : "text-foreground"
            )}
          >
            快速連結
          </p>
          <ul
            className={cn(
              "mt-3 space-y-2",
              dark ? "text-slate-400" : "text-muted-foreground"
            )}
          >
            <li>
              <Link
                href="/track"
                className={dark ? "hover:text-cyan-200" : "hover:text-primary"}
              >
                買家查單
              </Link>
            </li>
            <li>
              <Link
                href="/#pricing"
                className={dark ? "hover:text-cyan-200" : "hover:text-primary"}
              >
                價格方案
              </Link>
            </li>
            <li>
              <Link
                href="/#partner"
                className={dark ? "hover:text-cyan-200" : "hover:text-primary"}
              >
                特約店家申請
              </Link>
            </li>
            <li>
              <Link
                href="/signup"
                className={dark ? "hover:text-cyan-200" : "hover:text-primary"}
              >
                免費註冊
              </Link>
            </li>
            <li>
              <Link
                href="/calcboom"
                className={dark ? "hover:text-cyan-200" : "hover:text-primary"}
              >
                CalcBoom 算爆它
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div
        className={cn(
          "border-t py-4 text-center text-xs",
          dark
            ? "border-white/10 text-slate-500"
            : "border-border/50 text-muted-foreground"
        )}
      >
        © {year} {siteConfig.legalName}
        {siteConfig.companyRegisteredName
          ? ` · ${siteConfig.companyRegisteredName}`
          : ""}
        {siteConfig.companyTaxId ? ` · 統編 ${siteConfig.companyTaxId}` : ""}
      </div>
    </footer>
  );
}
