import { LogOut, TriangleAlert } from "lucide-react";
import { signOut } from "@/auth";
import { requireUser } from "@/lib/session";
import { appName } from "@/lib/config";
import { ROLE_LABELS } from "@/lib/roles";
import { MobileNav, Sidebar } from "@/components/Sidebar";
import { Badge } from "@/components/ui";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex min-h-screen">
      <Sidebar appName={appName()} isAdmin={user.perms.canAdmin} />
      <div className="flex min-w-0 flex-1 flex-col">
        {user.isDevLogin && (
          <div className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-1.5 text-xs font-medium text-amber-900">
            <TriangleAlert className="size-3.5" /> Developer login is enabled. Turn off AUTH_DEV_LOGIN before going live.
          </div>
        )}
        <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="text-sm font-semibold text-slate-900 lg:hidden">{appName()}</div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium text-slate-900">{user.name}</div>
              <div className="flex justify-end gap-1">
                {user.roles.map((r) => (
                  <Badge key={r} tone={r === "SECURITY" || r === "ADMIN" ? "violet" : "slate"}>{ROLE_LABELS[r]}</Badge>
                ))}
              </div>
            </div>
            <div className="flex size-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">{initials}</div>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/signin" });
              }}
            >
              <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Sign out" aria-label="Sign out">
                <LogOut className="size-4.5" />
              </button>
            </form>
          </div>
        </header>
        <MobileNav isAdmin={user.perms.canAdmin} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
