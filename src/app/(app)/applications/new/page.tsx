import type { Metadata } from "next";
import { requirePermission } from "@/lib/session";
import { ENTITIES } from "@/lib/entities";
import { Card, PageHeader } from "@/components/ui";
import { EntityForm } from "@/components/EntityForm";

export const metadata: Metadata = { title: "Add application" };

export default async function NewApplicationPage() {
  await requirePermission("canEdit");
  return (
    <>
      <PageHeader title="Add application" description="Start with the basics. You can add contacts, contracts, installation and security details once it's created." />
      <Card className="p-6">
        <EntityForm
          ctx={{ entity: "application" }}
          fields={ENTITIES.application.fields}
          initial={{ appType: "COMMERCIAL", lifecycleStatus: "ACTIVE", criticality: "MEDIUM" }}
          submitLabel="Create application"
        />
      </Card>
    </>
  );
}
