import "server-only";
import { Prisma, type AppType, type Criticality, type LifecycleStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

export interface AppFilters {
  q?: string;
  status?: string;
  type?: string;
  criticality?: string;
}

export async function listApplications(f: AppFilters) {
  const where: Prisma.ApplicationWhereInput = {};
  if (f.q) {
    where.OR = [
      { name: { contains: f.q, mode: "insensitive" } },
      { vendor: { contains: f.q, mode: "insensitive" } },
      { category: { contains: f.q, mode: "insensitive" } },
      { department: { contains: f.q, mode: "insensitive" } },
      { contacts: { some: { name: { contains: f.q, mode: "insensitive" } } } },
    ];
  }
  if (f.status) where.lifecycleStatus = f.status as LifecycleStatus;
  if (f.type) where.appType = f.type as AppType;
  if (f.criticality) where.criticality = f.criticality as Criticality;

  return prisma.application.findMany({
    where,
    orderBy: { name: "asc" },
    include: {
      contacts: { where: { role: "BUSINESS_OWNER" }, select: { name: true }, take: 1 },
      contracts: { select: { renewalDate: true, endDate: true, annualCost: true, status: true, currency: true } },
      _count: { select: { contacts: true, contracts: true, servers: true, components: true } },
    },
  });
}

export async function dashboardStats(now = new Date()) {
  const in90 = new Date(now.getTime() + 90 * 86_400_000);
  const [total, active, renewals, spend, missingOwner, missingContract, sample] = await Promise.all([
    prisma.application.count(),
    prisma.application.count({ where: { lifecycleStatus: "ACTIVE" } }),
    prisma.contract.count({
      where: { status: { in: ["ACTIVE", "PENDING_RENEWAL"] }, renewalDate: { gte: now, lte: in90 } },
    }),
    prisma.contract.aggregate({
      _sum: { annualCost: true },
      where: { status: { in: ["ACTIVE", "PENDING_RENEWAL"] }, application: { lifecycleStatus: { not: "RETIRED" } } },
    }),
    prisma.application.count({ where: { lifecycleStatus: { not: "RETIRED" }, contacts: { none: { role: "BUSINESS_OWNER" } } } }),
    prisma.application.count({ where: { lifecycleStatus: { not: "RETIRED" }, appType: { in: ["COMMERCIAL", "SAAS"] }, contracts: { none: {} } } }),
    prisma.application.count({ where: { isSample: true } }),
  ]);
  return {
    total, active, renewals,
    annualSpend: Number(spend._sum.annualCost ?? 0),
    missingOwner, missingContract, sample,
  };
}

export function nextRenewal(contracts: { renewalDate: Date | null; endDate: Date | null; status: string }[], now = new Date()) {
  const dates = contracts
    .filter((c) => c.status !== "CANCELLED")
    .map((c) => c.renewalDate ?? c.endDate)
    .filter((d): d is Date => Boolean(d))
    .sort((a, b) => a.getTime() - b.getTime());
  return dates.find((d) => d >= now) ?? dates.at(-1) ?? null;
}
