"use server";

import { CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/lib/auth";
import { ROLE_HOME, type ActionResult, type Role } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";

export async function loginAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      ok: false,
      message: "Periksa kembali email dan password Anda.",
      fieldErrors: flattened.fieldErrors,
    };
  }

  const email = parsed.data.email.toLowerCase();

  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      if (error.code === "rate_limited") {
        return {
          ok: false,
          message:
            "Terlalu banyak percobaan login gagal. Silakan coba lagi dalam beberapa menit.",
        };
      }
      if (error.code === "akun_nonaktif") {
        return {
          ok: false,
          message: "Akun Anda tidak aktif. Hubungi atasan Anda.",
        };
      }
      return {
        ok: false,
        message: "Email atau password salah.",
      };
    }

    console.error("Gagal login:", error);
    return {
      ok: false,
      message: "Terjadi kesalahan pada server. Silakan coba lagi.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { role: true },
  });

  const target = user?.role ? ROLE_HOME[user.role as Role] ?? "/" : "/";
  redirect(target);
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
