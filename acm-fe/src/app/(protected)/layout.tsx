import { AuthGuard } from "@/components/providers/auth-provider";
import { ProtectedShell } from "@/components/layout/protected-shell";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <ProtectedShell>{children}</ProtectedShell>
    </AuthGuard>
  );
}
