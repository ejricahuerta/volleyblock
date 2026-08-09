"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export type SegmentTab = {
  href: string;
  label: string;
  active?: boolean;
  icon?: LucideIcon;
};

type SegmentTabsProps = {
  tabs: SegmentTab[];
  "aria-label"?: string;
};

export function SegmentTabs({
  tabs,
  "aria-label": ariaLabel = "Sections",
}: SegmentTabsProps) {
  return (
    <nav className="segment" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={tab.active ? "is-active" : undefined}
          >
            {Icon ? (
              <Icon className="segment__icon" aria-hidden strokeWidth={2.25} />
            ) : null}
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
