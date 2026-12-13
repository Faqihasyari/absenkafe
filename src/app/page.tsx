import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ROLE_HOME, type Role } from "@/lib/constants";

export default async function HomePage() {
  const session = await auth();

  if (!session?.user?.role) {
    redirect("/login");
  }

  redirect(ROLE_HOME[session.user.role as Role] ?? "/login");
}
