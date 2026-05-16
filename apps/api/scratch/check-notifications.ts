import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.notification.count();
  const recent = await prisma.notification.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
  });
  console.log(`Total notifications: ${count}`);
  console.log('Recent notifications:', JSON.stringify(recent, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
