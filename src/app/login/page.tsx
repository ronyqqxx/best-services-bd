"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { btnClass, Field, inputClass } from "@/components/ui";

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next") || "/dashboard";
  const [phone, setPhone] = useState("01800000000");
  const [code, setCode] = useState("");
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/otp/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not send OTP");
      return;
    }
    setDemoOtp(data.demoOtp ?? null);
    if (data.demoOtp) setCode(data.demoOtp);
    setStep("otp");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Verification failed");
      return;
    }
    router.push(data.user?.role === "ADMIN" && next === "/dashboard" ? "/admin" : next);
    router.refresh();
  }

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="display text-4xl">Login with OTP</h1>
      <p className="mt-2 text-sm text-muted">
        Use any BD mobile. Demo accounts: 01700000000 (admin), 01800000000 (provider), 01900000000.
      </p>
      {step === "phone" ? (
        <form onSubmit={requestOtp} className="mt-8 space-y-4 rounded-2xl border border-line bg-card p-5">
          <Field label="Mobile number">
            <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button className={btnClass} disabled={busy}>
            {busy ? "Sending…" : "Send OTP"}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-8 space-y-4 rounded-2xl border border-line bg-card p-5">
          {demoOtp && (
            <p className="rounded-xl bg-green/10 px-3 py-2 text-sm">
              Demo OTP: <strong>{demoOtp}</strong>
            </p>
          )}
          <Field label="6-digit code">
            <input className={inputClass} value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} />
          </Field>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button className={btnClass} disabled={busy}>
            {busy ? "Checking…" : "Verify & enter"}
          </button>
        </form>
      )}
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
