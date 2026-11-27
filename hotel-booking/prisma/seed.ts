import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is missing');
}

const adapter = new PrismaMariaDb(databaseUrl);
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminUsername = 'adminTest';
  // In a real production app, you might read this from env vars
  const adminPassword = 'Admin123!';
  
  const existingAdmin = await prisma.users.findUnique({
    where: { username: adminUsername },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    
    const admin = await prisma.users.create({
      data: {
        username: adminUsername,
        password_hash: hashedPassword,
        role: Role.ADMIN,
      },
    });
    console.log(`Admin user created: ${admin.username}`);
  } else {
    console.log(`Admin user already exists: ${existingAdmin.username}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });