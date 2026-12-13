import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck, TriangleAlert } from "lucide-react";
import { signIn } from "@/auth";
import { getCurrentUser } from "@/lib/session";
import { appName, devLoginEnabled, entraConfigured } from "@/lib/config";
import { ROLES, ROLE_LABELS } from "@/lib/roles";
import { buttonStyles } from "@/components/ui";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  NotProvisioned: "Your account hasn't been granted access to this application. Ask the Enterprise Services team to add you to the right Entra group.",
  Deactivated: "Your access to this application has been removed.",
  AccessDenied: "Sign-in was denied.",
  Configuration: "Sign-in is not configured correctly. Contact the administrator.",
  CredentialsSignin: "Developer sign-in failed. Check the email and role.",
};

function MicrosoftLogo() {
  return (
    <svg viewBox="0 0 21 21" className="size-4" aria-hidden>
      <rect x="1" y="1" width="9" height="9" fill="#f25022" /><rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" /><rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  if (await getCurrentUser()) redirect("/");
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? ERRORS[sp.error] ?? ERRORS.AccessDenied : null;
  const entra = entraConfigured();
  const dev = devLoginEnabled();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30"><ShieldCheck className="size-7" /></div>
          <h1 className="mt-4 text-2xl font-semibold text-white">{appName()}</h1>
          <p className="mt-1 text-sm text-slate-400">Enterprise Services · Information Technology</p>
        </div>
        <div className="rounded-2xl bg-white p-8 shadow-2xl">
          {error && <div role="alert" className="mb-5 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{error}</div>}
          {entra && (
            <form action={async () => { "use server"; await signIn("microsoft-entra-id", { redirectTo: "/" }); }}>
              <button className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50">
                <MicrosoftLogo /> Sign in with Microsoft
              </button>
            </form>
          )}
          {!entra && !dev && (
            <p className="text-sm text-slate-600">No sign-in method is configured. Set the <code>AUTH_MICROSOFT_ENTRA_ID_*</code> variables (see the deployment guide).</p>
          )}
          {dev && (
            <div className={entra ? "mt-6 border-t border-slate-100 pt-6" : undefined}>
              <div className="mb-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800"><TriangleAlert className="size-3.5" /> Developer login: for local testing and demos only.</div>
              <form
                className="space-y-3"
                action={async (fd: FormData) => {
                  "use server";
                  await signIn("dev", { name: fd.get("name"), email: fd.get("email"), role: fd.get("role"), redirectTo: "/" });
                }}
              >
                <input name="name" defaultValue="Demo User" className="block w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600" placeholder="Name" />
                <input name="email" type="email" required defaultValue="demo.user@example.com" className="block w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600" placeholder="Email" />
                <select name="role" defaultValue="ADMIN" className="block w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600">
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
                <button className={buttonStyles.primary + " w-full"}>Continue as selected role</button>
              </form>
            </div>
          )}
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">Authorized use only. Activity is logged.</p>
      </div>
    </div>
  );
}
