import { existsSync } from "node:fs";
import path from "node:path";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/client";

const envPath = path.resolve(process.cwd(), ".env");
if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

const url =
  process.env.TURSO_DATABASE_URL ||
  process.env.DATABASE_URL ||
  "file:./dev.db";
const authToken = process.env.TURSO_AUTH_TOKEN?.trim();

const adapter = new PrismaLibSql({
  url,
  ...(authToken ? { authToken } : {}),
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const existingSuperAdmin = await prisma.user.findFirst({
    where: { role: "SUPER_ADMIN" },
    select: { id: true, email: true },
  });

  if (existingSuperAdmin) {
    console.log(
      `Seed dilewati: Super Admin sudah ada (${existingSuperAdmin.email}).`
    );
    return;
  }

  const name = process.env.SEED_SUPERADMIN_NAME?.trim();
  const email = process.env.SEED_SUPERADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_SUPERADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "SEED_SUPERADMIN_NAME, SEED_SUPERADMIN_EMAIL, dan SEED_SUPERADMIN_PASSWORD wajib diisi di environment."
    );
  }

  if (password.length < 8) {
    throw new Error(
      "SEED_SUPERADMIN_PASSWORD harus memiliki minimal 8 karakter."
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const created = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "SUPER_ADMIN",
      companyId: null,
      branchId: null,
      phone: null,
      salaryType: "MONTHLY",
      baseSalary: 0,
      dailyAllowance: 0,
      isActive: true,
    },
    select: { id: true, email: true, role: true },
  });

  console.log(`Super Admin awal berhasil dibuat: ${created.email}`);
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
