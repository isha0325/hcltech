import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { isClerkConfigured } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SignUpPage() {
  const clerkEnabled = isClerkConfigured();

  if (clerkEnabled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">
            Document Quality Guardian
          </h1>
        </div>
        <SignUp />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Sign Up (Development Mode)</CardTitle>
          <CardDescription>
            Clerk is not configured. You can use the application directly in local development mode.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/onboarding">
              Start Onboarding in Dev Mode
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

