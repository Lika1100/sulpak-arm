import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  padding?: "none" | "sm" | "md";
};

export function Card({ children, className = "", padding = "md", ...rest }: CardProps) {
  const paddingClass = padding === "none" ? "" : padding === "sm" ? "p-3.5" : "p-5";
  return (
    <div
      className={`rounded-lg border border-hairline bg-card shadow-[var(--shadow-sm)] ${paddingClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h3 className="text-[13.5px] font-semibold text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[12px] text-ink-secondary">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
