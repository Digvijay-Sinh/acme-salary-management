"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "cn";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Banknote,
  History,
  LayoutDashboard,
  LogOut,
  Search,
  SlidersHorizontal,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/employees", label: "Employees", icon: Users },
  { href: "/pay-bands", label: "Pay bands", icon: SlidersHorizontal },
  { href: "/audit-trail", label: "Audit trail", icon: History },
];

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getInitials(fullName?: string | null): string {
  if (!fullName) {
    return "HR";
  }

  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "HR";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const quickSearchSchema = z.object({
  query: z.string(),
});

type QuickSearchValues = z.infer<typeof quickSearchSchema>;

export function ProtectedShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { register, handleSubmit } = useForm<QuickSearchValues>({
    resolver: zodResolver(quickSearchSchema),
    defaultValues: { query: "" },
  });

  function handleSearchSubmit({ query }: QuickSearchValues) {
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/employees?search=${encodeURIComponent(trimmed)}`);
      return;
    }
    router.push("/employees");
  }

  const initials = getInitials(user?.fullName);

  return (
    <div className="min-h-screen bg-bg text-text">
      <div className="min-h-screen flex flex-col max-w-shell mx-auto px-unit-4 md:px-unit-6 py-unit-5 gap-unit-5">
        <header className="bento-card-surface px-unit-5 py-unit-3 flex flex-wrap items-center justify-between gap-unit-4">
          <div className="flex items-center gap-unit-6 flex-wrap">
            <Link
              href="/dashboard"
              className="flex items-center gap-unit-3 rounded-control bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2 shrink-0"
            >
              <span
                aria-hidden="true"
                className="size-9 rounded-control bg-orange text-on-accent flex items-center justify-center shrink-0"
              >
                <Banknote className="size-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-medium text-text">ACME Pay</span>
                <span className="fs-2xs text-text-2">Reporting in USD</span>
              </span>
            </Link>

            <nav
              aria-label="Primary"
              className="flex items-center gap-unit-1 flex-wrap"
            >
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = isRouteActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-unit-2 px-unit-3 py-unit-2 rounded-pill text-xs font-medium whitespace-nowrap bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2",
                      active
                        ? "bg-yellow text-on-yellow"
                        : "text-text-2 hover:bg-surface-2 hover:text-text"
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-unit-3 flex-wrap">
            <form
              role="search"
              onSubmit={handleSubmit(handleSearchSubmit)}
              className="relative flex items-center min-w-0"
            >
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-unit-3 size-4 text-text-3"
              />
              <Input
                type="search"
                aria-label="Search employees"
                placeholder="Search employees..."
                {...register("query")}
                className="w-48 sm:w-56 pl-unit-8"
              />
            </form>

            <ThemeToggle />

            <Link
              href="/employees?action=add"
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              <UserPlus aria-hidden="true" />
              <span>Add employee</span>
            </Link>

            <div
              className="hidden sm:flex items-center gap-unit-2 pl-unit-2 border-l border-border-subtle"
              title={user?.email ?? undefined}
            >
              <span
                aria-hidden="true"
                className="size-8 rounded-pill bg-purple/14 text-purple flex items-center justify-center text-xs font-medium shrink-0"
              >
                {initials}
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-medium text-text max-w-32 truncate">
                  {user?.fullName ?? "HR Manager"}
                </span>
                <span className="fs-2xs text-text-2">HR Manager</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Sign out"
              onClick={() => void logout()}
            >
              <LogOut aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 flex flex-col gap-unit-4">{children}</main>
      </div>
    </div>
  );
}
