import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbProps {
  title: string;
  items: {
    label: string;
    href?: string;
  }[];
  rightSection?: React.ReactNode;
}

export default function Breadcrumb({ title, items, rightSection }: BreadcrumbProps) {
  return (
    <div className="sticky top-0 z-10 bg-white border border-gray-100 rounded-3xl px-8 py-6 mb-8 shadow-sm transition-all">
      <nav className="flex items-center space-x-2 text-[11px] uppercase tracking-wider font-semibold text-gray-400 mb-1">
        <Link href="/dashboard" className="hover:text-primary transition-colors flex items-center gap-1">
          <Home size={12} />
          <span>Home</span>
        </Link>
        
        {items.map((item, index) => (
          <div key={index} className="flex items-center space-x-2">
            <ChevronRight size={10} className="text-gray-300" />
            {item.href ? (
              <Link href={item.href} className="hover:text-primary transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className="text-gray-500">{item.label}</span>
            )}
          </div>
        ))}
      </nav>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{title}</h1>
        </div>
        {rightSection && (
          <div className="flex items-center gap-3">
            {rightSection}
          </div>
        )}
      </div>
    </div>
  );
}
