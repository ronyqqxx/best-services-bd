"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Me = { user: { name: string | null; role: string; phone: string } } | null;

export function Header() {
  const path = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(setMe)
      .catch(() => setMe(null));
  }, [path]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMe(null);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-[#f7f1e6]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-green text-sm font-bold text-white">
            BS
          </span>
          <span className="leading-tight">
            <span className="display block text-lg">Best Services BD</span>
            <span className="text-xs text-muted">AI-powered local services</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm md:flex">
          <Link href="/services" className={nav(path, "/services")}>
            Browse
          </Link>
          <Link href="/pricing" className={nav(path, "/pricing")}>
            Pricing
          </Link>
          {me?.user ? (
            <>
              <Link href="/dashboard" className={nav(path, "/dashboard")}>
                Dashboard
              </Link>
              {me.user.role === "ADMIN" && (
                <Link href="/admin" className={nav(path, "/admin")}>
                  Admin
                </Link>
              )}
              <button onClick={logout} className="text-muted hover:text-ink">
                Log out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-green px-4 py-2 font-medium text-white hover:bg-green-dark"
            >
              OTP login
            </Link>
          )}
        </nav>
        <Link href="/login" className="rounded-full bg-green px-3 py-1.5 text-sm text-white md:hidden">
          Login
        </Link>
      </div>
    </header>
  );
}

function nav(path: string, href: string) {
  return path.startsWith(href) ? "font-semibold text-green" : "text-muted hover:text-ink";
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-[#efe6d4]">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted md:flex-row md:justify-between">
        <p>© {new Date().getFullYear()} Best Services BD · Dhaka, Bangladesh</p>
        <p>OTP login · bKash / Nagad sandbox · OCR catalogs · Bulk publish</p>
      </div>
    </footer>
  );
}
