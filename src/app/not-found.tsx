import Link from "next/link";
import { buttonStyles } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-900">Not found</h1>
      <p className="mt-1 text-sm text-slate-500">That record doesn&apos;t exist or was deleted.</p>
      <Link href="/" className={buttonStyles.secondary + " mt-6"}>Back to applications</Link>
    </div>
  );
}
