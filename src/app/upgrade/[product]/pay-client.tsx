"use client";

import { useEffect, useState } from "react";
import type { SatelliteProductId } from "@/lib/satellite-billing";

export function SatellitePayClient({
  product,
  plan,
  returnUrl,
}: {
  product: SatelliteProductId;
  plan: string;
  returnUrl: string;
}) {
  const [message, setMessage] = useState("正在前往綠界付款…");

  useEffect(() => {
    let cancelled = false;

    async function start() {
      const res = await fetch("/api/satellite-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product,
          plan: plan || undefined,
          returnUrl: returnUrl || undefined,
        }),
      });
      const contentType = res.headers.get("content-type") || "";

      if (res.status === 401) {
        const next = `/upgrade/${product}?plan=${encodeURIComponent(plan || "")}${
          returnUrl ? `&next=${encodeURIComponent(returnUrl)}` : ""
        }`;
        window.location.replace(`/login?next=${encodeURIComponent(next)}`);
        return;
      }

      if (res.status === 409) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!cancelled) {
          setMessage(data.error || "您的方案已包含全部功能，無需再升級。");
        }
        return;
      }

      if (!res.ok || contentType.includes("application/json")) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!cancelled) {
          setMessage(data.error || "無法建立付款訂單，請稍後再試。");
        }
        return;
      }

      const html = await res.text();
      const doc = document.open("text/html", "replace");
      doc.write(html);
      doc.close();
    }

    void start().catch(() => {
      if (!cancelled) setMessage("無法連線結帳服務，請稍後再試。");
    });

    return () => {
      cancelled = true;
    };
  }, [product, plan, returnUrl]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4">
      <p className="text-center text-sm text-slate-600">{message}</p>
    </main>
  );
}
