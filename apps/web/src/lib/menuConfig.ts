import { Users, LayoutDashboard, Settings, Trash2, ShieldCheck, KeyRound } from "lucide-react";

export type MenuItem = {
  name: string;
  href: string;
  icon: any;
  permission?: string;
};

export const menuItems: MenuItem[] = [
  { name: "Dashboard",   href: "/dashboard",   icon: LayoutDashboard },
  { name: "Users",       href: "/users",       icon: Users,       permission: "VIEW_USERS" },
  { name: "Roles",       href: "/roles",       icon: ShieldCheck, permission: "VIEW_ROLES" },
  { name: "Permissions", href: "/permissions", icon: KeyRound,    permission: "VIEW_PERMISSIONS" },
  { name: "Recycle Bin", href: "/recycle-bin", icon: Trash2,      permission: "VIEW_RECYCLE_BIN" },
  { name: "Settings",    href: "/settings",    icon: Settings,    permission: "MANAGE_SETTINGS" },
];
