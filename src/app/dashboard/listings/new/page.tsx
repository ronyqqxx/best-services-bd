"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DashNav, Field, Panel, btnClass, inputClass } from "@/components/ui";
import { DIVISIONS } from "@/lib/bd";

export default function NewListingPage() {
  const router = useRouter();
  const [cats, setCats] = useState<{ slug: string; name: string }[]>([]);
  const [error, setError] = useState("");
  const [me, setMe] = useState<{ user: { role: string } } | null>(null);

  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => setCats(d.categories ?? []));
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(setMe);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: fd.get("title"),
        description: fd.get("description"),
        categorySlug: fd.get("categorySlug"),
        priceFrom: Number(fd.get("priceFrom") || 0) || null,
        priceUnit: fd.get("priceUnit"),
        district: fd.get("district"),
        division: fd.get("division"),
        tags: String(fd.get("tags") || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        featured: fd.get("featured") === "on",
        status: "PENDING",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not create");
      return;
    }
    router.push("/dashboard/listings");
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row">
      <DashNav role={me?.user.role || "PROVIDER"} />
      <Panel>
        <h1 className="display text-3xl">New listing</h1>
        <form onSubmit={onSubmit} className="mt-4 grid gap-3 md:grid-cols-2">
          <Field label="Title">
            <input name="title" required className={inputClass} />
          </Field>
          <Field label="Category">
            <select name="categorySlug" className={inputClass}>
              {cats.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Price (BDT)">
            <input name="priceFrom" type="number" className={inputClass} />
          </Field>
          <Field label="Unit">
            <input name="priceUnit" defaultValue="visit" className={inputClass} />
          </Field>
          <Field label="Division">
            <select name="division" className={inputClass} defaultValue="Dhaka">
              {DIVISIONS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Field>
          <Field label="District">
            <input name="district" defaultValue="Dhaka" className={inputClass} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Description">
              <textarea name="description" required rows={5} className={inputClass} />
            </Field>
          </div>
          <Field label="Tags (comma)">
            <input name="tags" className={inputClass} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="featured" /> Featured (if quota allows)
          </label>
          {error && <p className="md:col-span-2 text-sm text-red-700">{error}</p>}
          <button className={btnClass}>Create & submit</button>
        </form>
      </Panel>
    </main>
  );
}
