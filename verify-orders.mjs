import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const orders = await prisma.order.findMany({
    take: 3,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderNumber: true,
      firstName: true,
      lastName: true,
      email: true,
      totalAmount: true,
      createdAt: true,
    },
  });

  console.log("Recent Orders:");
  console.table(orders);
  
  if (orders.length > 0) {
    console.log("\n✅ Order was successfully created!");
    console.log("Latest Order ID:", orders[0].id);
    console.log("Order Number:", orders[0].orderNumber);
    console.log("Customer:", orders[0].firstName, orders[0].lastName);
    console.log("Total Amount:", orders[0].totalAmount);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
