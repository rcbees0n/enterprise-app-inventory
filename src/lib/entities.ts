/**
 * Single source of truth for every editable record: field labels, input types,
 * options and which role may edit them. Forms, validation, detail views and the
 * audit log are all driven from these definitions.
 */
import {
  AppType, ComponentType, ContactRole, ContractStatus, Criticality, DataClassification, Environment,
  HostingModel, IntegrationDirection, LicenseMetric, LicenseType, LifecycleStatus, NetworkProtocol,
  RenewalPlan, RiskRating, SecretType, TrafficDirection,
} from "@prisma/client";

export type FieldType = "text" | "textarea" | "email" | "url" | "number" | "money" | "date" | "boolean" | "select";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  placeholder?: string;
  help?: string;
  wide?: boolean;
}

export const ENTITY_KEYS = [
  "application", "contact", "contract", "server", "component", "integration",
  "securityProfile", "portRule", "secretReference",
] as const;
export type EntityKey = (typeof ENTITY_KEYS)[number];

export interface EntityDef {
  key: EntityKey;
  label: string;
  /** Prisma model delegate name */
  model: "application" | "contact" | "contract" | "server" | "component" | "integration" | "securityProfile" | "portRule" | "secretReference";
  security: boolean;
  titleField: string;
  fields: FieldDef[];
}

const opts = (e: Record<string, string>) => Object.values(e);

export const ENTITIES: Record<EntityKey, EntityDef> = {
  application: {
    key: "application", label: "Application", model: "application", security: false, titleField: "name",
    fields: [
      { name: "name", label: "Application name", type: "text", required: true },
      { name: "vendor", label: "Vendor / publisher", type: "text", placeholder: "Leave blank for in-house" },
      { name: "version", label: "Version", type: "text" },
      { name: "category", label: "Category", type: "text", placeholder: "e.g. ERP, HR, Collaboration" },
      { name: "appType", label: "Type", type: "select", options: opts(AppType), required: true },
      { name: "lifecycleStatus", label: "Lifecycle status", type: "select", options: opts(LifecycleStatus), required: true },
      { name: "criticality", label: "Business criticality", type: "select", options: opts(Criticality), required: true },
      { name: "hostingModel", label: "Hosting model", type: "select", options: opts(HostingModel) },
      { name: "dataClassification", label: "Data classification", type: "select", options: opts(DataClassification) },
      { name: "department", label: "Owning department", type: "text" },
      { name: "location", label: "Site / location", type: "text", placeholder: "e.g. HQ, data center, employee laptop" },
      { name: "userCount", label: "Approx. users", type: "number" },
      { name: "url", label: "Application URL", type: "url" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
  contact: {
    key: "contact", label: "Contact", model: "contact", security: false, titleField: "name",
    fields: [
      { name: "role", label: "Role", type: "select", options: opts(ContactRole), required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "title", label: "Job title", type: "text" },
      { name: "organization", label: "Organization / team", type: "text" },
      { name: "email", label: "Email", type: "email" },
      { name: "phone", label: "Phone", type: "text" },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
  contract: {
    key: "contract", label: "Contract", model: "contract", security: false, titleField: "contractNumber",
    fields: [
      { name: "vendor", label: "Vendor", type: "text" },
      { name: "reseller", label: "Reseller", type: "text" },
      { name: "contractNumber", label: "Contract #", type: "text" },
      { name: "poNumber", label: "PO #", type: "text" },
      { name: "status", label: "Status", type: "select", options: opts(ContractStatus), required: true },
      { name: "licenseType", label: "License type", type: "select", options: opts(LicenseType) },
      { name: "licenseMetric", label: "License metric", type: "select", options: opts(LicenseMetric) },
      { name: "licenseQuantity", label: "Licenses owned", type: "number" },
      { name: "licensesInUse", label: "Licenses in use", type: "number" },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "endDate", label: "End date", type: "date" },
      { name: "termMonths", label: "Term (months)", type: "number" },
      { name: "renewalDate", label: "Renewal date", type: "date" },
      { name: "notificationDate", label: "Renewal decision due", type: "date", help: "When the renewal / cancel decision must be made" },
      { name: "noticePeriodDays", label: "Cancellation notice (days)", type: "number" },
      { name: "renewalPlan", label: "Renewal plan", type: "select", options: opts(RenewalPlan) },
      { name: "autoRenew", label: "Auto-renews", type: "boolean" },
      { name: "notifyContacts", label: "Notify about renewal", type: "text", placeholder: "Names or emails", wide: true },
      { name: "quantity", label: "Quantity billed", type: "number", help: "Units on the invoice (seats, months, devices)" },
      { name: "unitCost", label: "Unit cost", type: "money" },
      { name: "totalContractValue", label: "Total term cost", type: "money" },
      { name: "annualCost", label: "Annual cost", type: "money" },
      { name: "currency", label: "Currency", type: "text", placeholder: "USD" },
      { name: "costCenter", label: "Cost center", type: "text" },
      { name: "glAccount", label: "GL account", type: "text" },
      { name: "paymentMethod", label: "Payment method", type: "text", placeholder: "e.g. PO - ACH, wire, P-card" },
      { name: "paymentTerms", label: "Payment terms", type: "text", placeholder: "e.g. NET30, monthly" },
      { name: "supportLevel", label: "Support level", type: "text", placeholder: "e.g. 24x7 Premier" },
      { name: "maintenanceEndDate", label: "Maintenance end", type: "date" },
      { name: "warrantyEndDate", label: "Warranty end", type: "date" },
      { name: "documentUrl", label: "Contract document link", type: "url", wide: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
  server: {
    key: "server", label: "Server", model: "server", security: false, titleField: "hostname",
    fields: [
      { name: "hostname", label: "Hostname", type: "text", required: true },
      { name: "ipAddress", label: "IP address", type: "text" },
      { name: "environment", label: "Environment", type: "select", options: opts(Environment), required: true },
      { name: "serverRole", label: "Role", type: "text", placeholder: "e.g. Web, App, Database" },
      { name: "os", label: "Operating system", type: "text", placeholder: "e.g. Windows Server, RHEL" },
      { name: "osVersion", label: "OS version", type: "text" },
      { name: "cpuCores", label: "vCPU", type: "number" },
      { name: "memoryGb", label: "Memory (GB)", type: "number" },
      { name: "storageGb", label: "Storage (GB)", type: "number" },
      { name: "location", label: "Location / data center", type: "text" },
      { name: "isVirtual", label: "Virtual machine", type: "boolean" },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
  component: {
    key: "component", label: "Component", model: "component", security: false, titleField: "name",
    fields: [
      { name: "name", label: "Component", type: "text", required: true },
      { name: "componentType", label: "Type", type: "select", options: opts(ComponentType), required: true },
      { name: "version", label: "Version", type: "text" },
      { name: "vendor", label: "Vendor", type: "text" },
      { name: "endOfSupport", label: "End of support", type: "date" },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
  integration: {
    key: "integration", label: "Integration", model: "integration", security: false, titleField: "name",
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "direction", label: "Direction", type: "select", options: opts(IntegrationDirection), required: true },
      { name: "protocol", label: "Protocol", type: "text", placeholder: "REST, SOAP, SFTP, JDBC…" },
      { name: "targetSystem", label: "Connected system", type: "text" },
      { name: "endpoint", label: "Endpoint", type: "text", wide: true },
      { name: "authMethod", label: "Auth method", type: "text", placeholder: "OAuth 2.0, API key, mTLS…" },
      { name: "frequency", label: "Frequency", type: "text", placeholder: "Real-time, nightly…" },
      { name: "dataExchanged", label: "Data exchanged", type: "text", wide: true },
      { name: "documentUrl", label: "API documentation link", type: "url", wide: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
  securityProfile: {
    key: "securityProfile", label: "Security posture", model: "securityProfile", security: true, titleField: "authenticationMethod",
    fields: [
      { name: "authenticationMethod", label: "Authentication method", type: "text", placeholder: "Entra ID SAML, LDAP, local…" },
      { name: "riskRating", label: "Risk rating", type: "select", options: opts(RiskRating) },
      { name: "complianceScopes", label: "Compliance scope", type: "text", placeholder: "SOX, HIPAA, PCI…" },
      { name: "securityReviewUrl", label: "Security review link", type: "url" },
      { name: "ssoEnabled", label: "SSO enabled", type: "boolean" },
      { name: "mfaEnforced", label: "MFA enforced", type: "boolean" },
      { name: "privilegedAccessMgmt", label: "Privileged access managed (PAM)", type: "boolean" },
      { name: "encryptionAtRest", label: "Encrypted at rest", type: "boolean" },
      { name: "encryptionInTransit", label: "Encrypted in transit", type: "boolean" },
      { name: "lastPenTestDate", label: "Last penetration test", type: "date" },
      { name: "lastVulnScanDate", label: "Last vulnerability scan", type: "date" },
      { name: "lastAccessReviewDate", label: "Last access review", type: "date" },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
  portRule: {
    key: "portRule", label: "Port", model: "portRule", security: true, titleField: "port",
    fields: [
      { name: "port", label: "Port(s)", type: "text", required: true, placeholder: "443 or 8000-8010" },
      { name: "protocol", label: "Protocol", type: "select", options: opts(NetworkProtocol), required: true },
      { name: "direction", label: "Direction", type: "select", options: opts(TrafficDirection), required: true },
      { name: "service", label: "Service", type: "text", placeholder: "HTTPS, SSH, SQL…" },
      { name: "serverId", label: "Server", type: "select", options: [], help: "Optional" },
      { name: "source", label: "Source", type: "text", placeholder: "CIDR, subnet or system" },
      { name: "destination", label: "Destination", type: "text" },
      { name: "justification", label: "Business justification", type: "textarea", wide: true },
    ],
  },
  secretReference: {
    key: "secretReference", label: "Vault reference", model: "secretReference", security: true, titleField: "name",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, placeholder: "e.g. svc-erp SSH key" },
      { name: "secretType", label: "Type", type: "select", options: opts(SecretType), required: true },
      { name: "vaultName", label: "Vault", type: "text", placeholder: "Azure Key Vault, CyberArk…" },
      { name: "vaultUrl", label: "Link to vault entry", type: "url", wide: true, help: "Store the link only. Never paste the secret itself." },
      { name: "owner", label: "Owner", type: "text" },
      { name: "rotationDays", label: "Rotation period (days)", type: "number" },
      { name: "lastRotatedAt", label: "Last rotated", type: "date" },
      { name: "expiresAt", label: "Expires", type: "date" },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
};

export function isEntityKey(v: unknown): v is EntityKey {
  return typeof v === "string" && (ENTITY_KEYS as readonly string[]).includes(v);
}

export type ParsedValue = string | number | boolean | Date | null;

export interface ParseResult {
  data: Record<string, ParsedValue>;
  errors: Record<string, string>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRIVATE_KEY_RE = /-----BEGIN [A-Z ]*PRIVATE KEY-----|ssh-(rsa|ed25519) AAAA/;

/** Parse and validate a submitted form against an entity definition. */
export interface Option {
  value: string;
  label: string;
}
export type ExtraOptions = Record<string, Option[]>;

export function parseEntityForm(
  def: EntityDef,
  get: (name: string) => string | null | undefined,
  extraOptions: ExtraOptions = {},
): ParseResult {
  const data: Record<string, ParsedValue> = {};
  const errors: Record<string, string> = {};

  for (const f of def.fields) {
    const raw = (get(f.name) ?? "").toString().trim();

    if (f.type === "boolean") {
      data[f.name] = ["on", "true", "1", "yes"].includes(raw.toLowerCase());
      continue;
    }
    if (raw === "") {
      if (f.required) errors[f.name] = `${f.label} is required`;
      data[f.name] = null;
      continue;
    }
    if (PRIVATE_KEY_RE.test(raw)) {
      errors[f.name] = "This looks like a secret or key. Store it in the vault and link to it instead.";
      continue;
    }
    switch (f.type) {
      case "number": {
        const n = Number(raw.replace(/,/g, ""));
        if (!Number.isInteger(n) || n < 0) errors[f.name] = `${f.label} must be a whole number`;
        else data[f.name] = n;
        break;
      }
      case "money": {
        const cleaned = raw.replace(/[$,\s]/g, "");
        if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) errors[f.name] = `${f.label} must be an amount like 12500.00`;
        else data[f.name] = cleaned;
        break;
      }
      case "date": {
        const d = new Date(`${raw}T00:00:00Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(d.getTime())) errors[f.name] = `${f.label} must be a valid date`;
        else data[f.name] = d;
        break;
      }
      case "email":
        if (!EMAIL_RE.test(raw)) errors[f.name] = "Enter a valid email address";
        else data[f.name] = raw;
        break;
      case "url":
        try {
          const u = new URL(raw);
          if (!["http:", "https:"].includes(u.protocol)) throw new Error();
          data[f.name] = raw;
        } catch {
          errors[f.name] = "Enter a full link starting with https://";
        }
        break;
      case "select": {
        const allowed = extraOptions[f.name]?.map((o) => o.value) ?? f.options ?? [];
        if (!allowed.includes(raw)) errors[f.name] = `Choose a valid ${f.label.toLowerCase()}`;
        else data[f.name] = raw;
        break;
      }
      default:
        if (raw.length > 5000) errors[f.name] = `${f.label} is too long`;
        else data[f.name] = raw;
    }
  }
  return { data, errors };
}

/** Field-level diff for the audit log. */
export function diffRecords(def: EntityDef, before: Record<string, unknown> | null, after: Record<string, unknown>) {
  const norm = (v: unknown) => {
    if (v === null || v === undefined || v === "") return null;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    return String(v);
  };
  const changes: Record<string, { from: string | null; to: string | null }> = {};
  for (const f of def.fields) {
    const from = norm(before?.[f.name]);
    const to = norm(after[f.name]);
    if (from !== to) changes[f.label] = { from, to };
  }
  return changes;
}
