import Image from "next/image";
import { redirect } from "next/navigation";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getSession } from "@/lib/data/session";

export const metadata = {
  title: "ตั้งรหัสผ่านใหม่ | สำนักงานออนไลน์ โรงเรียนละหานทรายรัชดาภิเษก",
};

export const dynamic = "force-dynamic";

/**
 * Opened from the reset link in the email. The link carries a one-time `token_hash` that is only
 * spent when the form is submitted, so mail scanners that open the link do not use it up.
 * Older links already signed the person in; those still work through the session.
 */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string }>;
}) {
  const { token_hash: tokenHash } = await searchParams;
  const session = tokenHash ? null : await getSession();
  if (!tokenHash && !session) redirect("/login?error=confirm");

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <main className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/logo.png"
            alt=""
            width={640}
            height={1016}
            priority
            className="h-16 w-auto"
          />
          <h1 className="font-display mt-4 text-2xl font-medium leading-tight">
            ตั้งรหัสผ่านใหม่
          </h1>
          {session && (
            <p className="mt-1 text-sm text-muted-foreground">
              {session.viewer.name}
            </p>
          )}
        </div>
        <div className="border-t border-border pt-6">
          <ResetPasswordForm tokenHash={tokenHash} />
        </div>
      </main>
    </div>
  );
}
