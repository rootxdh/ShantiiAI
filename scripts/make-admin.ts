// Grant a role to an existing user (they must have logged in once).
// Usage: pnpm make-admin 9876543210 [ADMIN|THERAPIST_REVIEWER]
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [identifier, roleArg = "ADMIN"] = process.argv.slice(2);
  if (!identifier) {
    console.error("Usage: pnpm make-admin <phone-or-email> [ADMIN|THERAPIST_REVIEWER]");
    process.exit(1);
  }
  const role = roleArg as Role;
  if (!Object.values(Role).includes(role)) {
    console.error(`Unknown role "${roleArg}". Use ADMIN or THERAPIST_REVIEWER.`);
    process.exit(1);
  }

  const digits = identifier.replace(/[\s()-]/g, "").replace(/^(\+91|91|0)/, "");
  const phone = /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;

  const user = await prisma.user.findFirst({
    where: phone ? { phone } : { email: identifier },
  });
  if (!user) {
    console.error(
      `No user found for ${phone ?? identifier}. They must log in once first.`
    );
    process.exit(1);
  }

  await prisma.user.update({ where: { id: user.id }, data: { role } });
  console.log(`${user.phone ?? user.email} is now ${role}.`);
}

main().finally(() => prisma.$disconnect());
