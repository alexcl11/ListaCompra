'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Compra, Producto } from '@/types/database.types';
import { History, Calendar, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useRouter } from 'next/navigation';

interface CompraWithItems extends Compra {
  items?: {
    producto_id: string;
    cantidad: number;
    precio_historico: number;
    producto_nombre?: string;
  }[];
}

export default function HistorialPage() {
  const [comprasHistorial, setComprasHistorial] = useState<CompraWithItems[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const loadItemsIntoList = useStore((state) => state.loadItemsIntoList);
  const router = useRouter();
  
  // Productos en caché para obtener sus precios/tipos actuales al copiar
  const [productosMap, setProductosMap] = useState<Map<string, Producto>>(new Map());

  useEffect(() => {
    fetchHistorial();
    fetchProductos();
  }, []);

  const fetchProductos = async () => {
    const { data } = await supabase.from('productos').select('*');
    if (data) {
      const map = new Map();
      data.forEach(p => map.set(p.id, p));
      setProductosMap(map);
    }
  };

  const fetchHistorial = async () => {
    const { data: compras, error: comprasError } = await supabase
      .from('compras')
      .select('*')
      .order('fecha_creacion', { ascending: false });

    if (compras) {
      setComprasHistorial(compras);
    }
  };

  const toggleExpand = async (compraId: string) => {
    if (expandedId === compraId) {
      setExpandedId(null);
      return;
    }
    
    setExpandedId(compraId);
    
    // Cargar items si no están cargados
    const compra = comprasHistorial.find(c => c.id === compraId);
    if (compra && !compra.items) {
      const { data: items } = await supabase
        .from('compras_items')
        .select('producto_id, cantidad, precio_historico')
        .eq('compra_id', compraId);
        
      if (items) {
        setComprasHistorial(prev => prev.map(c => 
          c.id === compraId ? { 
            ...c, 
            items: items.map(i => ({
              ...i,
              producto_nombre: productosMap.get(i.producto_id)?.nombre || 'Producto desconocido'
            }))
          } : c
        ));
      }
    }
  };

  const handleCopyCompra = async (compraId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Evitar que se expanda al hacer clic en copiar

    // 1. Obtener items de esta compra de la base de datos (por si no estaban cargados)
    const { data: items } = await supabase
      .from('compras_items')
      .select('producto_id, cantidad')
      .eq('compra_id', compraId);
      
    if (!items) return;

    // 2. Mapearlos a la estructura del store con los datos ACTUALES del producto
    const itemsParaCargar = items.map(item => {
      const productoActual = productosMap.get(item.producto_id);
      if (!productoActual) return null;
      return {
        producto: productoActual,
        cantidad: item.cantidad
      };
    }).filter(Boolean) as { producto: Producto; cantidad: number }[];

    // 3. Cargar en el store
    loadItemsIntoList(itemsParaCargar);
    
    // 4. Redirigir a la lista
    router.push('/lista');
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 pb-8">
      <div className="p-4 border-b border-gray-200 bg-white sticky top-0 z-10">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          <History className="w-5 h-5 text-gray-500" />
          Historial de Compras
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {comprasHistorial.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-3 pt-12">
             <History className="w-12 h-12 text-gray-300" />
            <p className="text-center text-sm">Aún no has guardado ninguna compra.</p>
          </div>
        ) : (
          comprasHistorial.map((compra) => (
            <div
              key={compra.id}
              className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden transition-all"
            >
              <div 
                className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                onClick={() => toggleExpand(compra.id)}
              >
                <div>
                  <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(compra.fecha_creacion)}
                  </div>
                  <div className="font-bold text-gray-800 text-lg">
                    {compra.precio_total.toFixed(2)}€
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button 
                    onClick={(e) => handleCopyCompra(compra.id, e)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg hover:bg-emerald-600 hover:text-white transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Copiar</span>
                  </button>
                  {expandedId === compra.id ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </div>
              </div>

              {expandedId === compra.id && (
                <div className="bg-gray-50 px-4 py-3 border-t border-gray-100">
                  {compra.items ? (
                    <ul className="space-y-2">
                      {compra.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between text-sm">
                          <span className="text-gray-600">
                            {item.cantidad}x {item.producto_nombre || 'Producto borrado'}
                          </span>
                          <span className="text-gray-500 font-medium">
                            {(item.precio_historico * item.cantidad).toFixed(2)}€
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-center text-sm text-gray-400 py-2">Cargando productos...</div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
