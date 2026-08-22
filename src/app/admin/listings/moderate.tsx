"use client";

import { useRouter } from "next/navigation";
import { btnGhost } from "@/components/ui";

export function ModerateButtons({ id }: { id: string }) {
  const router = useRouter();
  async function patch(body: object) {
    await fetch("/api/admin/listings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    router.refresh();
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button className={btnGhost} onClick={() => patch({ status: "PUBLISHED" })}>
        Publish
      </button>
      <button className={btnGhost} onClick={() => patch({ status: "REJECTED" })}>
        Reject
      </button>
      <button className={btnGhost} onClick={() => patch({ featured: true })}>
        Feature
      </button>
    </div>
  );
}
