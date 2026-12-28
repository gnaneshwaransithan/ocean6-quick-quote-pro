import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log("Users already exist. Initial admin setup skipped for security.");
    return;
  }

  const name = process.env.SETUP_ADMIN_NAME?.trim();
  const email = process.env.SETUP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SETUP_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    console.error(
      "Missing required environment variables: SETUP_ADMIN_NAME, SETUP_ADMIN_EMAIL, SETUP_ADMIN_PASSWORD"
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error("SETUP_ADMIN_PASSWORD must be at least 10 characters long.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
      maxDiscountPercent: 100,
      maxRateOverridePercent: 100,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "INITIAL_ADMIN_CREATED",
      entityType: "User",
      entityId: admin.id,
      summary: `Initial Super Admin account created via setup script: ${admin.email}`,
    },
  });

  console.log(`Initial Super Admin created successfully for ${admin.email}`);
}

main()
  .catch((err) => {
    console.error("Admin setup error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
