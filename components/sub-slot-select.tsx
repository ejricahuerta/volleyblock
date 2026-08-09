"use client";

import { useTransition } from "react";
import { setSubIn } from "@/app/actions/availability";

type SubOption = {
  id: string;
  name: string;
};

type SubSlotSelectProps = {
  eventId: string;
  selectedSubId: string | null;
  subs: SubOption[];
};

export function SubSlotSelect({
  eventId,
  selectedSubId,
  subs,
}: SubSlotSelectProps) {
  const [pending, startTransition] = useTransition();

  return (
    <select
      disabled={pending}
      value={selectedSubId ?? ""}
      onChange={(event) => {
        const value = event.target.value || null;
        startTransition(async () => {
          await setSubIn(eventId, value);
        });
      }}
      aria-label="Slot a sub"
      style={{
        minWidth: 140,
        padding: "8px 10px",
        border: "1px solid var(--border-input)",
        borderRadius: "var(--r-sm)",
        background: "var(--white)",
      }}
    >
      <option value="">No sub</option>
      {subs.map((sub) => (
        <option key={sub.id} value={sub.id}>
          {sub.name}
        </option>
      ))}
    </select>
  );
}
