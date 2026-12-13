import Link from "next/link";
import { Lock } from "lucide-react";
import { buttonStyles } from "@/components/ui";

export default function AccessDenied() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="rounded-full bg-rose-50 p-4 text-rose-500"><Lock className="size-8" /></div>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">You don&apos;t have access to this page</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        Your account is signed in but hasn&apos;t been assigned a role that allows this. Ask the Enterprise Services team to add you to the right Entra ID group.
      </p>
      <div className="mt-6 flex gap-2">
        <Link href="/" className={buttonStyles.secondary}>Back to applications</Link>
        <Link href="/api/auth/signout" className={buttonStyles.ghost}>Sign out</Link>
      </div>
    </div>
  );
}
