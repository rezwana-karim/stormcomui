import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const replacements = {
  'prisma.user.': 'prisma.User.',
  'prisma.customer.': 'prisma.Customer.',
  'prisma.product.': 'prisma.Product.',
  'prisma.store.': 'prisma.Store.',
  'prisma.organization.': 'prisma.Organization.',
  'prisma.membership.': 'prisma.Membership.',
  'prisma.orderItem.': 'prisma.OrderItem.',
  'prisma.productVariant.': 'prisma.ProductVariant.',
  'prisma.category.': 'prisma.Category.',
  'prisma.brand.': 'prisma.Brand.',
  'prisma.webhook.': 'prisma.Webhook.',
  'prisma.account.': 'prisma.Account.',
  'prisma.session.': 'prisma.Session.',
  'prisma.verificationToken.': 'prisma.VerificationToken.',
  'prisma.discount.': 'prisma.Discount.',
  'prisma.review.': 'prisma.Review.',
  'prisma.inventoryLog.': 'prisma.InventoryLog.',
  'prisma.storeStaff.': 'prisma.StoreStaff.',
};

function getAllTsFiles(dir, fileList = []) {
  const files = readdirSync(dir);
  for (const file of files) {
    const filePath = join(dir, file);
    if (statSync(filePath).isDirectory()) {
      getAllTsFiles(filePath, fileList);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const files = getAllTsFiles('src');
let fixedCount = 0;

for (const file of files) {
  let content = readFileSync(file, 'utf8');
  let changed = false;
  
  for (const [oldPattern, newPattern] of Object.entries(replacements)) {
    const regex = new RegExp(oldPattern.replace(/\./g, '\\.'), 'g');
    if (regex.test(content)) {
      content = content.replace(regex, newPattern);
      changed = true;
    }
  }
  
  if (changed) {
    writeFileSync(file, content, 'utf8');
    fixedCount++;
  }
}

console.log(`✅ Fixed ${fixedCount} files`);
