"use client";

import clsx from "clsx";
import type { Lang, NodeType } from "@/types/flow";

/** UI strings (kept tiny and colocated for clarity). */
export const STR = {
  appName: { fa: "مسیرنما", en: "MasirNama" },
  tagline: { fa: "فلو را بنویس، مسیر را ببین.", en: "Write the flow, see the path." },
  brand: { fa: "کدنما", en: "Codnama" },
  render: { fa: "رندر", en: "Render" },
  autoRender: { fa: "رندر خودکار", en: "Auto render" },
  newFlow: { fa: "فلوی جدید", en: "New flow" },
  loadExample: { fa: "نمونه‌ها", en: "Examples" },
  save: { fa: "ذخیره", en: "Save" },
  reset: { fa: "بازنشانی", en: "Reset" },
  import: { fa: "ورود", en: "Import" },
  copyCode: { fa: "کپی کد", en: "Copy code" },
  copyShare: { fa: "کپی متن", en: "Copy text" },
  direction: { fa: "جهت", en: "Direction" },
  language: { fa: "زبان", en: "Language" },
  theme: { fa: "تم", en: "Theme" },
  fit: { fa: "تناسب", en: "Fit" },
  editor: { fa: "ویرایشگر", en: "Editor" },
  preview: { fa: "پیش‌نمایش", en: "Preview" },
  inspector: { fa: "بازرس", en: "Inspector" },
  tabs: {
    docs: { fa: "راهنما", en: "Guide" },
    validation: { fa: "اعتبارسنجی", en: "Validation" },
    node: { fa: "مرحله", en: "Step" },
    summary: { fa: "خلاصه", en: "Summary" },
    tests: { fa: "تست‌کیس‌ها", en: "Test cases" },
    exports: { fa: "خروجی‌ها", en: "Exports" },
    notes: { fa: "یادداشت تیم", en: "Team notes" },
  },
} as const;

export function t<K extends keyof typeof STR>(lang: Lang, key: K): string {
  const v = STR[key] as { fa: string; en: string };
  return v[lang];
}

/** Button primitive. */
export function Btn({
  children,
  onClick,
  active,
  variant = "ghost",
  title,
  className,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  variant?: "ghost" | "primary" | "outline" | "danger";
  title?: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[13px] font-medium transition select-none whitespace-nowrap disabled:opacity-40",
        variant === "ghost" && "text-muted hover:bg-brand-weak hover:text-ink",
        variant === "outline" && "border border-border text-muted hover:bg-brand-weak hover:text-ink",
        variant === "primary" && "bg-brand text-white hover:opacity-90",
        variant === "danger" && "text-muted hover:bg-red-500/10 hover:text-red-500",
        active && "bg-brand-weak text-brand ring-1 ring-brand/30",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Node type → CSS color var name. */
export function typeColorVar(type: NodeType): string {
  return `var(--t-${type})`;
}
