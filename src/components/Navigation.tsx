'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Store, ShoppingCart, History, BarChart2 } from 'lucide-react';
import { useStore } from '@/store/useStore';

export default function Navigation() {
  const pathname = usePathname();
  const listCount = useStore((state) => state.currentList.length);

  const navItems = [
    { name: 'Catálogo', href: '/', icon: Store },
    { name: 'Lista', href: '/lista', icon: ShoppingCart, badge: listCount },
    { name: 'Historial', href: '/historial', icon: History },
    { name: 'Estadísticas', href: '/estadisticas', icon: BarChart2 },
  ];

  return (
    <nav className="bg-white border-t border-gray-200 fixed bottom-0 w-full z-50 pb-safe">
      <div className="max-w-md mx-auto flex justify-around">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center py-3 px-6 relative transition-colors ${
                isActive ? 'text-emerald-600' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <div className="relative">
                <Icon className={`w-6 h-6 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] mt-1 font-medium ${isActive ? 'font-bold' : ''}`}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
