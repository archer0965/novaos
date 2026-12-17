import { redirect } from "next/navigation";
import { isSatelliteProductId } from "@/lib/satellite-billing";
import { SatellitePayClient } from "./pay-client";

export const dynamic = "force-dynamic";

export default async function SatellitePayPage({
  params,
  searchParams,
}: {
  params: { product: string };
  searchParams: { plan?: string; next?: string };
}) {
  const product = (params.product || "").toLowerCase();
  if (!isSatelliteProductId(product) || product === "agua") {
    redirect("/dashboard/pass");
  }

  return (
    <SatellitePayClient
      product={product}
      plan={searchParams.plan || ""}
      returnUrl={searchParams.next || ""}
    />
  );
}
