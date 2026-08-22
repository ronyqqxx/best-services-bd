"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatBdt } from "@/lib/bd";
import { PAYMENT_METHODS } from "@/lib/payments-client";
import { btnClass, btnGhost } from "@/components/ui";

type Plan = {
  id: string;
  slug: string;
  name: string;
  priceBdt: number;
  highlight: boolean;
  features: string[];
};

export default function PricingPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [method, setMethod] = useState("MOCK");
  const [months, setMonths] = useState(1);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => setPlans(d.plans ?? []));
  }, []);

  async function buy(slug: string) {
    setMsg("");
    const checkout = await fetch("/api/payments/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planSlug: slug, method, months }),
    });
    const data = await checkout.json();
    if (!checkout.ok) {
      setMsg(data.error || "Login required to subscribe");
      if (checkout.status === 401) {
        router.push("/login?next=/pricing");
      }
      return;
    }
    const done = await fetch("/api/payments/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId: data.payment.id }),
    });
    const paid = await done.json();
    if (!done.ok) {
      setMsg(paid.error || "Payment failed");
      return;
    }
    setMsg(`Activated ${slug} via ${method}.`);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="display text-4xl">Pricing tiers</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Quotas cover live listings, featured slots, OCR pages, and bulk publish rows. Sandbox wallets
        settle instantly after you confirm.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {PAYMENT_METHODS.map((m) => (
          <button
            key={m.id}
            onClick={() => setMethod(m.id)}
            className={`rounded-full border px-3 py-1.5 text-sm ${method === m.id ? "border-green bg-green text-white" : "border-line bg-white"}`}
          >
            {m.label}
          </button>
        ))}
        <button className={btnGhost} onClick={() => setMonths(months === 1 ? 12 : 1)}>
          {months === 12 ? "Yearly (2 months free)" : "Monthly"}
        </button>
      </div>
      {msg && <p className="mt-4 text-sm text-green">{msg}</p>}
      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className={`flex flex-col rounded-2xl border p-5 ${plan.highlight ? "border-green bg-card shadow-lg" : "border-line bg-card"}`}
          >
            <h2 className="display text-2xl">{plan.name}</h2>
            <p className="mt-1 text-3xl font-semibold">
              {plan.priceBdt === 0 ? "Free" : formatBdt(plan.priceBdt * (months === 12 ? 10 : 1))}
              {plan.priceBdt > 0 && <span className="text-sm font-normal text-muted">/{months === 12 ? "yr" : "mo"}</span>}
            </p>
            <ul className="mt-4 flex-1 space-y-1 text-sm text-muted">
              {plan.features.map((f) => (
                <li key={f}>· {f}</li>
              ))}
            </ul>
            {plan.priceBdt > 0 ? (
              <button className={`${btnClass} mt-5`} onClick={() => buy(plan.slug)}>
                Pay with {method}
              </button>
            ) : (
              <p className="mt-5 text-sm text-muted">Default on signup</p>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
