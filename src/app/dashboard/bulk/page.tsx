"use client";

import { useEffect, useState } from "react";
import { DashNav, Panel, btnClass, inputClass } from "@/components/ui";

const SAMPLE = `title,description,category,priceFrom,priceUnit,district,division,phone,tags
Generator rental,Silent 20kVA genset with operator,events,8000,day,Dhaka,Dhaka,01800000000,generator|event
Laptop repair,Board-level repair and Windows setup,it-digital,1200,visit,Dhaka,Dhaka,01800000000,laptop
`;

export default function BulkPage() {
  const [csv, setCsv] = useState(SAMPLE);
  const [role, setRole] = useState("PROVIDER");
  const [msg, setMsg] = useState("");
  const [jobs, setJobs] = useState<{ id: string; source: string; published: number; failed: number; total: number; status: string }[]>([]);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setRole(d.user.role));
    fetch("/api/bulk")
      .then((r) => r.json())
      .then((d) => setJobs(d.jobs ?? []));
  }, []);

  async function run(publish: boolean) {
    setMsg("");
    const res = await fetch("/api/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv, publish, source: "csv" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Bulk job failed");
      return;
    }
    setMsg(`Job ${data.job.id}: ${data.job.published} created, ${data.job.failed} failed`);
    setJobs((j) => [data.job, ...j]);
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <DashNav role={role} />
      <div className="flex-1 space-y-4">
        <h1 className="display text-4xl">Bulk publish</h1>
        <p className="text-sm text-muted">
          CSV columns: title, description, category, priceFrom, priceUnit, district, division, phone,
          tags. Requires Basic plan or higher. Non-admin publishes go to pending review.
        </p>
        <Panel>
          <textarea className={`${inputClass} font-mono text-xs`} rows={10} value={csv} onChange={(e) => setCsv(e.target.value)} />
          <div className="mt-3 flex gap-2">
            <button className={btnClass} onClick={() => run(false)}>
              Import as drafts
            </button>
            <button className={btnClass} onClick={() => run(true)}>
              Import & submit
            </button>
          </div>
          {msg && <p className="mt-3 text-sm">{msg}</p>}
        </Panel>
        <Panel>
          <h2 className="display text-2xl">Recent jobs</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {jobs.map((j) => (
              <li key={j.id}>
                {j.source} · {j.status} · {j.published}/{j.total} ok · {j.failed} failed
              </li>
            ))}
            {!jobs.length && <li className="text-muted">None yet</li>}
          </ul>
        </Panel>
      </div>
    </main>
  );
}
