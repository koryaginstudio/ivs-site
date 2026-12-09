"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminIcon } from "./AdminIcon";
import a from "@/app/admin/admin.module.css";

export function SideLink({ href, icon, label, exact = false }: { href: string; icon: string; label: string; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} className={a.navLink} data-active={active || undefined}>
      <AdminIcon name={icon} />
      {label}
    </Link>
  );
}
