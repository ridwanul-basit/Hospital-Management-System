import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    include: { role: true },
  });
  console.log('Users and Roles:');
  users.forEach(u => {
    console.log(`- ${u.email}: Role=${u.role.name} (ID=${u.id})`);
  });

  const roles = await prisma.role.findMany();
  console.log('\nAll Roles:');
  roles.forEach(r => {
    console.log(`- ${r.name} (ID=${r.id})`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
