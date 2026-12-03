import type { Metadata } from "next";
import { DesignSystemShowcase } from "@/components/design-system/design-system-showcase";

export const metadata: Metadata = {
  title: "Design System — ACME Pay",
  description: "ACME Pay Soft Bento component library and form primitives.",
};

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
