import { describe, expect, it } from "vitest";
import { matchEnum, matchHeader } from "@/lib/import/columns";
import { gridToRows, parseCsv, parseDate, parseMoney, parseRows } from "@/lib/import/parse";

describe("header matching", () => {
  it.each([
    ["Software", "name"], ["Software Name", "name"], ["Manufacturer", "vendor"], ["Owner", "businessOwner"],
    ["Expiration Date", "endDate"], ["Exp. Date", "endDate"], ["License Count", "licenseQuantity"], ["# of Licenses", "licenseQuantity"],
    ["PO #", "poNumber"], ["Contract No.", "contractNumber"], ["Warranty Expiration", "warrantyEndDate"], ["Annual Cost ($)", "annualCost"],
  ])("%s → %s", (h, key) => expect(matchHeader(h)).toBe(key));

  it("returns null for unknown columns", () => expect(matchHeader("Server Name")).toBeNull());
});

describe("value parsing", () => {
  it("parses dates in common formats", () => {
    expect((parseDate("07/15/2025") as Date).toISOString().slice(0, 10)).toBe("2025-07-15");
    expect((parseDate("2025-07-15") as Date).toISOString().slice(0, 10)).toBe("2025-07-15");
    expect((parseDate(45853) as Date).toISOString().slice(0, 10)).toBe("2025-07-15");
    expect(parseDate("N/A")).toBeNull();
    expect(parseDate("13/45/2027")).toBe("invalid");
  });
  it("parses money", () => {
    expect(parseMoney("$82,350.00")).toBe("82350.00");
    expect(parseMoney("15k")).toBe("15000.00");
    expect(parseMoney(38900)).toBe("38900.00");
    expect(parseMoney("call vendor")).toBe("invalid");
  });
  it("maps enum synonyms", () => {
    expect(matchEnum("appType", "In-house")).toBe("BESPOKE");
    expect(matchEnum("licenseType", "Annual Subscription")).toBe("SUBSCRIPTION");
    expect(matchEnum("criticality", "Tier 1")).toBe("MISSION_CRITICAL");
    expect(matchEnum("lifecycleStatus", "Decommissioned")).toBe("RETIRED");
  });
});

describe("row parsing", () => {
  it("finds the header row below a title, keeps unknown columns, flags bad rows", () => {
    const grid = [
      ["IT Software Tracker"], [],
      ["Software", "Vendor", "Expiration", "Server Name"],
      ["AutoCAD", "Autodesk", "02/28/2027", "cad01"],
      ["", "Nobody", "", ""],
    ];
    const { headers, rows, firstDataRow } = gridToRows(grid);
    const out = parseRows(headers, rows, firstDataRow);
    expect(out.rows).toHaveLength(2);
    const [ok, bad] = out.rows;
    expect(ok.rowNumber).toBe(4);
    expect(ok.values.name).toBe("AutoCAD");
    expect((ok.values.renewalDate as Date).toISOString().slice(0, 10)).toBe("2027-02-28");
    expect(ok.extras).toEqual({ "Server Name": "cad01" });
    expect(bad.errors).toContain("Missing application name");
  });

  it("parses quoted CSV", () => {
    expect(parseCsv('a,b\n"x, y","he said ""hi"""\n')).toEqual([["a", "b"], ["x, y", 'he said "hi"']]);
  });
});
