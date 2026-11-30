import type { Metadata } from "next";
import { ClerkLoaded, ClerkProvider, UserButton } from "@clerk/nextjs";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { isClerkConfigured } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Document Quality Guardian | Pre-Submission Verification",
  description:
    "Verify before you submit, not after you get rejected. AI-powered document classification, OpenCV quality checks, and deterministic rule validation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkEnabled = isClerkConfigured();

  const content = (
    <AppShell
      clerkEnabled={clerkEnabled}
      userSlot={clerkEnabled ? <UserButton afterSignOutUrl="/sign-in" /> : undefined}
    >
      {children}
    </AppShell>
  );

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {clerkEnabled ? <ClerkProvider><ClerkLoaded>{content}</ClerkLoaded></ClerkProvider> : content}
      </body>
    </html>
  );
}

