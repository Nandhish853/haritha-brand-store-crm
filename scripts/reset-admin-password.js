const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const newPassword = process.argv[2] || 'AdminPassword123!';
  const targetUsername = process.argv[3] || 'admin';

  console.log(`Setting password for user "${targetUsername}"...`);

  const user = await prisma.user.findUnique({
    where: { username: targetUsername }
  });

  if (!user) {
    console.error(`User "${targetUsername}" not found in database.`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: passwordHash,
      isActive: true
    }
  });

  console.log(`\n✔ Successfully updated password for "${targetUsername}".`);
  console.log(`  Role: ${user.role}`);
  console.log(`  New Password: ${newPassword}`);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
