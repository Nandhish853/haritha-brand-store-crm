const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      passwordHash: true,
      store: {
        select: {
          name: true,
          code: true
        }
      }
    }
  });

  console.log('--- ALL USERS IN DATABASE ---');
  for (const u of users) {
    console.log(`- Username: "${u.username}", Name: "${u.name}", Role: "${u.role}", Active: ${u.isActive}, Store: ${u.store ? u.store.name : 'All Stores'}`);
  }

  const admin = users.find(u => u.role === 'ADMIN');
  if (admin) {
    console.log(`\nAdmin account found:`);
    console.log(`  ID: ${admin.id}`);
    console.log(`  Username: ${admin.username}`);
    console.log(`  Name: ${admin.name}`);
    console.log(`  Email: ${admin.email}`);
    console.log(`  Role: ${admin.role}`);
    console.log(`  Active: ${admin.isActive}`);

    // Check if the default seeded password matches
    const isDefaultSeedMatch = await bcrypt.compare('AdminPassword123!', admin.passwordHash);
    console.log(`  Matches standard initial seed password "AdminPassword123!": ${isDefaultSeedMatch}`);
  } else {
    console.log('\nNo user with role ADMIN found!');
  }
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
