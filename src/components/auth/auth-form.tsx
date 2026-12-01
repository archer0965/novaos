"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { handoffAssignUrl } from "@/lib/auth-handoff";
import {
  isAbsoluteTrustedReturn,
  resolveAuthNext,
} from "@/lib/trusted-returns";
import { createClient } from "@/lib/supabase/client";
import { getSiteUrl } from "@/lib/site";

async function finishAuthRedirect(
  router: ReturnType<typeof useRouter>,
  safeNext: string
) {
  if (!isAbsoluteTrustedReturn(safeNext)) {
    router.push(safeNext);
    router.refresh();
    return;
  }
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const assign = handoffAssignUrl(safeNext, session);
  if (assign) {
    window.location.assign(assign);
    return;
  }
  window.location.assign(safeNext);
}

export function AuthForm({
  mode,
  nextPath = "/dashboard",
  signupHint,
}: {
  mode: "login" | "signup";
  nextPath?: string;
  /** Shown under signup subtitle (e.g. early-bird trial). */
  signupHint?: string | null;
}) {
  const router = useRouter();
  const safeNext = resolveAuthNext(nextPath);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const otherAuthHref =
    mode === "login"
      ? `/signup?next=${encodeURIComponent(safeNext)}`
      : `/login?next=${encodeURIComponent(safeNext)}`;

  async function onGoogleOAuth() {
    setOauthLoading(true);
    const supabase = createClient();
    try {
      const origin =
        typeof window !== "undefined"
          ? window.location.origin
          : getSiteUrl();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin.replace(/\/$/, "")}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Google 登入失敗";
      toast.error(
        /provider is not enabled/i.test(raw)
          ? "尚未在 Supabase 啟用 Google 登入，請先於 Auth Providers 設定"
          : raw
      );
      setOauthLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { shop_name: shopName },
            emailRedirectTo: `${(process.env.NEXT_PUBLIC_BASE_URL || window.location.origin).replace(/\/$/, "")}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          },
        });
        if (error) throw error;

        if (data.session) {
          toast.success("註冊成功");
          await finishAuthRedirect(router, safeNext);
        } else {
          toast.success("請至信箱完成驗證後再登入");
          router.push(`/login?next=${encodeURIComponent(safeNext)}`);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        await fetch("/api/subkeeper/session", { method: "POST" }).catch(
          () => null
        );
        toast.success("登入成功");
        await finishAuthRedirect(router, safeNext);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "操作失敗";
      const map: Record<string, string> = {
        "Invalid login credentials": "Email 或密碼錯誤",
        "Email not confirmed": "Email 尚未驗證，請先至信箱點擊驗證連結",
        "User already registered": "此 Email 已註冊，請直接登入",
        "Password should be at least 6 characters": "密碼至少需要 6 碼",
        "Unable to validate email address: invalid format": "Email 格式不正確",
      };
      toast.error(map[raw] || raw);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <BrandLogo className="mb-8 justify-center" />
        <div className="rounded-2xl border border-border/80 bg-card/90 p-6 shadow-sm">
          <h1 className="font-display text-2xl font-semibold">
            {mode === "login" ? "登入拓新雲端" : "建立 NovaOS 帳號"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "login"
              ? "統一帳號入口：登入後可回到各產品站繼續使用"
              : "一組 Email／密碼適用 NovaStore、訂閱管家等產品"}
          </p>
          {mode === "signup" && signupHint ? (
            <p className="mt-3 rounded-md border border-accent/35 bg-accent/10 px-3 py-2 text-sm font-medium text-accent-foreground">
              {signupHint}
            </p>
          ) : null}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="shop_name">顯示名稱／店名</Label>
                <Input
                  id="shop_name"
                  className="h-12"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="你的品牌或工作室名稱"
                  required
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email（登入／續費通知）</Label>
              <Input
                id="email"
                type="email"
                className="h-12"
                autoComplete="email"
                inputMode="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              {mode === "signup" ? (
                <p className="text-xs text-muted-foreground">
                  此 Email 同時用於登入與訂閱／到期通知。
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密碼</Label>
              <Input
                id="password"
                type="password"
                className="h-12"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 碼"
              />
            </div>
            {mode === "signup" ? (
              <p className="text-xs text-muted-foreground">
                註冊即表示您同意我們的{" "}
                <Link href="/terms" className="text-primary underline-offset-2 hover:underline">
                  服務條款
                </Link>
                、{" "}
                <Link href="/privacy" className="text-primary underline-offset-2 hover:underline">
                  隱私權政策
                </Link>
                與{" "}
                <Link href="/legal" className="text-primary underline-offset-2 hover:underline">
                  相關法律文件
                </Link>
                。
              </p>
            ) : null}
            <Button
              type="submit"
              className="h-12 w-full gap-2 text-base"
              disabled={loading || oauthLoading}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "login" ? "登入" : "建立帳號"}
            </Button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">或</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-12 w-full gap-2 text-base"
            disabled={loading || oauthLoading}
            onClick={() => void onGoogleOAuth()}
          >
            {oauthLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <GoogleMark />
            )}
            使用 Google 繼續
          </Button>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {mode === "login" ? (
              <>
                還沒有帳號？{" "}
                <Link href={otherAuthHref} className="font-medium text-primary">
                  免費註冊
                </Link>
              </>
            ) : (
              <>
                已有帳號？{" "}
                <Link href={otherAuthHref} className="font-medium text-primary">
                  登入
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

function GoogleMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="h-4 w-4"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 3.3 14.7 2.3 12 2.3 6.9 2.3 2.8 6.4 2.8 11.5S6.9 20.7 12 20.7c6.9 0 9.1-4.8 9.1-7.3 0-.5 0-.9-.1-1.2H12z"
      />
    </svg>
  );
}
