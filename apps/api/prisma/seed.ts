import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // ─── 1. Permissions ────────────────────────────────────────────────────────
  const permissions = [
    // Users Module
    { action: 'VIEW_USERS',       module: 'Users',       description: 'Can view the list of users' },
    { action: 'CREATE_USERS',     module: 'Users',       description: 'Can create new users' },
    { action: 'EDIT_USERS',       module: 'Users',       description: 'Can edit existing users' },
    { action: 'DELETE_USERS',     module: 'Users',       description: 'Can soft delete users' },

    // Roles Module
    { action: 'VIEW_ROLES',         module: 'Roles',       description: 'Can view the list of roles' },
    { action: 'CREATE_ROLES',       module: 'Roles',       description: 'Can create new roles' },
    { action: 'EDIT_ROLES',         module: 'Roles',       description: 'Can edit existing roles' },
    { action: 'DELETE_ROLES',       module: 'Roles',       description: 'Can delete roles' },

    // Permissions Module
    { action: 'VIEW_PERMISSIONS',   module: 'Permissions', description: 'Can view all permissions' },
    { action: 'CREATE_PERMISSIONS', module: 'Permissions', description: 'Can create new permissions' },
    { action: 'EDIT_PERMISSIONS',   module: 'Permissions', description: 'Can edit existing permissions' },
    { action: 'DELETE_PERMISSIONS', module: 'Permissions', description: 'Can delete permissions' },

    // Recycle Bin Module
    { action: 'VIEW_RECYCLE_BIN',   module: 'Recycle Bin', description: 'Can view deleted records' },
    { action: 'RESTORE_RECORDS',    module: 'Recycle Bin', description: 'Can restore soft-deleted records' },
    { action: 'PERMANENT_DELETE',   module: 'Recycle Bin', description: 'Can permanently delete records' },
  ];

  console.log('🔐 Seeding permissions...');
  for (const p of permissions) {
    await prisma.permission.upsert({
      where: { action: p.action },
      update: p,
      create: p,
    });
  }

  // ─── 2. SUPER_ADMIN Role ───────────────────────────────────────────────────
  console.log('👑 Creating SUPER_ADMIN role...');
  const allPermissions = await prisma.permission.findMany();

  const superAdminRole = await prisma.role.upsert({
    where: { name: 'SUPER_ADMIN' },
    update: {
      description: 'System Administrator with full access',
      permissions: { set: allPermissions.map(p => ({ id: p.id })) },
    },
    create: {
      name: 'SUPER_ADMIN',
      description: 'System Administrator with full access',
      permissions: { connect: allPermissions.map(p => ({ id: p.id })) },
    },
  });

  // ─── 3. Default SUPER_ADMIN User ──────────────────────────────────────────
  // Create default notification subscriptions for SUPER_ADMIN
  const eventTypes = [
    'USER_CREATED', 'USER_UPDATED', 'USER_DELETED',
    'ROLE_CREATED', 'ROLE_UPDATED', 'ROLE_DELETED',
    'PERMISSION_CREATED', 'PERMISSION_UPDATED', 'PERMISSION_DELETED'
  ];

  await prisma.notificationSubscription.createMany({
    data: eventTypes.map(type => ({
      roleId: superAdminRole.id,
      eventType: type,
      isEnabled: true,
    })),
    skipDuplicates: true,
  });

  console.log('👤 Creating default admin user...');
  const hashedPassword = await bcrypt.hash('Admin@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@hospital.com' },
    update: {},
    create: {
      firstName: 'Admin',
      lastName:  'User',
      email:     'admin@hospital.com',
      password:  hashedPassword,
      roleId:    superAdminRole.id,
      status:    'Active',
    },
  });

  console.log('✅ Seeding completed!');
  console.log('─────────────────────────────────────');
  console.log('  Email   : admin@hospital.com');
  console.log('  Password: Admin@123');
  console.log('─────────────────────────────────────');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
