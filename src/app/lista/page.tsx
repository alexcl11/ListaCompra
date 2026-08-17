'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { Producto } from '@/types/database.types';
import { supabase } from '@/lib/supabase';
import { ShoppingCart, CheckCircle2, Circle, Plus, Minus, Trash2, Check, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function ListaPage() {
  const router = useRouter();
  const { currentList, updateQuantity, setQuantity, toggleChecked, clearList, addProductToList } = useStore();
  const [isSaving, setIsSaving] = useState(false);
  
  // Para el buscador
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Producto[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchTerm.length > 1) {
        setIsSearching(true);
        const { data } = await supabase
          .from('productos')
          .select('*')
          .ilike('nombre', `%${searchTerm}%`)
          .limit(10);
        if (data) setSearchResults(data);
      } else {
        setIsSearching(false);
        setSearchResults([]);
      }
    }, 300); // 300ms debounce

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);
  const total = currentList.reduce(
    (acc, item) => acc + item.producto.precio * item.cantidad,
    0
  );

  const handleComprar = async () => {
    if (currentList.length === 0) return;
    setIsSaving(true);

    try {
      const { data: compraData, error: compraError } = await supabase
        .from('compras')
        .insert([{ precio_total: total }])
        .select('id')
        .single();

      if (compraError) throw compraError;

      const itemsToInsert = currentList.map((item) => ({
        compra_id: compraData.id,
        producto_id: item.producto.id,
        cantidad: item.cantidad,
        precio_historico: item.producto.precio,
      }));

      const { error: itemsError } = await supabase
        .from('compras_items')
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;

      clearList();
      router.push('/historial');
    } catch (error) {
      console.error('Error al guardar la compra:', error);
      alert('Hubo un error al guardar la compra');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSearchResult = (producto: Producto) => {
    addProductToList(producto, producto.tipo_venta === 'peso' ? 0.5 : 1);
    setSearchTerm('');
    setIsSearching(false);
  };

  return (
    <div className="flex flex-col h-full bg-white pb-8 relative">
      <div className="p-4 border-b border-gray-100 bg-white sticky top-0 z-20">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-emerald-900 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-emerald-600" />
            Lista Actual
          </h2>
          {currentList.length > 0 && (
            <button onClick={clearList} className="text-sm text-red-500 hover:text-red-700 transition-colors flex items-center gap-1">
              <Trash2 className="w-4 h-4" /> Vaciar
            </button>
          )}
        </div>

        {/* Buscador Rápido */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Añadir producto rápido..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {isSearching && searchResults.length > 0 && (
            <div className="absolute top-full left-0 w-full mt-1 bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden z-30">
              {searchResults.map(p => (
                <button
                  key={p.id}
                  onClick={() => handleAddSearchResult(p)}
                  className="w-full text-left px-4 py-3 text-sm hover:bg-emerald-50 border-b border-gray-50 flex justify-between items-center"
                >
                  <span className="text-gray-800 line-clamp-1">{p.nombre}</span>
                  <Plus className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 bg-emerald-50/20">
        {currentList.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-3 pt-12">
            <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
              <ShoppingCart className="w-8 h-8 text-emerald-300" />
            </div>
            <p className="text-center text-sm">Tu lista está vacía.<br/>Busca arriba o ve al catálogo.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {currentList.map((item) => (
              <div 
                key={item.producto.id}
                className={`flex items-center gap-3 p-3 bg-white rounded-xl border ${
                  item.checked ? 'border-emerald-200 bg-emerald-50/50 opacity-60' : 'border-gray-100 shadow-sm'
                } transition-all relative overflow-hidden`}
              >
                {/* Indicador de tachado visual */}
                {item.checked && <div className="absolute top-1/2 left-10 right-4 h-[1px] bg-emerald-400/50 -translate-y-1/2 pointer-events-none" />}

                <button 
                  onClick={() => toggleChecked(item.producto.id)}
                  className="flex-shrink-0 focus:outline-none z-10"
                >
                  {item.checked ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                  ) : (
                    <Circle className="w-6 h-6 text-gray-300 hover:text-emerald-400" />
                  )}
                </button>
                
                <div className="flex-1 min-w-0 z-10">
                  <a href={`/producto/${item.producto.id}`} className="block min-w-0 flex-1"><h4 className="text-sm font-semibold text-gray-900 truncate">{item.producto.nombre}</h4></a>

                  <p className="text-xs text-gray-500">
                    {item.producto.precio.toFixed(2)}€ {item.producto.tipo_venta === 'peso' ? '/kg' : '/ud'}
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-gray-50 rounded-lg p-1 border border-gray-200 z-10">
                  <button 
                    onClick={() => updateQuantity(item.producto.id, item.producto.tipo_venta === 'peso' ? -0.1 : -1)}
                    className="p-1.5 text-gray-500 hover:text-emerald-600 active:bg-emerald-100 rounded-md"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  
                  {/* Input manual para la cantidad */}
                  <input 
                    type="number" 
                    step={item.producto.tipo_venta === 'peso' ? "0.1" : "1"}
                    value={item.cantidad}
                    onChange={(e) => setQuantity(item.producto.id, Number(e.target.value))}
                    className="w-10 sm:w-12 text-center text-sm font-semibold bg-transparent focus:outline-none focus:ring-1 focus:ring-emerald-400 rounded-sm"
                  />

                  <button 
                    onClick={() => updateQuantity(item.producto.id, item.producto.tipo_venta === 'peso' ? 0.1 : 1)}
                    className="p-1.5 text-gray-500 hover:text-emerald-600 active:bg-emerald-100 rounded-md"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                
                <div className="w-14 text-right font-bold text-sm text-emerald-700 z-10">
                  {(item.producto.precio * item.cantidad).toFixed(2)}€
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {currentList.length > 0 && (
        <div className="p-4 bg-white border-t border-gray-100 mt-auto sticky bottom-0 z-10">
          <div className="flex justify-between items-center mb-4">
            <span className="text-gray-600 font-medium">Total:</span>
            <span className="text-2xl font-black text-emerald-600">{total.toFixed(2)}€</span>
          </div>
          <button
            onClick={handleComprar}
            disabled={isSaving}
            className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            {isSaving ? (
               <span className="animate-pulse">Guardando...</span>
            ) : (
              <>
                <Check className="w-5 h-5" />
                Completar Compra
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
