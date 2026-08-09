"use client";

import { usePathname } from "next/navigation";
import { ClipboardList, Dumbbell, Trophy } from "lucide-react";
import { SegmentTabs } from "@/components/mobile/segment-tabs";

const links = [
  { href: "/captain", label: "League", exact: true, icon: Trophy },
  {
    href: "/captain/practice",
    label: "Practice",
    exact: false,
    icon: Dumbbell,
  },
  {
    href: "/captain/roster",
    label: "Roster",
    exact: false,
    icon: ClipboardList,
  },
] as const;

export function CaptainNav() {
  const pathname = usePathname();

  return (
    <SegmentTabs
      aria-label="Captain sections"
      tabs={links.map((link) => ({
        href: link.href,
        label: link.label,
        icon: link.icon,
        active: link.exact
          ? pathname === link.href
          : pathname.startsWith(link.href),
      }))}
    />
  );
}
