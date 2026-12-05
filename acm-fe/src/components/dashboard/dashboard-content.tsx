"use client";

import { LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { BentoCard, InnerPanel } from "@/components/shared/bento-card";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function DashboardContent() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen max-w-7xl mx-auto px-unit-4 md:px-unit-6 py-unit-6 flex flex-col gap-unit-5">
      <header className="flex items-center justify-between gap-unit-4">
        <div className="flex flex-col gap-unit-1">
          <h1 className="text-lg font-medium text-text">
            Compensation Dashboard
          </h1>
          <p className="text-xs text-text-2">
            Signed in as {user?.fullName} ({user?.email})
          </p>
        </div>
        <div className="flex items-center gap-unit-3">
          <Badge variant="success">
            <ShieldCheck aria-hidden="true" />
            <span>HR Session Active</span>
          </Badge>
          <ThemeToggle />
          <Button variant="outline" size="sm" onClick={() => void logout()}>
            <LogOut className="size-4" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </header>

      <BentoCard
        title="Welcome to ACME Pay"
        description="Your HR Manager session is active. Compensation analytics and employee modules will appear here."
      >
        <InnerPanel className="text-sm text-text-2">
          Authenticated HR account: <strong className="text-text">{user?.email}</strong>
        </InnerPanel>
      </BentoCard>
    </div>
  );
}
