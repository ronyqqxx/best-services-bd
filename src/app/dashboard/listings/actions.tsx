"use client";

import { useRouter } from "next/navigation";
import { btnGhost } from "@/components/ui";

export function ListingActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  async function patch(body: object) {
    await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    router.refresh();
  }
  return (
    <div className="flex gap-2">
      {status !== "PENDING" && (
        <button className={btnGhost} onClick={() => patch({ status: "PENDING" })}>
          Submit
        </button>
      )}
      <button className={btnGhost} onClick={() => patch({ status: "ARCHIVED" })}>
        Archive
      </button>
    </div>
  );
}
