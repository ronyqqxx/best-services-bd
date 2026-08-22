import Link from "next/link";

export function DashNav({ role }: { role: string }) {
  const items = [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/listings", label: "Listings" },
    { href: "/dashboard/ocr", label: "OCR PDFs" },
    { href: "/dashboard/bulk", label: "Bulk publish" },
    { href: "/dashboard/billing", label: "Billing" },
    { href: "/dashboard/profile", label: "Profile" },
  ];
  return (
    <aside className="w-full shrink-0 md:w-52">
      <nav className="flex gap-2 overflow-x-auto md:flex-col">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap rounded-xl px-3 py-2 text-sm text-muted hover:bg-white hover:text-ink"
          >
            {item.label}
          </Link>
        ))}
        {role === "ADMIN" && (
          <Link href="/admin" className="rounded-xl px-3 py-2 text-sm font-medium text-green">
            Admin panel
          </Link>
        )}
      </nav>
    </aside>
  );
}

export function AdminNav() {
  const items = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/listings", label: "Moderation" },
    { href: "/admin/users", label: "Users" },
    { href: "/admin/payments", label: "Payments" },
    { href: "/admin/plans", label: "Plans" },
  ];
  return (
    <aside className="w-full shrink-0 md:w-52">
      <nav className="flex gap-2 overflow-x-auto md:flex-col">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap rounded-xl px-3 py-2 text-sm text-muted hover:bg-white hover:text-ink"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

export function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-line bg-card p-5">{children}</div>;
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-line bg-white px-3 py-2 outline-none focus:border-green";
export const btnClass =
  "inline-flex items-center justify-center rounded-full bg-green px-4 py-2 text-sm font-medium text-white hover:bg-green-dark disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center rounded-full border border-line px-4 py-2 text-sm hover:bg-white";
