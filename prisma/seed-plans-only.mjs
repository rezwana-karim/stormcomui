import pkg from "@prisma/client";
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

async function main() {
  console.log("💳 Seeding subscription plans...");
  
  const plans = await Promise.all([
    prisma.subscriptionPlanModel.create({
      data: {
        name: "Free",
        slug: "free",
        description: "Get started with basic features",
        tier: "FREE",
        monthlyPrice: 0,
        yearlyPrice: 0,
        trialDays: 0,
        gracePeriodDays: 0,
        maxProducts: 10,
        maxStaff: 1,
        storageLimitMb: 100,
        maxOrders: 50,
        posEnabled: false,
        accountingEnabled: false,
        customDomainEnabled: false,
        apiAccessEnabled: false,
        isPublic: true,
        isActive: true,
        sortOrder: 1,
        features: JSON.stringify(["Up to 10 products", "1 staff member", "100MB storage", "Up to 50 orders/month"]),
      },
    }).catch(() => null),
    prisma.subscriptionPlanModel.create({
      data: {
        name: "Basic",
        slug: "basic",
        description: "Perfect for small businesses",
        tier: "BASIC",
        monthlyPrice: 29,
        yearlyPrice: 290,
        trialDays: 14,
        gracePeriodDays: 3,
        maxProducts: 100,
        maxStaff: 3,
        storageLimitMb: 1000,
        maxOrders: 500,
        posEnabled: false,
        accountingEnabled: false,
        customDomainEnabled: false,
        apiAccessEnabled: false,
        isPublic: true,
        isActive: true,
        sortOrder: 2,
        features: JSON.stringify(["Up to 100 products", "3 staff members", "1GB storage", "Up to 500 orders/month", "Email support"]),
      },
    }).catch(() => null),
    prisma.subscriptionPlanModel.create({
      data: {
        name: "Pro",
        slug: "pro",
        description: "Advanced features for growing businesses",
        tier: "PRO",
        monthlyPrice: 79,
        yearlyPrice: 790,
        trialDays: 14,
        gracePeriodDays: 5,
        maxProducts: 1000,
        maxStaff: 10,
        storageLimitMb: 10000,
        maxOrders: 5000,
        posEnabled: true,
        accountingEnabled: true,
        customDomainEnabled: true,
        apiAccessEnabled: false,
        isPublic: true,
        isActive: true,
        sortOrder: 3,
        badge: "Popular",
        features: JSON.stringify(["Up to 1,000 products", "10 staff members", "10GB storage", "Up to 5,000 orders/month", "POS integration", "Accounting features", "Custom domain", "Priority support"]),
      },
    }).catch(() => null),
    prisma.subscriptionPlanModel.create({
      data: {
        name: "Enterprise",
        slug: "enterprise",
        description: "Full-featured solution for large businesses",
        tier: "ENTERPRISE",
        monthlyPrice: 199,
        yearlyPrice: 1990,
        trialDays: 30,
        gracePeriodDays: 7,
        maxProducts: -1,
        maxStaff: -1,
        storageLimitMb: 50000,
        maxOrders: -1,
        posEnabled: true,
        accountingEnabled: true,
        customDomainEnabled: true,
        apiAccessEnabled: true,
        isPublic: true,
        isActive: true,
        sortOrder: 4,
        badge: "Best Value",
        features: JSON.stringify(["Unlimited products", "Unlimited staff members", "50GB storage", "Unlimited orders", "POS integration", "Accounting features", "Custom domain", "API access", "Dedicated support", "SLA guarantee"]),
      },
    }).catch(() => null),
  ]);

  console.log(`✅ Seeded ${plans.filter(Boolean).length} subscription plans`);
}

main()
  .catch((e) => {
    console.error("❌ Error seeding plans:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
