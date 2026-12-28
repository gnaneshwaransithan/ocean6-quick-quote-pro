import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { loadPricingConfigFromDb } from "@/lib/pricing-loader";
import { QuoteBuilder } from "@/components/quotes/QuoteBuilder";

export const dynamic = "force-dynamic";

export default async function NewQuotePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const config = await loadPricingConfigFromDb();

  return (
    <QuoteBuilder
      pricingConfig={config}
      userRole={session.role}
      userName={session.name}
    />
  );
}
