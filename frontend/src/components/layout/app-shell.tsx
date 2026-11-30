"use client";

import React, { useState } from "react";
import Link from "next/link";
import { RedirectToSignIn, useAuth } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  LayoutDashboard,
  UploadCloud,
  FileText,
  GitCompare,
  ClipboardCheck,
  Sliders,
  Menu,
  X,
  AlertTriangle,
  UserCheck,
} from "lucide-react";
import { cn, isMockModeEnabled } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section: "customer" | "admin";
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    section: "customer",
  },
  {
    label: "Upload & Verify",
    href: "/onboarding",
    icon: UploadCloud,
    section: "customer",
  },
  {
    label: "Document History",
    href: "/documents",
    icon: FileText,
    section: "customer",
  },
  {
    label: "Consistency Check",
    href: "/consistency",
    icon: GitCompare,
    section: "customer",
  },
  {
    label: "Review Queue",
    href: "/admin/review-queue",
    icon: ClipboardCheck,
    section: "admin",
  },
  {
    label: "Verification Rules",
    href: "/admin/rules",
    icon: Sliders,
    section: "admin",
  },
];

interface AppShellProps {
  children: React.ReactNode;
  clerkEnabled: boolean;
  userSlot?: React.ReactNode;
}

function RequireSession({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, sessionId } = useAuth();
  if (!isLoaded) return null;
  return isSignedIn ? <React.Fragment key={sessionId}>{children}</React.Fragment> : <RedirectToSignIn />;
}

export function AppShell({ children, clerkEnabled, userSlot }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mockMode = isMockModeEnabled();

  const isAuthPage =
    pathname?.startsWith("/sign-in") || pathname?.startsWith("/sign-up");

  if (isAuthPage) {
    return <div className="min-h-screen bg-slate-50">{children}</div>;
  }

  const customerItems = NAV_ITEMS.filter((i) => i.section === "customer");
  const adminItems = NAV_ITEMS.filter((i) => i.section === "admin");

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Customer Onboarding
        </p>
        <nav className="flex flex-col gap-1" aria-label="Customer navigation">
          {customerItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-indigo-600" : "text-slate-400"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div>
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Operations &amp; Admin
        </p>
        <nav className="flex flex-col gap-1" aria-label="Admin navigation">
          {adminItems.map((item) => {
            const active = pathname?.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-indigo-600" : "text-slate-400"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );

  const shell = (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              Quality Guardian
            </p>
            <p className="truncate text-[11px] text-slate-500">
              Pre-Submission KYC
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">
          {renderNavLinks()}
        </div>

        <div className="border-t border-slate-200 p-4">
          {clerkEnabled ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">
                Authenticated
              </span>
              {userSlot}
            </div>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Development Mode</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-700">
                Clerk keys not configured. Running with local dev session.
              </p>
              <Link
                href="/sign-in"
                className="mt-2 inline-block text-[11px] font-medium text-indigo-700 hover:underline"
              >
                Auth settings →
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <span className="text-sm font-semibold text-slate-900">
                  Quality Guardian
                </span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5">
              {renderNavLinks(() => setMobileOpen(false))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
              Verify before you submit, not after you get rejected.
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {mockMode && (
              <Badge variant="warning" className="gap-1.5">
                <AlertTriangle className="h-3 w-3" />
                Mock API Mode
              </Badge>
            )}
            {!clerkEnabled && (
              <Badge variant="secondary" className="hidden sm:inline-flex">
                Dev Auth
              </Badge>
            )}
            {clerkEnabled && userSlot}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
  return clerkEnabled ? <RequireSession>{shell}</RequireSession> : shell;
}
