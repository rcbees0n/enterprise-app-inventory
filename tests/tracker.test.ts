import { describe, expect, it } from "vitest";
import { matchEnum, matchHeader } from "@/lib/import/columns";
import { parsePeople, parseRows, type RawRow } from "@/lib/import/parse";
import { decisionDeadline } from "@/lib/format";

// Column layout of the Enterprise Services "SW Licenses and Agreements" SharePoint export.
const HEADERS = [
  "Agreement Name", "Agreement/PO #", "Vendor", "Brief Description", "Category", "Class", "Term",
  "Begin Date", "Term Date", "Notification Date", "Renewal Plan", "Renewal Term Notes", "Renewal Notification",
  "Term # Mths", "Quantity", "Cost/Term Notes", "Unit Cost", "Total Term Cost", "Payment Type", "Payment Terms",
  "Location (if applicable)", "Location Notes", "Owner", "Item Type", "Path",
];

function row(cells: Record<string, string | number>): RawRow {
  return Object.fromEntries(HEADERS.map((h) => [h, cells[h] ?? null]));
}

describe("tracker headers", () => {
  it("maps every tracker column", () => {
    const expected = [
      "name", "agreementRef", "vendor", "description", "category", "licenseType", "termLabel",
      "startDate", "endDate", "notificationDate", "renewalPlan", "renewalNotes", "notifyContacts",
      "termMonths", "quantity", "costNotes", "unitCost", "totalContractValue", "paymentMethod", "paymentTerms",
      "location", "locationNotes", "businessOwner", "ignored", "ignored",
    ];
    expect(HEADERS.map(matchHeader)).toEqual(expected);
  });

  it("maps tracker enum values", () => {
    expect(matchEnum("licenseType", "Annual Renewable")).toBe("SUBSCRIPTION");
    expect(matchEnum("licenseType", "Periodic Renewable")).toBe("TERM");
    expect(matchEnum("licenseType", "1x Cost (NRE)")).toBe("ONE_TIME");
    expect(matchEnum("renewalPlan", "Auto-Renew")).toBe("AUTO_RENEW");
    expect(matchEnum("renewalPlan", "Re-evaluate")).toBe("RE_EVALUATE");
  });
});

describe("tracker values", () => {
  it("splits SharePoint person fields", () => {
    expect(parsePeople("Derrick Savage;#10;#Beau Beeson;#208")).toBe("Derrick Savage, Beau Beeson");
    expect(parsePeople("Ann Johnson")).toBe("Ann Johnson");
    expect(parsePeople("")).toBeNull();
  });

  it("derives PO, annual cost and license count for a multi-year term", () => {
    const out = parseRows(HEADERS, [row({
      "Agreement Name": "JFrog Enterprise", "Agreement/PO #": "PO 250030", Vendor: "JFrog", Category: "SW License",
      Class: "Periodic Renewable", "Term # Mths": 36, Quantity: 1, "Total Term Cost": 115000, "Renewal Plan": "Auto-Renew",
    })]);
    const v = out.rows[0].values;
    expect(out.rows[0].errors).toEqual([]);
    expect(v.poNumber).toBe("PO 250030");
    expect(v.annualCost).toBe("38333.33");
    expect(v.licenseQuantity).toBe(1);
    expect(v.autoRenew).toBe(true);
  });

  it("treats FUTURE references as planned and monthly quantities as months", () => {
    const out = parseRows(HEADERS, [row({
      "Agreement Name": "Cleaning", "Agreement/PO #": "FUTURE", Category: "SW License", Class: "Annual Renewable",
      "Term # Mths": 12, Quantity: 12, "Unit Cost": 922, "Total Term Cost": 11064, "Renewal Plan": "Terminate",
      "Renewal Term Notes": "30d notice", "Location (if applicable)": "Employee", "Location Notes": "Clay's PC",
    })]);
    const v = out.rows[0].values;
    expect(v.lifecycleStatus).toBe("PLANNED");
    expect(v.licenseQuantity).toBeUndefined();
    expect(v.contractNotes).toBe("Agreement reference: FUTURE\n30d notice");
    expect(v.location).toBe("Employee: Clay's PC");
  });

  it("warns when the term ends before it begins", () => {
    const out = parseRows(HEADERS, [row({ "Agreement Name": "X", "Begin Date": "2025-06-11", "Term Date": "2025-06-10" })]);
    expect(out.rows[0].warnings.join()).toMatch(/before/);
  });
});

describe("decision deadline", () => {
  it("prefers the recorded notification date, else subtracts the notice period", () => {
    const due = new Date("2026-06-30");
    expect(decisionDeadline({ notificationDate: new Date("2026-05-01"), renewalDate: due, noticePeriodDays: 30 })?.toISOString().slice(0, 10)).toBe("2026-05-01");
    expect(decisionDeadline({ renewalDate: due, noticePeriodDays: 30 })?.toISOString().slice(0, 10)).toBe("2026-05-31");
    expect(decisionDeadline({ renewalDate: due })).toBeNull();
  });
});
