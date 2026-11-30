import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { ShieldCheck, ArrowRight, Info } from "lucide-react";
import { isClerkConfigured } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SignInPage() {
  const clerkEnabled = isClerkConfigured();

  if (clerkEnabled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Document Quality Guardian
            </h1>
            <p className="text-xs text-slate-500">
              Verify before you submit, not after you get rejected.
            </p>
          </div>
        </div>
        <SignIn />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Development Mode Active</CardTitle>
          <CardDescription>
            Clerk authentication keys are not configured in this environment.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold">
              <Info className="h-4 w-4 shrink-0" />
              <span>How to enable Clerk Auth</span>
            </div>
            <p>
              Set <code className="rounded bg-amber-100 px-1 py-0.5">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5">CLERK_SECRET_KEY</code> in{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5">frontend/.env.local</code>.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Button asChild className="w-full">
              <Link href="/">
                Continue to Dashboard (Dev Mode)
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/onboarding">Go to Document Upload</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

