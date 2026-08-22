"use client";

import { useEffect, useState } from "react";
import { DashNav, Field, Panel, btnClass, inputClass } from "@/components/ui";
import { DIVISIONS } from "@/lib/bd";

export default function ProfilePage() {
  const [role, setRole] = useState("PROVIDER");
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    businessName: "",
    bio: "",
    district: "Dhaka",
    division: "Dhaka",
  });

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setRole(d.user.role);
        setForm({
          name: d.user.name ?? "",
          email: d.user.email ?? "",
          businessName: d.user.businessName ?? "",
          bio: d.user.bio ?? "",
          district: d.user.district ?? "Dhaka",
          division: d.user.division ?? "Dhaka",
        });
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/me/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setMsg(res.ok ? "Saved" : "Could not save");
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <DashNav role={role} />
      <Panel>
        <h1 className="display text-3xl">Provider profile</h1>
        <form onSubmit={save} className="mt-4 grid gap-3 md:grid-cols-2">
          <Field label="Name">
            <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Email">
            <input className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Business">
            <input className={inputClass} value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
          </Field>
          <Field label="Division">
            <select className={inputClass} value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })}>
              {DIVISIONS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Field>
          <Field label="District">
            <input className={inputClass} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Bio">
              <textarea className={inputClass} rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </Field>
          </div>
          <button className={btnClass}>Save</button>
          {msg && <p className="text-sm text-muted">{msg}</p>}
        </form>
      </Panel>
    </main>
  );
}
