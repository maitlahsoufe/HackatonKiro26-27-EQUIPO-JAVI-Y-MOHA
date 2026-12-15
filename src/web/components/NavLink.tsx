"use client";

import type { ComponentProps } from "react";
import { Link, usePathname } from "@/i18n/navigation";

export default function NavLink({ href, ...rest }: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  const active = pathname === href;
  return <Link href={href} aria-current={active ? "page" : undefined} {...rest} />;
}
