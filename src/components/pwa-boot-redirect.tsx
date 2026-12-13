"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function isStandaloneApp(): boolean {
  if (typeof window === "undefined") return false;
  const displayStandalone = window.matchMedia(
    "(display-mode: standalone)"
  ).matches;
  const iosStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone
  );
  return displayStandalone || iosStandalone;
}

/**
 * Backup for older home-screen installs that still launch on "/":
 * if a cookie session exists (especially in standalone), jump to dashboard
 * without requiring a tap on 登入.
 */
export function PwaBootRedirect() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (cancelled || !session) return;

        // Only auto-jump for installed standalone PWA launches so browser users
        // (including admins) can visit the public homepage "/" without getting trapped.
        if (isStandaloneApp() && window.location.pathname === "/") {
          router.replace("/dashboard");
        }
      } catch {
        /* missing local Supabase env — skip boot redirect */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return null;
}
