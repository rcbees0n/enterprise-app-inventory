import type { Metadata } from "next";
import { Download, FileDown } from "lucide-react";
import { requirePermission } from "@/lib/session";
import { Card, PageHeader, buttonStyles } from "@/components/ui";
import { ImportForm } from "./ImportForm";

export const metadata: Metadata = { title: "Import & export" };

export default async function ImportPage() {
  await requirePermission("canAdmin");
  return (
    <>
      <PageHeader
        title="Import & export"
        description="Load your existing software and warranty tracker. Rows are matched by application name and vendor, so you can re-import an updated sheet safely."
        actions={
          <>
            <a href="/api/import/template" className={buttonStyles.secondary}><Download className="size-4" /> Download template</a>
            <a href="/api/export" className={buttonStyles.secondary}><FileDown className="size-4" /> Export inventory</a>
          </>
        }
      />
      <ImportForm />
      <Card className="mt-6 p-5 text-sm text-slate-600">
        <p className="font-medium text-slate-900">Tips</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Only the application name is required. Owner, contract, license, cost and warranty columns are picked up when present.</li>
          <li>Blank cells never overwrite existing values on re-import.</li>
          <li>Security details (ports, vault links) are not imported from spreadsheets. Enter them on each application&apos;s Security tab.</li>
          <li>Large files can also be imported from the server: <code className="rounded bg-slate-100 px-1">npm run import -- tracker.xlsx</code></li>
        </ul>
      </Card>
    </>
  );
}
