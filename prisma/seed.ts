import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

// Helper to generate a unique SHA-256-like hash
const generateHash = () => faker.string.alphanumeric({ length: 64 });

async function main() {
  console.log('Starting seed...');

  // Create a tenant Account
  const account = await prisma.account.create({
    data: {
      name: `${faker.company.name()} (Seed)`,
    },
  });

  console.log(`Created Account: ${account.name} (${account.id})`);

  console.log('Generating 1000 customers...');
  const customersData = [];
  for (let i = 0; i < 1000; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const email = faker.internet.email({ firstName, lastName, provider: 'example.com' });
    
    // We use timezone as a proxy for region/city since schema doesn't have a city field.
    // However, we'll pick different timezones to fulfill "different cities" requirement.
    const timezone = faker.location.timeZone();
    
    customersData.push({
      accountId: account.id,
      firstName,
      lastName,
      email,
      emailHash: generateHash(),
      phone: faker.phone.number(),
      // Ensure pseudo-unique normalized phone
      phoneNormalized: `+1${faker.string.numeric(10)}_${i}`, 
      timezone,
      createdAt: faker.date.past({ years: 1 }),
      updatedAt: new Date(),
    });
  }

  await prisma.customer.createMany({
    data: customersData,
    skipDuplicates: true,
  });

  const createdCustomers = await prisma.customer.findMany({
    where: { accountId: account.id },
    select: { id: true },
  });

  console.log('Generating 5000 orders...');
  const ordersData = [];
  
  // We want different order frequencies. 
  // Let's designate 10% of customers as VIPs who get more orders.
  const vipCustomers = createdCustomers.slice(0, 100);
  const regularCustomers = createdCustomers.slice(100);

  for (let i = 0; i < 5000; i++) {
    // 60% of orders go to VIPs
    const isVipOrder = Math.random() < 0.6;
    const customer = isVipOrder 
      ? faker.helpers.arrayElement(vipCustomers) 
      : faker.helpers.arrayElement(regularCustomers);

    const orderDate = faker.date.recent({ days: 365 });
    
    // Different spending ranges via randomized line items
    const itemCount = faker.number.int({ min: 1, max: 4 });
    const lineItems = Array.from({ length: itemCount }).map(() => ({
      productId: faker.string.uuid(),
      sku: faker.string.alphanumeric(8).toUpperCase(),
      name: faker.commerce.productName(),
      qty: faker.number.int({ min: 1, max: 3 }),
      unitPrice: parseFloat(faker.commerce.price({ min: 10, max: 300 })),
      total: 0,
    }));

    let total = 0;
    lineItems.forEach((item) => {
      item.total = item.qty * item.unitPrice;
      total += item.total;
    });

    ordersData.push({
      accountId: account.id,
      customerId: customer.id,
      externalId: `ext_${faker.string.uuid()}`,
      source: faker.helpers.arrayElement(['shopify', 'woocommerce', 'custom']),
      status: faker.helpers.arrayElement(['pending', 'paid', 'shipped', 'cancelled', 'refunded']),
      total,
      currency: 'USD',
      lineItems,
      createdAt: orderDate,
      updatedAt: orderDate,
    });
  }

  // Create orders in chunks to avoid large payload limits
  const chunkSize = 1000;
  for (let i = 0; i < ordersData.length; i += chunkSize) {
    const chunk = ordersData.slice(i, i + chunkSize);
    await prisma.order.createMany({
      data: chunk,
    });
  }

  console.log('Recomputing customer aggregates (LTV, order count)...');
  
  const customerStats = new Map(); // customerId -> { total: number, count: number }
  
  for (const order of ordersData) {
    if (!customerStats.has(order.customerId)) {
      customerStats.set(order.customerId, { total: 0, count: 0 });
    }
    const stat = customerStats.get(order.customerId);
    stat.total += order.total;
    stat.count += 1;
  }

  // Batch update customers
  // Doing them sequentially is fine for a seed script of this size
  let updatedCount = 0;
  for (const [id, stat] of customerStats.entries()) {
    await prisma.customer.update({
      where: { id },
      data: {
        totalLTV: stat.total,
        orderCount: stat.count,
        averageOrderValue: stat.total / stat.count,
      },
    });
    updatedCount++;
    if (updatedCount % 200 === 0) {
      console.log(`Updated ${updatedCount} customers...`);
    }
  }

  console.log('Seed completed successfully! Generated:');
  console.log(`- 1 Account`);
  console.log(`- 1000 Customers`);
  console.log(`- 5000 Orders`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
