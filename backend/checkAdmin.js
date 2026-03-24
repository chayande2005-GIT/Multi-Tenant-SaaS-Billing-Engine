const { PrismaClient } = require('@prisma/client');

(async () => {
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({ where: { email: 'admin@example.com' } });
    console.log('admin user exists', !!user);
    if (user) {
      console.log({ id: user.id, email: user.email, role: user.role });
    }
  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
})();