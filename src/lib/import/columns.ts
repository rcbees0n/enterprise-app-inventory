/**
 * Spreadsheet column mapping for importing an existing software / warranty
 * tracker. Headers are matched case- and punctuation-insensitively against the
 * aliases below, so most trackers import without being reformatted.
 */
export type ColumnKind = "text" | "int" | "money" | "date" | "bool" | "enum";

export interface ColumnDef {
  key: string;
  header: string; // header used in the template and exports
  kind: ColumnKind;
  aliases: string[];
  enumName?: keyof typeof ENUM_ALIASES;
  example?: string | number;
}

export const ENUM_ALIASES = {
  appType: {
    COMMERCIAL: ["commercial", "cots", "off the shelf", "vendor", "licensed", "on prem", "onprem", "on premises"],
    SAAS: ["saas", "cloud", "software as a service", "hosted", "subscription service"],
    BESPOKE: ["bespoke", "custom", "in house", "inhouse", "homegrown", "home grown", "internally developed", "internal"],
    PROPRIETARY: ["proprietary"],
    OPEN_SOURCE: ["open source", "opensource", "oss", "foss", "free"],
  },
  lifecycleStatus: {
    PLANNED: ["planned", "proposed", "evaluation", "pilot", "in procurement"],
    ACTIVE: ["active", "in use", "production", "live", "current", "supported", "yes"],
    SUNSETTING: ["sunsetting", "sunset", "phase out", "phasing out", "deprecated", "being replaced"],
    RETIRED: ["retired", "decommissioned", "inactive", "end of life", "eol", "no", "cancelled", "canceled", "expired"],
  },
  criticality: {
    LOW: ["low", "tier 4", "tier4", "4", "minor"],
    MEDIUM: ["medium", "med", "moderate", "tier 3", "tier3", "3", "normal"],
    HIGH: ["high", "tier 2", "tier2", "2", "important"],
    MISSION_CRITICAL: ["mission critical", "critical", "tier 1", "tier1", "1", "tier 0", "tier0", "0", "business critical"],
  },
  hostingModel: {
    ON_PREMISES: ["on premises", "on prem", "onprem", "on premise", "data center", "datacenter", "local"],
    IAAS: ["iaas", "cloud vm", "azure vm", "aws ec2", "ec2"],
    PAAS: ["paas", "platform"],
    SAAS: ["saas", "vendor hosted", "hosted", "cloud"],
    HYBRID: ["hybrid"],
  },
  licenseType: {
    PERPETUAL: ["perpetual", "one time", "onetime", "owned"],
    SUBSCRIPTION: ["subscription", "annual", "annual subscription", "saas", "monthly", "yearly"],
    TERM: ["term", "term license", "multi year", "multiyear"],
    ENTERPRISE_AGREEMENT: ["enterprise agreement", "ea", "enterprise", "ela", "site license agreement"],
    OPEN_SOURCE: ["open source", "oss", "gpl", "mit", "apache"],
    FREEWARE: ["freeware", "free", "no cost"],
    INTERNAL: ["internal", "in house", "n a"],
  },
  licenseMetric: {
    PER_USER: ["per user", "user", "named user", "users", "seat", "per seat", "seats"],
    PER_DEVICE: ["per device", "device", "devices", "per machine", "endpoint"],
    PER_CORE: ["per core", "core", "cores", "processor", "per processor", "cpu"],
    PER_SERVER: ["per server", "server", "servers", "instance", "per instance"],
    CONCURRENT: ["concurrent", "floating"],
    SITE: ["site", "site license"],
    ENTERPRISE: ["enterprise", "unlimited", "enterprise wide"],
    USAGE_BASED: ["usage", "usage based", "consumption", "metered"],
    OTHER: ["other"],
  },
  contractStatus: {
    ACTIVE: ["active", "current", "in force"],
    PENDING_RENEWAL: ["pending renewal", "pending", "renewing", "in renewal", "up for renewal"],
    EXPIRED: ["expired", "lapsed"],
    CANCELLED: ["cancelled", "canceled", "terminated"],
  },
} as const;

export const COLUMNS: ColumnDef[] = [
  // Application
  { key: "name", header: "Application Name", kind: "text", aliases: ["application", "application name", "app", "app name", "software", "software name", "software title", "product", "product name", "title", "system", "system name", "name"], example: "Acme ERP" },
  { key: "vendor", header: "Vendor", kind: "text", aliases: ["vendor", "vendor name", "manufacturer", "publisher", "supplier", "company", "provider"], example: "Acme Corp" },
  { key: "version", header: "Version", kind: "text", aliases: ["version", "release", "current version", "ver"], example: "12.4" },
  { key: "category", header: "Category", kind: "text", aliases: ["category", "type of software", "software category", "function", "business function", "classification"], example: "ERP" },
  { key: "appType", header: "Application Type", kind: "enum", enumName: "appType", aliases: ["application type", "app type", "software type", "type", "deployment type"], example: "Commercial" },
  { key: "lifecycleStatus", header: "Lifecycle Status", kind: "enum", enumName: "lifecycleStatus", aliases: ["lifecycle status", "lifecycle", "status", "app status", "in use", "active"], example: "Active" },
  { key: "criticality", header: "Criticality", kind: "enum", enumName: "criticality", aliases: ["criticality", "business criticality", "tier", "priority", "impact"], example: "High" },
  { key: "hostingModel", header: "Hosting Model", kind: "enum", enumName: "hostingModel", aliases: ["hosting model", "hosting", "hosted", "deployment", "deployment model"], example: "On premises" },
  { key: "department", header: "Department", kind: "text", aliases: ["department", "dept", "business unit", "bu", "division", "owning department", "team"], example: "Finance" },
  { key: "userCount", header: "Number of Users", kind: "int", aliases: ["number of users", "users", "user count", "no of users", "num users", "user base"], example: 450 },
  { key: "url", header: "Application URL", kind: "text", aliases: ["application url", "url", "link", "website", "app url", "login url"], example: "https://erp.example.com" },
  { key: "description", header: "Description", kind: "text", aliases: ["description", "purpose", "summary", "what it does"], example: "Finance and procurement system" },

  // Contacts
  { key: "businessOwner", header: "Business Owner", kind: "text", aliases: ["business owner", "owner", "app owner", "application owner", "system owner", "business owner name", "product owner"], example: "Jane Smith" },
  { key: "businessOwnerEmail", header: "Business Owner Email", kind: "text", aliases: ["business owner email", "owner email", "app owner email"], example: "jane.smith@example.com" },
  { key: "businessOwnerPhone", header: "Business Owner Phone", kind: "text", aliases: ["business owner phone", "owner phone"] },
  { key: "technicalPoc", header: "Technical POC", kind: "text", aliases: ["technical poc", "technical contact", "tech contact", "technical owner", "it owner", "it contact", "admin", "administrator", "system administrator", "sme"], example: "Raj Patel" },
  { key: "technicalPocEmail", header: "Technical POC Email", kind: "text", aliases: ["technical poc email", "technical contact email", "tech contact email", "it contact email", "admin email"] },
  { key: "supportPoc", header: "Support POC", kind: "text", aliases: ["support poc", "support contact", "support", "support team", "help desk", "support group", "assignment group"], example: "ERP Support Team" },
  { key: "supportPocEmail", header: "Support POC Email", kind: "text", aliases: ["support poc email", "support email", "support contact email"] },
  { key: "supportPhone", header: "Support Phone", kind: "text", aliases: ["support phone", "support number", "vendor support phone", "support line"] },

  // Contract
  { key: "contractNumber", header: "Contract Number", kind: "text", aliases: ["contract number", "contract", "contract no", "contract id", "agreement number", "agreement", "contract #", "order number"], example: "AC-2024-118" },
  { key: "poNumber", header: "PO Number", kind: "text", aliases: ["po number", "po", "purchase order", "po no", "po #", "req number", "requisition"], example: "PO-55120" },
  { key: "reseller", header: "Reseller", kind: "text", aliases: ["reseller", "var", "partner", "purchased from", "distributor"], example: "CDW" },
  { key: "contractStatus", header: "Contract Status", kind: "enum", enumName: "contractStatus", aliases: ["contract status", "license status", "agreement status"] },
  { key: "licenseType", header: "License Type", kind: "enum", enumName: "licenseType", aliases: ["license type", "licence type", "licensing", "licensing model", "license model"], example: "Subscription" },
  { key: "licenseMetric", header: "License Metric", kind: "enum", enumName: "licenseMetric", aliases: ["license metric", "licensing metric", "license basis", "unit of measure", "uom", "license unit"], example: "Per user" },
  { key: "licenseQuantity", header: "Licenses Owned", kind: "int", aliases: ["licenses owned", "license count", "licenses", "number of licenses", "no of licenses", "quantity", "qty", "seats", "seat count", "entitlements", "licenses purchased"], example: 500 },
  { key: "licensesInUse", header: "Licenses In Use", kind: "int", aliases: ["licenses in use", "licenses used", "in use count", "used", "deployed", "installs", "installations", "consumed"], example: 462 },
  { key: "startDate", header: "Contract Start", kind: "date", aliases: ["contract start", "start date", "start", "effective date", "purchase date", "date purchased", "term start", "contract start date"], example: "2024-07-01" },
  { key: "endDate", header: "Contract End", kind: "date", aliases: ["contract end", "end date", "end", "expiration date", "expiration", "expiry", "expiry date", "exp date", "expires", "term end", "contract end date", "license expiration"], example: "2027-06-30" },
  { key: "renewalDate", header: "Renewal Date", kind: "date", aliases: ["renewal date", "renewal", "next renewal", "renews", "renewal due", "next renewal date"], example: "2027-06-30" },
  { key: "autoRenew", header: "Auto Renew", kind: "bool", aliases: ["auto renew", "auto renewal", "autorenew", "automatic renewal", "evergreen"], example: "No" },
  { key: "noticePeriodDays", header: "Notice Period (Days)", kind: "int", aliases: ["notice period days", "notice period", "notice days", "cancellation notice", "termination notice"], example: 60 },
  { key: "annualCost", header: "Annual Cost", kind: "money", aliases: ["annual cost", "cost", "annual", "yearly cost", "annual fee", "annual maintenance", "maintenance cost", "renewal cost", "annual spend", "price", "amount", "subscription cost"], example: 125000 },
  { key: "totalContractValue", header: "Total Contract Value", kind: "money", aliases: ["total contract value", "tcv", "contract value", "total cost", "total value", "purchase price"], example: 375000 },
  { key: "currency", header: "Currency", kind: "text", aliases: ["currency", "ccy"], example: "USD" },
  { key: "costCenter", header: "Cost Center", kind: "text", aliases: ["cost center", "cost centre", "cc", "budget code", "charge code"], example: "CC-4100" },
  { key: "glAccount", header: "GL Account", kind: "text", aliases: ["gl account", "gl", "gl code", "account code"] },
  { key: "paymentTerms", header: "Payment Terms", kind: "text", aliases: ["payment terms", "billing", "billing frequency", "billing cycle", "payment frequency"] },
  { key: "supportLevel", header: "Support Level", kind: "text", aliases: ["support level", "support tier", "maintenance level", "sla", "support plan", "support type"], example: "24x7 Premier" },
  { key: "maintenanceEndDate", header: "Maintenance End", kind: "date", aliases: ["maintenance end", "maintenance expiration", "maintenance end date", "support end", "support expiration", "sma expiration", "maintenance expires"] },
  { key: "warrantyEndDate", header: "Warranty End", kind: "date", aliases: ["warranty end", "warranty expiration", "warranty exp", "warranty end date", "warranty expires", "warranty"] },
  { key: "documentUrl", header: "Contract Link", kind: "text", aliases: ["contract link", "contract url", "document link", "contract location", "sharepoint link", "document"] },
  { key: "notes", header: "Notes", kind: "text", aliases: ["notes", "comments", "comment", "remarks", "additional info", "other"] },
];

export const normalizeHeader = (h: string) =>
  h.toLowerCase().replace(/&/g, " and ").replace(/#/g, " number ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\bno\b/g, "number").replace(/\s+/g, " ");

const ALIAS_INDEX = (() => {
  const m = new Map<string, string>();
  for (const c of COLUMNS) for (const a of [c.header, ...c.aliases]) {
    const n = normalizeHeader(a);
    if (!m.has(n)) m.set(n, c.key);
  }
  return m;
})();

export function matchHeader(h: string): string | null {
  return ALIAS_INDEX.get(normalizeHeader(h)) ?? null;
}

export function matchEnum(enumName: keyof typeof ENUM_ALIASES, raw: string): string | null {
  const n = normalizeHeader(raw);
  if (!n) return null;
  const table = ENUM_ALIASES[enumName] as Record<string, readonly string[]>;
  for (const [value, aliases] of Object.entries(table)) {
    if (normalizeHeader(value) === n || aliases.some((a) => normalizeHeader(a) === n)) return value;
  }
  for (const [value, aliases] of Object.entries(table)) {
    if (aliases.some((a) => a.length > 3 && n.includes(normalizeHeader(a)))) return value;
  }
  return null;
}
