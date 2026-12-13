import type { Metadata } from "next";
import { Database, FlaskConical, TriangleAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { ClearAll, SampleButtons } from "./DataActions";

export const metadata: Metadata = { title: "Data management" };

export default async function DataPage() {
  await requirePermission("canAdmin");
  const [total, sample] = await Promise.all([prisma.application.count(), prisma.application.count({ where: { isSample: true } })]);
  return (
    <>
      <PageHeader title="Data management" description="Swap the sample data for your real inventory." />
      <div className="space-y-6">
        <Card>
          <CardHeader icon={<Database className="size-5" />} title="Current data" />
          <div className="grid grid-cols-2 gap-4 p-5 text-sm sm:grid-cols-3">
            <div><div className="text-slate-500">Applications</div><div className="text-2xl font-semibold">{total}</div></div>
            <div><div className="text-slate-500">Sample applications</div><div className="text-2xl font-semibold">{sample}</div></div>
            <div><div className="text-slate-500">Your applications</div><div className="text-2xl font-semibold">{total - sample}</div></div>
          </div>
        </Card>
        <Card>
          <CardHeader icon={<FlaskConical className="size-5" />} title="Sample data" description="Sample applications are flagged, so removing them never touches records you entered or imported." />
          <div className="p-5"><SampleButtons sampleCount={sample} /></div>
        </Card>
        <Card className="border-rose-200">
          <CardHeader icon={<TriangleAlert className="size-5 text-rose-500" />} title="Delete all applications" description="Removes every application and all related contacts, contracts, installation and security records. The audit log is kept. This cannot be undone." />
          <div className="p-5"><ClearAll /></div>
        </Card>
      </div>
    </>
  );
}
