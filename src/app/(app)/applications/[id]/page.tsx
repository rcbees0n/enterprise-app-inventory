import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import clsx from "clsx";
import { ArrowLeft, Lock, Pencil } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ENTITIES } from "@/lib/entities";
import { plain } from "@/lib/serialize";
import { Badge, EnumBadge, buttonStyles } from "@/components/ui";
import { EntityDialog } from "@/components/EntityDialog";
import { DeleteButton } from "@/components/DeleteButton";
import { OverviewTab } from "./OverviewTab";
import { ContactsTab } from "./ContactsTab";
import { ContractsTab } from "./ContractsTab";
import { InstallationTab } from "./InstallationTab";
import { SecurityTab } from "./SecurityTab";
import { ActivityTab } from "./ActivityTab";
import { loadApplication } from "./data";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "contacts", label: "Contacts" },
  { key: "contracts", label: "Contract & licensing" },
  { key: "installation", label: "Installation" },
  { key: "security", label: "Security", restricted: true },
  { key: "activity", label: "Activity" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export async function generateMetadata({ params }: PageProps<"/applications/[id]">): Promise<Metadata> {
  const { id } = await params;
  const app = await prisma.application.findUnique({ where: { id }, select: { name: true } });
  return { title: app?.name ?? "Application" };
}

export default async function ApplicationPage({ params, searchParams }: PageProps<"/applications/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const requested = (typeof sp.tab === "string" ? sp.tab : "overview") as TabKey;
  const tabs = TABS.filter((t) => !("restricted" in t) || user.perms.canViewSecurity);
  const tab: TabKey = tabs.some((t) => t.key === requested) ? requested : "overview";

  const app = await loadApplication(id, user.perms.canViewSecurity);
  if (!app) notFound();

  return (
    <>
      <Link href="/" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> All applications
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xl font-semibold text-white shadow-sm">
            {app.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{app.name}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {[app.vendor ?? "Built in-house", app.version && `v${app.version}`, app.category].filter(Boolean).join(" · ")}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <EnumBadge value={app.appType} />
              <EnumBadge value={app.lifecycleStatus} />
              <Badge tone={app.criticality === "MISSION_CRITICAL" ? "red" : app.criticality === "HIGH" ? "amber" : "slate"}>
                {app.criticality === "MISSION_CRITICAL" ? "Mission critical" : `${app.criticality.charAt(0)}${app.criticality.slice(1).toLowerCase()} criticality`}
              </Badge>
              {app.isSample && <Badge>Sample data</Badge>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {user.perms.canAdmin && <DeleteButton entity="application" id={app.id} label="Delete application" compact={false} />}
          {user.perms.canEdit && (
            <EntityDialog
              title="Edit application"
              trigger={<><Pencil className="size-4" /> Edit details</>}
              triggerClassName={buttonStyles.primary}
              ctx={{ entity: "application", id: app.id }}
              fields={ENTITIES.application.fields}
              initial={plain(app)}
            />
          )}
        </div>
      </div>

      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200" aria-label="Tabs">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/applications/${app.id}?tab=${t.key}`}
            scroll={false}
            aria-current={tab === t.key ? "page" : undefined}
            className={clsx(
              "-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition",
              tab === t.key ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800",
            )}
          >
            {"restricted" in t && <Lock className="size-3.5" />}
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "overview" && <OverviewTab app={app} canViewSecurity={user.perms.canViewSecurity} />}
      {tab === "contacts" && <ContactsTab app={app} canEdit={user.perms.canEdit} />}
      {tab === "contracts" && <ContractsTab app={app} canEdit={user.perms.canEdit} />}
      {tab === "installation" && <InstallationTab app={app} canEdit={user.perms.canEdit} />}
      {tab === "security" && user.perms.canViewSecurity && <SecurityTab app={app} canEdit={user.perms.canEditSecurity} />}
      {tab === "activity" && <ActivityTab applicationId={app.id} canViewSecurity={user.perms.canViewSecurity} />}
    </>
  );
}
