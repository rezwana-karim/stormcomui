import type { NextAuthOptions } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import EmailProvider from "next-auth/providers/email";
import CredentialsProvider from "next-auth/providers/credentials";
import { Resend } from "resend";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { ORG_ROLE_PRIORITY, STORE_ROLE_PRIORITY } from "@/lib/constants";
import type { Role, AccountStatus } from "@prisma/client";

const fromEmail = process.env.EMAIL_FROM ?? "no-reply@example.com";

// Lazy initialization to avoid build-time errors when RESEND_API_KEY is not set
let resendClient: Resend | null = null;
const getResend = (): Resend | null => {
  if (!resendClient) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn('[auth] RESEND_API_KEY not set. Email verification will be logged to console.');
      return null;
    }
    resendClient = new Resend(apiKey);
  }
  return resendClient;
};

/**
 * Maximum number of memberships and store staff records to fetch during JWT token creation.
 * We only need the highest-priority record, but fetch a few extras for proper sorting.
 * Configurable via environment variable for different deployment scenarios.
 */
const MAX_JWT_MEMBERSHIP_FETCH = parseInt(process.env.MAX_JWT_MEMBERSHIP_FETCH || '10', 10);

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  session: { strategy: "jwt" },
  providers: [
    // Email magic link provider (for production)
    EmailProvider({
      from: fromEmail,
      async sendVerificationRequest({ identifier, url }) {
        const { host } = new URL(url);
        const resendInstance = getResend();
        if (!resendInstance) {
          console.warn(`[auth] RESEND_API_KEY not set. Dev magic link for ${identifier}: ${url}`);
          return;
        }
        const result = await resendInstance.emails.send({
          from: fromEmail,
          to: identifier,
          subject: `Sign in to ${host}`,
          html: `<!doctype html><html><body><p>Sign in to <strong>${host}</strong></p><p><a href="${url}">Click here to sign in</a></p><p>If you did not request this, you can safely ignore this email.</p></body></html>`,
          text: `Sign in to ${host}\n${url}\n\n`,
        });
        if (result.error) {
          throw new Error(result.error.message);
        }
      },
      normalizeIdentifier(identifier) {
        const [local, domain] = identifier.toLowerCase().trim().split("@");
        if (domain === "gmail.com") return `${local.replace(/\./g, "")}@${domain}`;
        return `${local}@${domain}`;
      },
    }),
    // Password authentication provider (for development and testing)
    CredentialsProvider({
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "you@example.com" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password required");
        }

        // Normalize email using the same logic as EmailProvider
        const [local, domain] = credentials.email.toLowerCase().trim().split("@");
        const normalizedEmail = domain === "gmail.com" 
          ? `${local.replace(/\./g, "")}@${domain}`
          : `${local}@${domain}`;

        // Find user by normalized email
        const user = await prisma.user.findUnique({
          where: { email: normalizedEmail }
        });

        if (!user || !user.passwordHash) {
          throw new Error("Invalid email or password");
        }

        // Verify password with timing-safe comparison
        const isValid = await bcrypt.compare(credentials.password, user.passwordHash);

        if (!isValid) {
          throw new Error("Invalid email or password");
        }

        // Check account status - only allow APPROVED users and Super Admins to sign in
        if (!user.isSuperAdmin && user.accountStatus !== 'APPROVED') {
          if (user.accountStatus === 'PENDING') {
            throw new Error("Your account is pending approval. Please wait for admin review.");
          }
          if (user.accountStatus === 'REJECTED') {
            throw new Error("Your account application was not approved. Please contact support.");
          }
          if (user.accountStatus === 'SUSPENDED') {
            throw new Error("Your account has been suspended. Please contact support.");
          }
          if (user.accountStatus === 'DELETED') {
            throw new Error("This account has been deleted.");
          }
        }

        // Return user object with isSuperAdmin field
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          isSuperAdmin: user.isSuperAdmin || false,
        };
      }
    }),
  ],
  pages: {
    signIn: "/login",
    verifyRequest: "/verify-email",
  },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    /**
     * JWT Callback - Token Enrichment & Role Caching
     * 
     * OPTIMIZATION: User context (roles, permissions, memberships) is fetched and
     * cached in the JWT token during sign-in and explicit update triggers. This
     * reduces database queries from every session access to only:
     * - Initial sign-in
     * - Explicit update trigger (via `update()` from useSession)
     * - Token missing context (backward compatibility)
     * 
     * JWT SECRET ROTATION STRATEGY:
     * When rotating NEXTAUTH_SECRET, existing tokens will become invalid because
     * they cannot be verified with the new secret. This means:
     * 
     * 1. All users will be signed out when the secret changes
     * 2. Cached permissions in tokens won't reflect role changes until next sign-in
     * 
     * To handle role changes in real-time:
     * - Use `update()` from useSession() hook to force token refresh
     * - Call `update()` after role/permission changes in admin UI
     * 
     * For zero-downtime secret rotation:
     * - Use NEXTAUTH_SECRET_LEGACY to specify the old secret
     * - NextAuth will try the new secret first, then fall back to legacy
     * - Remove legacy secret after all tokens have naturally expired
     * 
     * @see https://next-auth.js.org/configuration/options#secret
     */
    async jwt({ token, user, trigger }) {
      // Initial sign-in: Enrich token with user context
      if (user) {
        token.sub = user.id;
        token.isSuperAdmin = (user as { isSuperAdmin?: boolean }).isSuperAdmin || false;
      }
      
      // Fetch user context only when:
      // 1. Initial sign-in (user exists)
      // 2. Explicit update trigger (role change, etc.)
      // 3. Token doesn't have context yet (backward compatibility)
      const needsFetch = user || trigger === "update" || !token.contextLoaded;
      
      if (needsFetch && token.sub) {
        const userId = token.sub;
        // Limit memberships and storeStaff queries to prevent expensive queries
        // for users with many memberships. We only need the highest-priority
        // membership/staff record, but fetch a few extras for sorting.
        const dbUser = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            isSuperAdmin: true,
            accountStatus: true,
            memberships: {
              select: {
                role: true,
                organizationId: true,
                createdAt: true,
                organization: {
                  select: {
                    store: {
                      select: { id: true },
                    },
                  },
                },
              },
              orderBy: { createdAt: 'desc' },
              take: MAX_JWT_MEMBERSHIP_FETCH,
            },
            storeStaff: {
              where: { isActive: true },
              select: {
                role: true,
                storeId: true,
                createdAt: true,
              },
              orderBy: { createdAt: 'desc' },
              take: MAX_JWT_MEMBERSHIP_FETCH,
            },
          },
        });

        if (dbUser) {
          // Prioritize memberships using shared priority constants
          const sortedMemberships = [...dbUser.memberships].sort((a, b) => {
            const priorityDiff = (ORG_ROLE_PRIORITY[b.role] || 0) - (ORG_ROLE_PRIORITY[a.role] || 0);
            if (priorityDiff !== 0) return priorityDiff;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });

          // Prioritize store staff using shared priority constants
          const sortedStoreStaff = [...dbUser.storeStaff].sort((a, b) => {
            const priorityDiff = (STORE_ROLE_PRIORITY[b.role || ''] || 0) - (STORE_ROLE_PRIORITY[a.role || ''] || 0);
            if (priorityDiff !== 0) return priorityDiff;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });

          const membership = sortedMemberships[0];
          const storeStaff = sortedStoreStaff[0];

          // Store essential context in JWT token
          token.isSuperAdmin = dbUser.isSuperAdmin;
          token.accountStatus = dbUser.accountStatus;
          token.organizationRole = membership?.role ?? undefined;
          token.organizationId = membership?.organizationId ?? undefined;
          token.storeRole = storeStaff?.role ?? undefined;
          token.storeId = storeStaff?.storeId || membership?.organization?.store?.id;

          // Compute permissions and cache in token
          const { getPermissions } = await import('./permissions');
          let permissions: string[] = [];
          
          if (dbUser.isSuperAdmin) {
            permissions = ['*'];
          } else {
            const effectiveRole = storeStaff?.role || membership?.role;
            if (effectiveRole) {
              permissions = getPermissions(effectiveRole);
            }
          }
          
          token.permissions = permissions;
          token.contextLoaded = true; // Mark that context has been loaded
        }
      }
      
      return token;
    },
    async session({ session, token }) {
      // Session callback now ONLY reads from token - NO DATABASE QUERIES
      if (session.user && token?.sub) {
        (session.user as typeof session.user & { id: string }).id = token.sub;
        session.user.isSuperAdmin = (token.isSuperAdmin as boolean) ?? false;
        session.user.accountStatus = token.accountStatus as AccountStatus | undefined;
        session.user.organizationRole = token.organizationRole as Role | undefined;
        session.user.organizationId = token.organizationId as string | undefined;
        session.user.storeRole = token.storeRole as Role | undefined;
        session.user.storeId = token.storeId as string | undefined;
        session.user.permissions = (token.permissions as string[]) ?? [];
      }
      return session;
    },
  },
};

