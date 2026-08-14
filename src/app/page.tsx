'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Producto } from '@/types/database.types';
import { Search, Plus } from 'lucide-react';
import { useStore } from '@/store/useStore';

export default function Home() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const addProductToList = useStore((state) => state.addProductToList);

  useEffect(() => {
    fetchProductos();
  }, []);

  const fetchProductos = async () => {
    try {
      let allData: Producto[] = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;

      while (hasMore) {
        const { data, error } = await supabase
          .from('productos')
          .select('*')
          .order('nombre')
          .range(page * pageSize, (page + 1) * pageSize - 1);

        if (error) throw error;
        
        if (data) {
          allData = [...allData, ...data];
          if (data.length < pageSize) {
            hasMore = false;
          } else {
            page++;
          }
        } else {
          hasMore = false;
        }
      }
      setProductos(allData);
    } catch (e) {
      console.error('Error fetching productos:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const categories = useMemo(() => {
    const cats = new Set(productos.map((p) => p.categoria).filter(Boolean));
    return Array.from(cats).sort() as string[];
  }, [productos]);

  const filteredProductos = useMemo(() => {
    return productos.filter((p) => {
      const matchesSearch = p.nombre.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory ? p.categoria === selectedCategory : true;
      return matchesSearch && matchesCategory;
    });
  }, [productos, searchTerm, selectedCategory]);

  return (
    <div className="flex flex-col h-full bg-gray-50 pb-8">
      <div className="p-4 border-b border-gray-100 bg-white sticky top-0 z-10 shadow-sm">
        <h2 className="text-lg font-bold text-gray-800 mb-3">Catálogo</h2>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar productos..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Barra de Categorías */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4 snap-x">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`snap-start whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                selectedCategory === null
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`snap-start whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                  selectedCategory === cat
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-3">
          {isLoading ? (
            <div className="col-span-full py-20 flex flex-col items-center justify-center space-y-4">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-emerald-500 rounded-full animate-spin"></div>
              <span className="text-gray-500 font-medium text-sm animate-pulse">Cargando catálogo...</span>
            </div>
          ) : (
            <>
              {filteredProductos.map((product) => (
                <div
                  key={product.id}
                  className="relative group bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                >
                  <a href={`/producto/${product.id}`} className="block flex-1 flex flex-col cursor-pointer pb-2">
                    <div className="h-28 w-full bg-gray-100 relative">
                      {product.imagen_url ? (
                        <img src={product.imagen_url} alt={product.nombre} className="w-full h-full object-cover mix-blend-multiply" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">Sin foto</div>
                      )}
                      {product.tipo_venta === 'peso' && (
                        <span className="absolute top-2 left-2 bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                          Al peso
                        </span>
                      )}
                    </div>
                    <div className="px-3 pt-3 flex-1 flex flex-col">
                      <h3 className="text-xs font-medium text-gray-800 line-clamp-2 leading-tight flex-1">
                        {product.nombre}
                      </h3>
                      <div className="mt-2 flex items-center justify-between pr-8">
                        <span className="text-sm font-bold text-emerald-600">
                          {product.precio.toFixed(2)}€ {product.tipo_venta === 'peso' ? '/kg' : ''}
                        </span>
                      </div>
                    </div>
                  </a>
                  <button 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      addProductToList(product, product.tipo_venta === 'peso' ? 0.5 : 1);
                    }}
                    className="absolute bottom-2 right-2 p-1.5 bg-emerald-100 text-emerald-600 rounded-full hover:bg-emerald-600 hover:text-white transition-colors shadow-sm active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {filteredProductos.length === 0 && (
                <div className="col-span-full py-8 text-center text-gray-400 text-sm">
                  No se encontraron productos.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
