"use client";

import { useEffect } from "react";

type ActionSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  hint?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export function ActionSheet({
  open,
  onClose,
  title,
  eyebrow,
  hint,
  children,
  footer,
}: ActionSheetProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="action-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="action-sheet__header">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h2 id="action-sheet-title">{title}</h2>
          {hint ? <p className="action-sheet__hint">{hint}</p> : null}
        </div>
        <div className="action-sheet__body">{children}</div>
        {footer ? (
          <div className="action-sheet__footer">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
