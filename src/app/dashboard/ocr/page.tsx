"use client";

import { useEffect, useState } from "react";
import { DashNav, Panel, btnClass, btnGhost } from "@/components/ui";

type Job = {
  id: string;
  filename: string;
  status: string;
  pageCount: number;
  extractedText: string;
  parsed: { title: string; description: string }[];
  error?: string | null;
};

export default function OcrPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [role, setRole] = useState("PROVIDER");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function load() {
    fetch("/api/ocr")
      .then((r) => r.json())
      .then((d) => setJobs(d.jobs ?? []));
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setRole(d.user.role));
  }
  useEffect(() => {
    load();
  }, []);

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = new FormData(e.currentTarget).get("file");
    if (!(file instanceof File) || !file.size) return;
    setBusy(true);
    setMsg("");
    const fd = new FormData();
    fd.set("file", file);
    const res = await fetch("/api/ocr", { method: "POST", body: fd });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error || "OCR failed");
      return;
    }
    setMsg(`Extracted ${data.job.parsed?.length ?? 0} listing draft(s) from ${data.job.pageCount} page(s).`);
    load();
  }

  async function publish(ocrJobId: string) {
    const res = await fetch("/api/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ocrJobId, publish: true, source: "ocr" }),
    });
    const data = await res.json();
    setMsg(res.ok ? `Published ${data.job.published}, failed ${data.job.failed}` : data.error);
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <DashNav role={role} />
      <div className="flex-1 space-y-4">
        <h1 className="display text-4xl">OCR PDF processing</h1>
        <p className="text-sm text-muted">
          Upload a service catalog PDF (or CSV/TXT). Structured blocks separated by <code>---</code>{" "}
          become listing drafts. Then bulk-publish them for review.
        </p>
        <Panel>
          <form onSubmit={upload} className="flex flex-wrap items-end gap-3">
            <input type="file" name="file" accept=".pdf,.csv,.txt,.json" />
            <button className={btnClass} disabled={busy}>
              {busy ? "Reading…" : "Extract"}
            </button>
          </form>
          {msg && <p className="mt-3 text-sm">{msg}</p>}
        </Panel>
        {jobs.map((job) => (
          <Panel key={job.id}>
            <div className="flex justify-between gap-3">
              <div>
                <h2 className="font-medium">{job.filename}</h2>
                <p className="text-sm text-muted">
                  {job.status} · {job.pageCount} pages · {job.parsed?.length ?? 0} drafts
                </p>
              </div>
              {job.status === "COMPLETED" && (
                <button className={btnGhost} onClick={() => publish(job.id)}>
                  Bulk publish drafts
                </button>
              )}
            </div>
            {job.error && <p className="mt-2 text-sm text-red-700">{job.error}</p>}
            {job.parsed?.length > 0 && (
              <ul className="mt-3 list-disc pl-5 text-sm">
                {job.parsed.slice(0, 8).map((d, i) => (
                  <li key={i}>{d.title}</li>
                ))}
              </ul>
            )}
            {job.extractedText && (
              <pre className="mt-3 max-h-40 overflow-auto rounded-xl bg-[#f4efe4] p-3 text-xs">
                {job.extractedText.slice(0, 1200)}
              </pre>
            )}
          </Panel>
        ))}
      </div>
    </main>
  );
}
