const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
(async () => {
  const product = await p.product.findFirst({
    where: { slug: "nike-dri-fit-t-shirt" }
  });
  console.log("Nike Product ID:", product?.id);
  await p.$disconnect();
})().catch(e => console.error(e));
