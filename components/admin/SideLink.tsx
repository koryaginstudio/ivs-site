"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminIcon } from "./AdminIcon";
import a from "@/app/admin/admin.module.css";

export function SideLink({ href, icon, label, exact = false, dashed = false }: { href: string; icon: string; label: string; exact?: boolean; dashed?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} className={`${a.navLink} ${dashed ? a.navDashed : ""}`} data-active={active || undefined}>
      <AdminIcon name={icon} />
      {label}
    </Link>
  );
}
