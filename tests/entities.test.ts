import { describe, expect, it } from "vitest";
import { ENTITIES, diffRecords, parseEntityForm } from "@/lib/entities";

const form = (o: Record<string, string>) => (k: string) => o[k];

describe("parseEntityForm", () => {
  it("validates required fields, emails, urls and numbers", () => {
    const { errors } = parseEntityForm(ENTITIES.contact, form({ role: "BUSINESS_OWNER", email: "bad" }));
    expect(errors.name).toMatch(/required/);
    expect(errors.email).toMatch(/valid email/);

    const r = parseEntityForm(ENTITIES.contract, form({ status: "ACTIVE", annualCost: "$12,500.50", licenseQuantity: "1,200", renewalDate: "2027-01-31", documentUrl: "ftp://x" }));
    expect(r.data.annualCost).toBe("12500.50");
    expect(r.data.licenseQuantity).toBe(1200);
    expect((r.data.renewalDate as Date).toISOString()).toBe("2027-01-31T00:00:00.000Z");
    expect(r.errors.documentUrl).toBeDefined();
    expect(r.data.autoRenew).toBe(false);
  });

  it("rejects select values that are not allowed", () => {
    expect(parseEntityForm(ENTITIES.application, form({ name: "X", appType: "HACKED", lifecycleStatus: "ACTIVE", criticality: "LOW" })).errors.appType).toBeDefined();
  });

  it("refuses to store private keys anywhere", () => {
    const r = parseEntityForm(ENTITIES.secretReference, form({ name: "k", secretType: "SSH_KEY", notes: "-----BEGIN RSA PRIVATE KEY-----\nMIIE" }));
    expect(r.errors.notes).toMatch(/secret/);
  });

  it("produces a readable field diff", () => {
    const d = diffRecords(ENTITIES.server, { hostname: "a", memoryGb: 8 }, { hostname: "a", memoryGb: 16 });
    expect(d).toEqual({ "Memory (GB)": { from: "8", to: "16" } });
  });
});
