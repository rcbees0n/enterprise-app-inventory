/**
 * Realistic sample inventory so the app can be explored before real data is
 * loaded. Every application created here is flagged isSample = true and can be
 * removed in one step (Administration → Data management, or `npm run db:clear-sample`).
 * People, emails, hostnames, IPs and contract numbers are fictitious.
 */
import type { Prisma, PrismaClient } from "@prisma/client";

const day = 86_400_000;
const rel = (days: number) => {
  const d = new Date(Date.now() + days * day);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

type AppSeed = Omit<Prisma.ApplicationCreateInput, "isSample">;

const vault = "https://vault.example.com/ui/secrets";
const kv = "https://portal.azure.com/#@example.com/resource/subscriptions/0000/resourceGroups/rg-sec/providers/Microsoft.KeyVault/vaults/kv-prod";

export function sampleApplications(): AppSeed[] {
  return [
    {
      name: "Workday HCM", vendor: "Workday", version: "2026R2", category: "Human Resources", appType: "SAAS",
      lifecycleStatus: "ACTIVE", criticality: "MISSION_CRITICAL", hostingModel: "SAAS", dataClassification: "RESTRICTED",
      department: "Human Resources", userCount: 5200, url: "https://wd5.myworkday.com/example",
      description: "Core HR, payroll, benefits and talent management for all employees.",
      contacts: { create: [
        { role: "BUSINESS_OWNER", name: "Dana Whitfield", title: "VP, People Operations", email: "dana.whitfield@example.com", phone: "(555) 010-2231" },
        { role: "TECHNICAL_POC", name: "Marcus Lee", title: "HRIS Lead", email: "marcus.lee@example.com" },
        { role: "SUPPORT_POC", name: "HRIS Support", organization: "Enterprise Services", email: "hris-support@example.com", phone: "x4400" },
        { role: "VENDOR_ACCOUNT_MANAGER", name: "Alyssa Romero", organization: "Workday", email: "alyssa.romero@vendor.example" },
      ] },
      contracts: { create: [{
        vendor: "Workday", contractNumber: "WD-ENT-20931", poNumber: "PO-88412", status: "ACTIVE",
        licenseType: "SUBSCRIPTION", licenseMetric: "PER_USER", licenseQuantity: 5500, licensesInUse: 5214,
        startDate: rel(-700), endDate: rel(395), renewalDate: rel(395), autoRenew: false, noticePeriodDays: 90,
        annualCost: "842000.00", totalContractValue: "2526000.00", costCenter: "CC-2100", paymentTerms: "Annual in advance",
        supportLevel: "Premier Success", documentUrl: "https://contracts.example.com/sites/legal/Workday-MSA.pdf",
      }] },
      integrations: { create: [
        { name: "Payroll to ADP", direction: "OUTBOUND", protocol: "SFTP", targetSystem: "ADP Workforce Now", authMethod: "SSH key", frequency: "Bi-weekly", dataExchanged: "Payroll results, deductions" },
        { name: "Workers to Entra ID", direction: "OUTBOUND", protocol: "REST (SCIM)", targetSystem: "Microsoft Entra ID", authMethod: "OAuth 2.0", frequency: "Every 40 minutes", dataExchanged: "Joiner/mover/leaver" },
        { name: "GL journal to Oracle", direction: "OUTBOUND", protocol: "REST", targetSystem: "Oracle E-Business Suite", authMethod: "OAuth 2.0", frequency: "Nightly" },
      ] },
      securityProfile: { create: {
        authenticationMethod: "Entra ID SAML", ssoEnabled: true, mfaEnforced: true, privilegedAccessMgmt: true, encryptionAtRest: true, encryptionInTransit: true,
        riskRating: "MEDIUM", complianceScopes: "SOX, GDPR, HIPAA (benefits)", lastPenTestDate: rel(-200), lastVulnScanDate: rel(-20), lastAccessReviewDate: rel(-75),
        securityReviewUrl: "https://grc.example.com/assessments/WD-2026", notes: "Vendor SOC 2 Type II reviewed annually.",
      } },
      secretRefs: { create: [
        { name: "ADP SFTP key (wd-integ)", secretType: "SSH_KEY", vaultName: "CyberArk", vaultUrl: `${vault}/hr/adp-sftp`, owner: "Marcus Lee", rotationDays: 365, lastRotatedAt: rel(-300) },
        { name: "Workday ISU integration account", secretType: "SERVICE_ACCOUNT", vaultName: "CyberArk", vaultUrl: `${vault}/hr/wd-isu`, owner: "Marcus Lee", rotationDays: 90, lastRotatedAt: rel(-95) },
      ] },
      ports: { create: [{ port: "22", protocol: "TCP", direction: "OUTBOUND", service: "SFTP", source: "Workday tenant", destination: "sftp.adp.example", justification: "Payroll file transfer" }] },
    },
    {
      name: "Oracle E-Business Suite", vendor: "Oracle", version: "12.2.13", category: "ERP / Finance", appType: "COMMERCIAL",
      lifecycleStatus: "ACTIVE", criticality: "MISSION_CRITICAL", hostingModel: "ON_PREMISES", dataClassification: "CONFIDENTIAL",
      department: "Finance", userCount: 1150, url: "https://ebs.corp.example.com",
      description: "General ledger, AP/AR, procurement and fixed assets.",
      contacts: { create: [
        { role: "BUSINESS_OWNER", name: "Robert Haines", title: "Corporate Controller", email: "robert.haines@example.com" },
        { role: "TECHNICAL_POC", name: "Priya Natarajan", title: "Oracle Apps DBA", email: "priya.natarajan@example.com", phone: "(555) 010-8810" },
        { role: "SUPPORT_POC", name: "ERP Support Team", organization: "Enterprise Services", email: "erp-support@example.com" },
        { role: "EXECUTIVE_SPONSOR", name: "Linda Osei", title: "CFO", email: "linda.osei@example.com" },
      ] },
      contracts: { create: [{
        vendor: "Oracle", reseller: "Mythics", contractNumber: "CSI-21984433", poNumber: "PO-87120", status: "PENDING_RENEWAL",
        licenseType: "PERPETUAL", licenseMetric: "PER_USER", licenseQuantity: 1200, licensesInUse: 1148,
        startDate: rel(-3650), renewalDate: rel(41), autoRenew: true, noticePeriodDays: 60,
        annualCost: "312400.00", costCenter: "CC-1100", glAccount: "6420-Software Maintenance", paymentTerms: "Annual",
        supportLevel: "Premier Support", maintenanceEndDate: rel(41),
      }] },
      servers: { create: [
        { hostname: "ebsapp01.corp.example.com", ipAddress: "10.20.4.11", environment: "PRODUCTION", serverRole: "Application tier", os: "Oracle Linux", osVersion: "8.9", cpuCores: 16, memoryGb: 128, storageGb: 500, location: "Dallas DC1" },
        { hostname: "ebsapp02.corp.example.com", ipAddress: "10.20.4.12", environment: "PRODUCTION", serverRole: "Application tier", os: "Oracle Linux", osVersion: "8.9", cpuCores: 16, memoryGb: 128, storageGb: 500, location: "Dallas DC1" },
        { hostname: "ebsdb01.corp.example.com", ipAddress: "10.20.5.20", environment: "PRODUCTION", serverRole: "Database", os: "Oracle Linux", osVersion: "8.9", cpuCores: 32, memoryGb: 512, storageGb: 8000, isVirtual: false, location: "Dallas DC1" },
        { hostname: "ebsdr01.corp.example.com", ipAddress: "10.60.5.20", environment: "DISASTER_RECOVERY", serverRole: "Database (Data Guard standby)", os: "Oracle Linux", osVersion: "8.9", cpuCores: 32, memoryGb: 512, storageGb: 8000, isVirtual: false, location: "Chicago DC2" },
        { hostname: "ebstst01.corp.example.com", ipAddress: "10.30.4.11", environment: "TEST", serverRole: "All-in-one", os: "Oracle Linux", osVersion: "8.9", cpuCores: 8, memoryGb: 64, storageGb: 2000, location: "Dallas DC1" },
      ] },
      components: { create: [
        { name: "Oracle Database", componentType: "DATABASE", version: "19c (19.22)", vendor: "Oracle", endOfSupport: rel(480) },
        { name: "Oracle WebLogic Server", componentType: "APPLICATION_SERVER", version: "10.3.6", vendor: "Oracle", endOfSupport: rel(-400), notes: "Bundled with EBS; covered by EBS support." },
        { name: "Oracle HTTP Server", componentType: "WEB_SERVER", version: "10.1.3", vendor: "Oracle" },
        { name: "Concurrent Manager", componentType: "SCHEDULED_JOB", notes: "Month-end close jobs" },
      ] },
      integrations: { create: [
        { name: "Bank positive pay", direction: "OUTBOUND", protocol: "SFTP", targetSystem: "First National Bank", authMethod: "SSH key + PGP", frequency: "Daily 6pm" },
        { name: "Coupa invoices", direction: "INBOUND", protocol: "REST", targetSystem: "Coupa", authMethod: "OAuth 2.0", frequency: "Hourly" },
      ] },
      securityProfile: { create: {
        authenticationMethod: "Oracle Access Manager → Entra ID", ssoEnabled: true, mfaEnforced: false, privilegedAccessMgmt: true, encryptionAtRest: true, encryptionInTransit: true,
        riskRating: "HIGH", complianceScopes: "SOX", lastPenTestDate: rel(-420), lastVulnScanDate: rel(-9), lastAccessReviewDate: rel(-40),
        notes: "MFA not enforced for forms-based access; remediation planned with OAM upgrade.",
      } },
      ports: { create: [
        { port: "443", protocol: "TCP", direction: "INBOUND", service: "HTTPS", source: "Corporate network", justification: "User access" },
        { port: "1521", protocol: "TCP", direction: "INBOUND", service: "Oracle SQL*Net", source: "10.20.4.0/24", justification: "App tier to DB" },
        { port: "22", protocol: "TCP", direction: "INBOUND", service: "SSH", source: "PAM jump hosts 10.1.9.0/28", justification: "Administration via CyberArk PSM" },
        { port: "1522", protocol: "TCP", direction: "OUTBOUND", service: "Data Guard redo", destination: "ebsdr01", justification: "DR replication" },
      ] },
      secretRefs: { create: [
        { name: "applmgr SSH key", secretType: "SSH_KEY", vaultName: "CyberArk", vaultUrl: `${vault}/erp/applmgr`, owner: "Priya Natarajan", rotationDays: 180, lastRotatedAt: rel(-60) },
        { name: "APPS schema password", secretType: "DATABASE_CREDENTIAL", vaultName: "CyberArk", vaultUrl: `${vault}/erp/apps`, owner: "Priya Natarajan", rotationDays: 90, lastRotatedAt: rel(-110) },
        { name: "Bank SFTP PGP key", secretType: "CERTIFICATE", vaultName: "CyberArk", vaultUrl: `${vault}/erp/bank-pgp`, owner: "Treasury IT", expiresAt: rel(24) },
        { name: "ebs.corp.example.com TLS certificate", secretType: "CERTIFICATE", vaultName: "Venafi", vaultUrl: "https://venafi.example.com/certs/ebs", expiresAt: rel(130) },
      ] },
    },
    {
      name: "ServiceNow ITSM", vendor: "ServiceNow", version: "Yokohama", category: "IT Service Management", appType: "SAAS",
      lifecycleStatus: "ACTIVE", criticality: "HIGH", hostingModel: "SAAS", dataClassification: "INTERNAL",
      department: "Information Technology", userCount: 640, url: "https://example.service-now.com",
      contacts: { create: [
        { role: "BUSINESS_OWNER", name: "Kevin Brandt", title: "Director, IT Service Delivery", email: "kevin.brandt@example.com" },
        { role: "TECHNICAL_POC", name: "Sofia Alvarez", title: "ServiceNow Platform Owner", email: "sofia.alvarez@example.com" },
        { role: "SUPPORT_POC", name: "Platform Team", email: "snow-platform@example.com" },
      ] },
      contracts: { create: [{
        vendor: "ServiceNow", reseller: "Carahsoft", contractNumber: "SN-ORD-77310", poNumber: "PO-86603", status: "ACTIVE",
        licenseType: "SUBSCRIPTION", licenseMetric: "PER_USER", licenseQuantity: 650, licensesInUse: 702,
        startDate: rel(-300), endDate: rel(65), renewalDate: rel(65), autoRenew: false, noticePeriodDays: 30,
        annualCost: "418000.00", costCenter: "CC-3100", paymentTerms: "Annual", supportLevel: "Enhanced",
      }] },
      integrations: { create: [
        { name: "MID Server discovery", direction: "INBOUND", protocol: "HTTPS", targetSystem: "On-prem MID servers", authMethod: "Basic + mutual TLS", frequency: "Continuous" },
        { name: "Entra ID user sync", direction: "INBOUND", protocol: "REST (Graph)", targetSystem: "Microsoft Entra ID", authMethod: "OAuth 2.0 client credentials", frequency: "Hourly" },
      ] },
      servers: { create: [{ hostname: "snowmid01.corp.example.com", ipAddress: "10.20.9.40", environment: "PRODUCTION", serverRole: "MID Server", os: "Windows Server", osVersion: "2022", cpuCores: 4, memoryGb: 16, storageGb: 120, location: "Dallas DC1" }] },
      securityProfile: { create: { authenticationMethod: "Entra ID SAML", ssoEnabled: true, mfaEnforced: true, encryptionAtRest: true, encryptionInTransit: true, riskRating: "LOW", lastPenTestDate: rel(-120), lastAccessReviewDate: rel(-30) } },
      secretRefs: { create: [{ name: "MID server service account", secretType: "SERVICE_ACCOUNT", vaultName: "CyberArk", vaultUrl: `${vault}/itsm/mid`, owner: "Sofia Alvarez", rotationDays: 90, lastRotatedAt: rel(-20) }] },
      ports: { create: [{ port: "443", protocol: "TCP", direction: "OUTBOUND", service: "HTTPS", source: "snowmid01", destination: "*.service-now.com", justification: "MID server to instance" }] },
    },
    {
      name: "Fleet Dispatch Portal", vendor: null, version: "3.8.2", category: "Operations", appType: "BESPOKE",
      lifecycleStatus: "ACTIVE", criticality: "HIGH", hostingModel: "IAAS", dataClassification: "CONFIDENTIAL",
      department: "Field Operations", userCount: 310, url: "https://dispatch.corp.example.com",
      description: "In-house .NET application for scheduling field technicians and routing service vehicles.",
      contacts: { create: [
        { role: "BUSINESS_OWNER", name: "Tom Becker", title: "Director, Field Operations", email: "tom.becker@example.com" },
        { role: "TECHNICAL_POC", name: "Aisha Khan", title: "Lead Software Engineer", email: "aisha.khan@example.com" },
        { role: "SUPPORT_POC", name: "App Dev On-call", email: "appdev-oncall@example.com", phone: "(555) 010-7000" },
      ] },
      servers: { create: [
        { hostname: "vm-dispatch-web-p1", ipAddress: "10.100.2.4", environment: "PRODUCTION", serverRole: "Web / API", os: "Windows Server", osVersion: "2022", cpuCores: 4, memoryGb: 16, storageGb: 128, location: "Azure South Central US" },
        { hostname: "vm-dispatch-web-p2", ipAddress: "10.100.2.5", environment: "PRODUCTION", serverRole: "Web / API", os: "Windows Server", osVersion: "2022", cpuCores: 4, memoryGb: 16, storageGb: 128, location: "Azure South Central US" },
        { hostname: "sql-dispatch-p", ipAddress: "10.100.3.10", environment: "PRODUCTION", serverRole: "Database", os: "Windows Server", osVersion: "2022", cpuCores: 8, memoryGb: 64, storageGb: 1024, location: "Azure South Central US" },
        { hostname: "vm-dispatch-uat", ipAddress: "10.110.2.4", environment: "STAGING", serverRole: "All-in-one", os: "Windows Server", osVersion: "2022", cpuCores: 4, memoryGb: 16, storageGb: 256, location: "Azure South Central US" },
      ] },
      components: { create: [
        { name: ".NET", componentType: "RUNTIME", version: "8.0 LTS", vendor: "Microsoft", endOfSupport: rel(-30), notes: "Upgrade to .NET 10 LTS scheduled." },
        { name: "SQL Server", componentType: "DATABASE", version: "2022 CU14", vendor: "Microsoft", endOfSupport: rel(2100) },
        { name: "IIS", componentType: "WEB_SERVER", version: "10", vendor: "Microsoft" },
        { name: "Dispatch mobile app", componentType: "CLIENT", version: "3.8", notes: "iOS / Android via Intune" },
      ] },
      integrations: { create: [
        { name: "Telematics feed", direction: "INBOUND", protocol: "REST webhook", targetSystem: "Geotab", authMethod: "HMAC signature", frequency: "Real-time" },
        { name: "Work orders", direction: "BIDIRECTIONAL", protocol: "REST", targetSystem: "ServiceNow ITSM", authMethod: "OAuth 2.0", frequency: "Real-time", documentUrl: "https://dev.example.com/apis/dispatch" },
      ] },
      securityProfile: { create: {
        authenticationMethod: "Entra ID OIDC", ssoEnabled: true, mfaEnforced: true, encryptionAtRest: true, encryptionInTransit: true,
        riskRating: "MEDIUM", complianceScopes: "Internal", lastPenTestDate: rel(-500), lastVulnScanDate: rel(-6), lastAccessReviewDate: rel(-150),
        notes: "Pen test overdue; booked for next quarter.",
      } },
      ports: { create: [
        { port: "443", protocol: "TCP", direction: "INBOUND", service: "HTTPS", source: "Azure Front Door", justification: "Web and API" },
        { port: "1433", protocol: "TCP", direction: "INBOUND", service: "SQL Server", source: "10.100.2.0/24", justification: "Web tier to DB" },
        { port: "3389", protocol: "TCP", direction: "INBOUND", service: "RDP", source: "Azure Bastion", justification: "Admin access via Bastion only" },
      ] },
      secretRefs: { create: [
        { name: "Dispatch API client secret", secretType: "CLIENT_SECRET", vaultName: "Azure Key Vault", vaultUrl: `${kv}/secrets/dispatch-api`, owner: "Aisha Khan", expiresAt: rel(18) },
        { name: "Geotab webhook HMAC key", secretType: "API_KEY", vaultName: "Azure Key Vault", vaultUrl: `${kv}/secrets/geotab-hmac`, owner: "Aisha Khan", rotationDays: 365, lastRotatedAt: rel(-100) },
        { name: "Deploy pipeline SSH key", secretType: "SSH_KEY", vaultName: "Azure Key Vault", vaultUrl: `${kv}/keys/dispatch-deploy`, owner: "App Dev", rotationDays: 180, lastRotatedAt: rel(-30) },
      ] },
    },
    {
      name: "Microsoft 365 E5", vendor: "Microsoft", category: "Productivity & Collaboration", appType: "SAAS",
      lifecycleStatus: "ACTIVE", criticality: "MISSION_CRITICAL", hostingModel: "SAAS", dataClassification: "CONFIDENTIAL",
      department: "Information Technology", userCount: 5400,
      contacts: { create: [
        { role: "BUSINESS_OWNER", name: "Grace Kim", title: "CIO", email: "grace.kim@example.com" },
        { role: "TECHNICAL_POC", name: "Ben Okafor", title: "M365 Architect", email: "ben.okafor@example.com" },
        { role: "SUPPORT_POC", name: "Service Desk", email: "servicedesk@example.com", phone: "x1000" },
      ] },
      contracts: { create: [{
        vendor: "Microsoft", reseller: "SHI International", contractNumber: "EA-8812040", poNumber: "PO-85001", status: "ACTIVE",
        licenseType: "ENTERPRISE_AGREEMENT", licenseMetric: "PER_USER", licenseQuantity: 5500, licensesInUse: 5389,
        startDate: rel(-900), endDate: rel(195), renewalDate: rel(195), noticePeriodDays: 90,
        annualCost: "3564000.00", totalContractValue: "10692000.00", costCenter: "CC-3000", paymentTerms: "Annual true-up", supportLevel: "Unified Support",
      }] },
      securityProfile: { create: { authenticationMethod: "Entra ID", ssoEnabled: true, mfaEnforced: true, privilegedAccessMgmt: true, encryptionAtRest: true, encryptionInTransit: true, riskRating: "LOW", complianceScopes: "SOX, GDPR", lastAccessReviewDate: rel(-10) } },
    },
    {
      name: "Salesforce Sales Cloud", vendor: "Salesforce", category: "CRM", appType: "SAAS",
      lifecycleStatus: "ACTIVE", criticality: "HIGH", hostingModel: "SAAS", dataClassification: "CONFIDENTIAL",
      department: "Sales", userCount: 420, url: "https://example.my.salesforce.com",
      contacts: { create: [
        { role: "BUSINESS_OWNER", name: "Megan Price", title: "VP Sales Operations", email: "megan.price@example.com" },
        { role: "TECHNICAL_POC", name: "Luis Ortega", title: "Salesforce Administrator", email: "luis.ortega@example.com" },
      ] },
      contracts: { create: [{
        vendor: "Salesforce", contractNumber: "SF-Q-00421987", status: "ACTIVE", licenseType: "SUBSCRIPTION", licenseMetric: "PER_USER",
        licenseQuantity: 500, licensesInUse: 388, startDate: rel(-200), endDate: rel(165), renewalDate: rel(165), autoRenew: true, noticePeriodDays: 30,
        annualCost: "540000.00", costCenter: "CC-5200", supportLevel: "Premier",
      }] },
      integrations: { create: [{ name: "Opportunities to data warehouse", direction: "OUTBOUND", protocol: "Bulk API", targetSystem: "Snowflake", authMethod: "JWT bearer", frequency: "Nightly" }] },
      securityProfile: { create: { authenticationMethod: "Entra ID SAML", ssoEnabled: true, mfaEnforced: true, encryptionAtRest: true, encryptionInTransit: true, riskRating: "MEDIUM", complianceScopes: "GDPR, CCPA", lastAccessReviewDate: rel(-200) } },
      secretRefs: { create: [{ name: "Snowflake connector certificate", secretType: "CERTIFICATE", vaultName: "Azure Key Vault", vaultUrl: `${kv}/certificates/sfdc-snowflake`, owner: "Data Engineering", expiresAt: rel(-5) }] },
    },
    {
      name: "Kronos Workforce Central", vendor: "UKG", version: "8.1.16", category: "Time & Attendance", appType: "COMMERCIAL",
      lifecycleStatus: "SUNSETTING", criticality: "HIGH", hostingModel: "ON_PREMISES", dataClassification: "CONFIDENTIAL",
      department: "Human Resources", userCount: 3100,
      description: "Being replaced by Workday Time Tracking. Decommission targeted after year-end payroll.",
      contacts: { create: [
        { role: "BUSINESS_OWNER", name: "Dana Whitfield", title: "VP, People Operations", email: "dana.whitfield@example.com" },
        { role: "TECHNICAL_POC", name: "Greg Mills", title: "Systems Administrator", email: "greg.mills@example.com" },
      ] },
      contracts: { create: [{
        vendor: "UKG", contractNumber: "KR-55-10442", status: "ACTIVE", licenseType: "PERPETUAL", licenseMetric: "PER_USER", licenseQuantity: 3500, licensesInUse: 3020,
        startDate: rel(-4000), renewalDate: rel(22), autoRenew: true, noticePeriodDays: 60, annualCost: "96500.00", costCenter: "CC-2100", supportLevel: "Standard",
        maintenanceEndDate: rel(22), notes: "Notice deadline has passed: will auto-renew one more year unless negotiated.",
      }] },
      servers: { create: [
        { hostname: "krnapp01.corp.example.com", ipAddress: "10.20.6.30", environment: "PRODUCTION", serverRole: "Application", os: "Windows Server", osVersion: "2016", cpuCores: 8, memoryGb: 32, storageGb: 300, location: "Dallas DC1" },
        { hostname: "krnsql01.corp.example.com", ipAddress: "10.20.6.31", environment: "PRODUCTION", serverRole: "Database", os: "Windows Server", osVersion: "2016", cpuCores: 8, memoryGb: 64, storageGb: 800, location: "Dallas DC1" },
      ] },
      components: { create: [
        { name: "SQL Server", componentType: "DATABASE", version: "2016 SP3", vendor: "Microsoft", endOfSupport: rel(-160) },
        { name: "Apache Tomcat", componentType: "APPLICATION_SERVER", version: "8.5", vendor: "Apache", endOfSupport: rel(-600) },
        { name: "InTouch time clocks", componentType: "CLIENT", version: "DX", vendor: "UKG", notes: "212 clocks across sites" },
      ] },
      securityProfile: { create: { authenticationMethod: "Local accounts + LDAP", ssoEnabled: false, mfaEnforced: false, encryptionAtRest: false, encryptionInTransit: true, riskRating: "HIGH", lastVulnScanDate: rel(-35), notes: "Windows 2016 / SQL 2016 out of support. Accepted risk until decommission (RA-2026-14)." } },
      ports: { create: [
        { port: "443", protocol: "TCP", direction: "INBOUND", service: "HTTPS", source: "Corporate network" },
        { port: "3001", protocol: "TCP", direction: "INBOUND", service: "Clock communication", source: "Clock VLANs 10.80.0.0/16", justification: "Time clocks to server" },
        { port: "1433", protocol: "TCP", direction: "INBOUND", service: "SQL Server", source: "krnapp01" },
      ] },
      secretRefs: { create: [{ name: "kronos_svc account", secretType: "SERVICE_ACCOUNT", vaultName: "CyberArk", vaultUrl: `${vault}/hr/kronos-svc`, owner: "Greg Mills", rotationDays: 90, lastRotatedAt: rel(-240) }] },
    },
    {
      name: "Tableau Server", vendor: "Salesforce (Tableau)", version: "2025.1", category: "Analytics & BI", appType: "COMMERCIAL",
      lifecycleStatus: "ACTIVE", criticality: "MEDIUM", hostingModel: "IAAS", dataClassification: "CONFIDENTIAL",
      department: "Finance", userCount: 260,
      contacts: { create: [{ role: "TECHNICAL_POC", name: "Nina Shah", title: "BI Engineer", email: "nina.shah@example.com" }] },
      contracts: { create: [{
        vendor: "Tableau", contractNumber: "TB-2024-3310", status: "ACTIVE", licenseType: "SUBSCRIPTION", licenseMetric: "PER_USER",
        licenseQuantity: 300, licensesInUse: 131, startDate: rel(-280), endDate: rel(85), renewalDate: rel(85), noticePeriodDays: 45,
        annualCost: "88200.00", costCenter: "CC-1150", notes: "Under-used. Consider right-sizing to 175 seats.",
      }] },
      servers: { create: [{ hostname: "vm-tableau-p1", ipAddress: "10.100.8.12", environment: "PRODUCTION", serverRole: "Tableau Server (single node)", os: "Ubuntu", osVersion: "22.04 LTS", cpuCores: 16, memoryGb: 128, storageGb: 512, location: "Azure South Central US" }] },
    },
    {
      name: "Legacy Claims Tracker", vendor: null, version: "1.4", category: "Risk & Insurance", appType: "PROPRIETARY",
      lifecycleStatus: "RETIRED", criticality: "LOW", hostingModel: "ON_PREMISES", dataClassification: "CONFIDENTIAL",
      department: "Risk Management",
      description: "Access/VB6 application retired after migration to the risk platform. Retained read-only for records.",
      contacts: { create: [{ role: "BUSINESS_OWNER", name: "Carol Nguyen", title: "Risk Manager", email: "carol.nguyen@example.com" }] },
      servers: { create: [{ hostname: "filesrv03.corp.example.com", environment: "PRODUCTION", serverRole: "File share (archive)", os: "Windows Server", osVersion: "2019", location: "Dallas DC1" }] },
    },
    {
      name: "Adobe Acrobat Pro", vendor: "Adobe", category: "Productivity & Collaboration", appType: "SAAS",
      lifecycleStatus: "ACTIVE", criticality: "LOW", hostingModel: "SAAS", department: "Information Technology", userCount: 900,
      contracts: { create: [{
        vendor: "Adobe", reseller: "CDW", contractNumber: "VIP-7731-0098", poNumber: "PO-88001", status: "ACTIVE", licenseType: "SUBSCRIPTION", licenseMetric: "PER_USER",
        licenseQuantity: 900, licensesInUse: 874, startDate: rel(-335), endDate: rel(30), renewalDate: rel(30), autoRenew: true, annualCost: "180900.00", costCenter: "CC-3000",
      }] },
    },
    {
      name: "Splunk Enterprise", vendor: "Splunk (Cisco)", version: "9.3", category: "Security & Monitoring", appType: "COMMERCIAL",
      lifecycleStatus: "PLANNED", criticality: "HIGH", hostingModel: "HYBRID", dataClassification: "RESTRICTED",
      department: "Information Security",
      description: "Planned replacement for legacy SIEM. Proof of concept in progress.",
      contacts: { create: [
        { role: "BUSINESS_OWNER", name: "Hector Ruiz", title: "CISO", email: "hector.ruiz@example.com" },
        { role: "TECHNICAL_POC", name: "Ivy Chen", title: "Security Engineer", email: "ivy.chen@example.com" },
      ] },
      securityProfile: { create: { authenticationMethod: "Entra ID SAML (planned)", ssoEnabled: true, mfaEnforced: true, riskRating: "MEDIUM", complianceScopes: "SOX, PCI" } },
    },
  ];
}

export async function loadSampleData(db: PrismaClient) {
  let created = 0;
  for (const app of sampleApplications()) {
    const exists = await db.application.findFirst({ where: { name: app.name, vendor: (app.vendor as string | null) ?? null } });
    if (exists) continue;
    await db.application.create({ data: { ...app, isSample: true } });
    created++;
  }
  return created;
}

export async function clearSampleData(db: PrismaClient) {
  const { count } = await db.application.deleteMany({ where: { isSample: true } });
  return count;
}
