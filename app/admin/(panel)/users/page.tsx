import { directory } from "@/lib/admin/accounts";
import { requireAdmin } from "@/lib/admin/guard";
import { AdminUsers } from "@/components/admin/AdminUsers";

export default async function UsersPage() {
  const login = await requireAdmin();
  const { data } = await directory();
  const owner = data.users.some((u) => u.login === login && u.owner);
  const rows = data.users
    .filter((u) => owner || u.login === login)
    .map(({ id, login, owner, created }) => ({ id, login, owner, created }));
  return <AdminUsers rows={rows} owner={owner} login={login} />;
}
