import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm, SignInFormFallback } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function ClientSignInPage() {
  return (
    <AuthCard
      title="Sign in"
      description="Access your documents and approvals."
      footer={
        <>
          <p>New client? Use the link in your invitation email to set up your account.</p>
          <p className="mt-2">
            <Link href="/admin/login" className="font-medium text-accent hover:text-accent-hover hover:underline">
              Staff sign in
            </Link>
          </p>
        </>
      }
    >
      <Suspense fallback={<SignInFormFallback />}>
        <SignInForm role="client" />
      </Suspense>
    </AuthCard>
  );
}
