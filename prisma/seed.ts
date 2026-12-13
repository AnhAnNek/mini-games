import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  const adminUsername = process.env.SEED_ADMIN_USERNAME?.trim() || 'admin';

  if (!adminEmail || !adminPassword) {
    console.log(
      '[seed] Skipping bootstrap admin creation because SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD is not set.',
    );
    return;
  }

  if (adminPassword.length < 12) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 12 characters long.');
  }

  const passwordHash = await argon2.hash(adminPassword, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: 'ADMIN',
      passwordHash,
    },
    create: {
      username: adminUsername,
      displayName: 'Arena Admin',
      email: adminEmail,
      passwordHash,
      isGuest: false,
      role: 'ADMIN',
      preference: {
        create: {
          language: 'VI',
          theme: 'LIGHT',
          preferredVariant: 'CHESS',
        },
      },
    },
  });

  console.log(`[seed] Admin account ensured: ${admin.username} (${admin.id})`);
}

main()
  .catch((error: unknown) => {
    console.error('[seed] Failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
