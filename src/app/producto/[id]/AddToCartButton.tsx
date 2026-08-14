'use client';

import { useStore } from '@/store/useStore';
import { Producto } from '@/types/database.types';
import { ShoppingCart } from 'lucide-react';
import { useState } from 'react';

export default function AddToCartButton({ producto }: { producto: Producto }) {
  const addProductToList = useStore((state) => state.addProductToList);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addProductToList(producto, producto.tipo_venta === 'peso' ? 0.5 : 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="fixed bottom-16 left-0 w-full z-30 pb-4 px-4 bg-gradient-to-t from-white via-white to-transparent pt-8">
      <div className="max-w-md mx-auto">
        <button 
          onClick={handleAdd}
          className={`w-full py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 ${
            added 
              ? 'bg-gray-800 text-white shadow-gray-400/50' 
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
          }`}
        >
          <ShoppingCart className="w-6 h-6" />
          {added ? '¡Añadido a la lista!' : 'Añadir a la lista'}
        </button>
      </div>
    </div>
  );
}
