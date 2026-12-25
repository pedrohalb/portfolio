import type { ReactNode } from "react";

interface SectionHeadingProps {
  title: string;
  subtitle?: ReactNode;
  align?: "center" | "left";
}

const SectionHeading = ({ title, subtitle, align = "center" }: SectionHeadingProps) => (
  <div className={`on-space mb-8 ${align === "center" ? "text-center" : ""}`}>
    <h2 className="text-2xl font-bold">{title}</h2>
    {subtitle && <div className="mt-2 text-foreground/70">{subtitle}</div>}
  </div>
);

export default SectionHeading;
