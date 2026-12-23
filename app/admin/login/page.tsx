import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm, SignInFormFallback } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Staff sign in" };

export default function StaffSignInPage() {
  return (
    <AuthCard
      title="Staff sign in"
      description="For practice staff. Clients sign in from the client page."
      suffix="Staff"
      footer={
        <Link href="/login" className="font-medium text-accent hover:text-accent-hover hover:underline">
          Client sign in
        </Link>
      }
    >
      <Suspense fallback={<SignInFormFallback />}>
        <SignInForm role="admin" />
      </Suspense>
    </AuthCard>
  );
}
