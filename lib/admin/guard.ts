import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "./session";

/** Текущий администратор или переход на страницу входа. Вызывается в макете и в каждом действии. */
export async function requireAdmin(): Promise<string> {
  const user = await currentAdmin();
  if (!user) redirect("/admin/login");
  return user;
}

export async function currentAdmin(): Promise<string | null> {
  return (await verifySession((await cookies()).get(SESSION_COOKIE)?.value)) ?? null;
}
