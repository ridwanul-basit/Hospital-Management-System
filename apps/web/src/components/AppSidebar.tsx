"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import Cookies from "js-cookie";
import { useRouter } from "next/navigation";
import { menuItems } from "@/lib/menuConfig";

export default function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const userPermissions = user?.permissions || [];
  const userRole = user?.role;

  const handleLogout = () => {
    Cookies.remove("jwt_token");
    router.push("/login");
  };

  if (!mounted) return <aside className="w-64 bg-dark-blue min-h-screen" />;

  return (
    <aside className="w-64 bg-dark-blue text-white min-h-screen flex flex-col fixed left-0 top-0 bottom-0 z-50">
      <div className="p-6 text-2xl font-bold text-center border-b border-gray-700">
        Hospital ERP
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {menuItems
          .filter((item) => {
            // Super Admin can see everything
            if (userRole === "SUPER_ADMIN") return true;
            
            // If no permission is required, show it
            if (!item.permission) return true;

            // Check if user has the specific permission
            return userPermissions.includes(item.permission);
          })
          .map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? "bg-primary text-white font-medium"
                  : "text-gray-300 hover:bg-gray-800 hover:text-white"
              }`}
            >
              <Icon size={20} />
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full text-left rounded-lg text-gray-300 hover:bg-red-500/10 hover:text-red-500 transition-colors"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </aside>
  );
}
