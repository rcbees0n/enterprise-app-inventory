-- CreateEnum
CREATE TYPE "AppType" AS ENUM ('COMMERCIAL', 'SAAS', 'BESPOKE', 'PROPRIETARY', 'OPEN_SOURCE');

-- CreateEnum
CREATE TYPE "LifecycleStatus" AS ENUM ('PLANNED', 'ACTIVE', 'SUNSETTING', 'RETIRED');

-- CreateEnum
CREATE TYPE "Criticality" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'MISSION_CRITICAL');

-- CreateEnum
CREATE TYPE "HostingModel" AS ENUM ('ON_PREMISES', 'IAAS', 'PAAS', 'SAAS', 'HYBRID');

-- CreateEnum
CREATE TYPE "DataClassification" AS ENUM ('PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED');

-- CreateEnum
CREATE TYPE "ContactRole" AS ENUM ('BUSINESS_OWNER', 'TECHNICAL_POC', 'SUPPORT_POC', 'EXECUTIVE_SPONSOR', 'VENDOR_ACCOUNT_MANAGER', 'VENDOR_SUPPORT');

-- CreateEnum
CREATE TYPE "LicenseType" AS ENUM ('PERPETUAL', 'SUBSCRIPTION', 'TERM', 'ENTERPRISE_AGREEMENT', 'OPEN_SOURCE', 'FREEWARE', 'INTERNAL');

-- CreateEnum
CREATE TYPE "LicenseMetric" AS ENUM ('PER_USER', 'PER_DEVICE', 'PER_CORE', 'PER_SERVER', 'CONCURRENT', 'SITE', 'ENTERPRISE', 'USAGE_BASED', 'OTHER');

-- CreateEnum
CREATE TYPE "ContractStatus" AS ENUM ('ACTIVE', 'PENDING_RENEWAL', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "Environment" AS ENUM ('PRODUCTION', 'DISASTER_RECOVERY', 'STAGING', 'TEST', 'DEVELOPMENT');

-- CreateEnum
CREATE TYPE "ComponentType" AS ENUM ('APPLICATION_SERVER', 'WEB_SERVER', 'DATABASE', 'MIDDLEWARE', 'CLIENT', 'AGENT', 'RUNTIME', 'LIBRARY', 'SCHEDULED_JOB', 'OTHER');

-- CreateEnum
CREATE TYPE "IntegrationDirection" AS ENUM ('INBOUND', 'OUTBOUND', 'BIDIRECTIONAL');

-- CreateEnum
CREATE TYPE "RiskRating" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "NetworkProtocol" AS ENUM ('TCP', 'UDP', 'TCP_UDP');

-- CreateEnum
CREATE TYPE "TrafficDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "SecretType" AS ENUM ('SSH_KEY', 'API_KEY', 'CERTIFICATE', 'SERVICE_ACCOUNT', 'DATABASE_CREDENTIAL', 'CLIENT_SECRET', 'OTHER');

-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vendor" TEXT,
    "version" TEXT,
    "category" TEXT,
    "appType" "AppType" NOT NULL DEFAULT 'COMMERCIAL',
    "lifecycleStatus" "LifecycleStatus" NOT NULL DEFAULT 'ACTIVE',
    "criticality" "Criticality" NOT NULL DEFAULT 'MEDIUM',
    "hostingModel" "HostingModel",
    "dataClassification" "DataClassification",
    "department" TEXT,
    "userCount" INTEGER,
    "url" TEXT,
    "description" TEXT,
    "notes" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contact" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "role" "ContactRole" NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "organization" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "vendor" TEXT,
    "reseller" TEXT,
    "contractNumber" TEXT,
    "poNumber" TEXT,
    "status" "ContractStatus" NOT NULL DEFAULT 'ACTIVE',
    "licenseType" "LicenseType",
    "licenseMetric" "LicenseMetric",
    "licenseQuantity" INTEGER,
    "licensesInUse" INTEGER,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "renewalDate" TIMESTAMP(3),
    "autoRenew" BOOLEAN NOT NULL DEFAULT false,
    "noticePeriodDays" INTEGER,
    "annualCost" DECIMAL(14,2),
    "totalContractValue" DECIMAL(14,2),
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "costCenter" TEXT,
    "glAccount" TEXT,
    "paymentTerms" TEXT,
    "supportLevel" TEXT,
    "maintenanceEndDate" TIMESTAMP(3),
    "warrantyEndDate" TIMESTAMP(3),
    "documentUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Server" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "hostname" TEXT NOT NULL,
    "ipAddress" TEXT,
    "environment" "Environment" NOT NULL DEFAULT 'PRODUCTION',
    "serverRole" TEXT,
    "os" TEXT,
    "osVersion" TEXT,
    "cpuCores" INTEGER,
    "memoryGb" INTEGER,
    "storageGb" INTEGER,
    "isVirtual" BOOLEAN NOT NULL DEFAULT true,
    "location" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Server_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Component" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "componentType" "ComponentType" NOT NULL DEFAULT 'OTHER',
    "version" TEXT,
    "vendor" TEXT,
    "endOfSupport" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Component_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Integration" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "direction" "IntegrationDirection" NOT NULL DEFAULT 'OUTBOUND',
    "protocol" TEXT,
    "targetSystem" TEXT,
    "endpoint" TEXT,
    "authMethod" TEXT,
    "dataExchanged" TEXT,
    "frequency" TEXT,
    "documentUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Integration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SecurityProfile" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "authenticationMethod" TEXT,
    "ssoEnabled" BOOLEAN NOT NULL DEFAULT false,
    "mfaEnforced" BOOLEAN NOT NULL DEFAULT false,
    "privilegedAccessMgmt" BOOLEAN NOT NULL DEFAULT false,
    "encryptionAtRest" BOOLEAN NOT NULL DEFAULT false,
    "encryptionInTransit" BOOLEAN NOT NULL DEFAULT false,
    "riskRating" "RiskRating",
    "complianceScopes" TEXT,
    "lastPenTestDate" TIMESTAMP(3),
    "lastVulnScanDate" TIMESTAMP(3),
    "lastAccessReviewDate" TIMESTAMP(3),
    "securityReviewUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SecurityProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortRule" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "serverId" TEXT,
    "port" TEXT NOT NULL,
    "protocol" "NetworkProtocol" NOT NULL DEFAULT 'TCP',
    "direction" "TrafficDirection" NOT NULL DEFAULT 'INBOUND',
    "service" TEXT,
    "source" TEXT,
    "destination" TEXT,
    "justification" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SecretReference" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "secretType" "SecretType" NOT NULL DEFAULT 'SSH_KEY',
    "vaultName" TEXT,
    "vaultUrl" TEXT,
    "owner" TEXT,
    "rotationDays" INTEGER,
    "lastRotatedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SecretReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "externalId" TEXT,
    "userName" TEXT NOT NULL,
    "email" TEXT,
    "displayName" TEXT,
    "givenName" TEXT,
    "familyName" TEXT,
    "jobTitle" TEXT,
    "department" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "provisioned" BOOLEAN NOT NULL DEFAULT false,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Group" (
    "id" TEXT NOT NULL,
    "externalId" TEXT,
    "displayName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupMember" (
    "groupId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "GroupMember_pkey" PRIMARY KEY ("groupId","userId")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorEmail" TEXT NOT NULL,
    "actorName" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "applicationId" TEXT,
    "summary" TEXT,
    "changes" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Application_lifecycleStatus_idx" ON "Application"("lifecycleStatus");

-- CreateIndex
CREATE UNIQUE INDEX "Application_name_vendor_key" ON "Application"("name", "vendor");

-- CreateIndex
CREATE INDEX "Contact_applicationId_idx" ON "Contact"("applicationId");

-- CreateIndex
CREATE INDEX "Contract_applicationId_idx" ON "Contract"("applicationId");

-- CreateIndex
CREATE INDEX "Contract_renewalDate_idx" ON "Contract"("renewalDate");

-- CreateIndex
CREATE INDEX "Server_applicationId_idx" ON "Server"("applicationId");

-- CreateIndex
CREATE INDEX "Component_applicationId_idx" ON "Component"("applicationId");

-- CreateIndex
CREATE INDEX "Integration_applicationId_idx" ON "Integration"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX "SecurityProfile_applicationId_key" ON "SecurityProfile"("applicationId");

-- CreateIndex
CREATE INDEX "PortRule_applicationId_idx" ON "PortRule"("applicationId");

-- CreateIndex
CREATE INDEX "SecretReference_applicationId_idx" ON "SecretReference"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX "User_externalId_key" ON "User"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "User_userName_key" ON "User"("userName");

-- CreateIndex
CREATE UNIQUE INDEX "Group_externalId_key" ON "Group"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "Group_displayName_key" ON "Group"("displayName");

-- CreateIndex
CREATE INDEX "AuditLog_applicationId_idx" ON "AuditLog"("applicationId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Server" ADD CONSTRAINT "Server_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Component" ADD CONSTRAINT "Component_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Integration" ADD CONSTRAINT "Integration_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SecurityProfile" ADD CONSTRAINT "SecurityProfile_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortRule" ADD CONSTRAINT "PortRule_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortRule" ADD CONSTRAINT "PortRule_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SecretReference" ADD CONSTRAINT "SecretReference_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupMember" ADD CONSTRAINT "GroupMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupMember" ADD CONSTRAINT "GroupMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
