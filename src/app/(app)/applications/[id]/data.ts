import "server-only";
import { prisma } from "@/lib/db";

export async function loadApplication(id: string, includeSecurity: boolean) {
  return prisma.application.findUnique({
    where: { id },
    include: {
      contacts: { orderBy: [{ role: "asc" }, { name: "asc" }] },
      contracts: { orderBy: [{ renewalDate: "asc" }] },
      servers: { orderBy: [{ environment: "asc" }, { hostname: "asc" }] },
      components: { orderBy: { name: "asc" } },
      integrations: { orderBy: { name: "asc" } },
      securityProfile: includeSecurity,
      ports: includeSecurity ? { orderBy: { port: "asc" } } : false,
      secretRefs: includeSecurity ? { orderBy: { name: "asc" } } : false,
    },
  });
}
export type LoadedApp = NonNullable<Awaited<ReturnType<typeof loadApplication>>>;

