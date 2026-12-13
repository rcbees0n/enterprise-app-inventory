import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import { ROLES, type Role } from "@/lib/roles";
import { devLoginEnabled, entraConfigured, entraIssuer, requireScimProvisioning } from "@/lib/config";
import { findUserByIdentity } from "@/lib/users";

const providers: Provider[] = [];

if (entraConfigured()) {
  // Plain OIDC against the tenant's own authority (login.microsoftonline.us for GCC High).
  // The only outbound calls are OIDC discovery, JWKS and the token exchange with that host;
  // nothing is requested from Microsoft Graph or any other service.
  providers.push({
    id: "microsoft-entra-id",
    name: "Microsoft Entra ID",
    type: "oidc",
    issuer: entraIssuer()!,
    clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
    clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
    authorization: { params: { scope: "openid profile email" } },
    checks: ["pkce", "state", "nonce"],
    profile(profile) {
      return {
        id: (profile.oid as string) ?? profile.sub,
        name: profile.name as string,
        email: ((profile.email as string) ?? (profile.preferred_username as string))?.toLowerCase(),
        image: null,
      };
    },
  });
}

if (devLoginEnabled()) {
  providers.push(
    Credentials({
      id: "dev",
      name: "Developer login",
      credentials: {
        name: { label: "Name" },
        email: { label: "Email" },
        role: { label: "Role" },
      },
      authorize(credentials) {
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const role = String(credentials?.role ?? "VIEWER") as Role;
        if (!email || !ROLES.includes(role)) return null;
        return { id: `dev:${email}`, email, name: String(credentials?.name || email), role } as never;
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "dev") return true;
      const identity = {
        userName: String(profile?.preferred_username ?? user.email ?? "").toLowerCase(),
        email: user.email?.toLowerCase() ?? null,
        oid: (profile?.oid as string | undefined) ?? null,
      };
      if (!identity.userName) return false;

      const existing = await findUserByIdentity(identity);
      if (existing && !existing.active) return "/signin?error=Deactivated";
      if (!existing && requireScimProvisioning()) return "/signin?error=NotProvisioned";

      if (existing) {
        await prisma.user.update({ where: { id: existing.id }, data: { lastLoginAt: new Date() } });
      } else {
        await prisma.user.create({
          data: {
            userName: identity.userName,
            email: identity.email,
            displayName: user.name ?? null,
            provisioned: false,
            lastLoginAt: new Date(),
          },
        });
      }
      return true;
    },
    async jwt({ token, account, profile, user }) {
      if (account) {
        token.provider = account.provider;
        if (account.provider === "dev") {
          token.devRole = (user as { role?: Role }).role ?? "VIEWER";
          token.userName = user.email;
        } else {
          token.appRoles = (profile?.roles as string[] | undefined) ?? [];
          token.oid = profile?.oid ?? null;
          token.userName = String(profile?.preferred_username ?? user?.email ?? "").toLowerCase();
        }
      }
      return token;
    },
    async session({ session, token }) {
      const s = session as typeof session & { identity: Record<string, unknown> };
      s.identity = {
        provider: token.provider,
        userName: token.userName,
        oid: token.oid ?? null,
        appRoles: token.appRoles ?? [],
        devRole: token.devRole ?? null,
      };
      return s;
    },
  },
});
