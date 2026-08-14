import { create } from 'zustand';
import { CurrentListItem, Producto } from '@/types/database.types';
import { supabase } from '@/lib/supabase';

interface AppState {
  currentList: CurrentListItem[];
  isInitialized: boolean;
  initRealtime: () => void;
  addProductToList: (producto: Producto, cantidad?: number) => Promise<void>;
  updateQuantity: (productId: string, delta: number) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  toggleChecked: (productId: string) => Promise<void>;
  clearList: () => Promise<void>;
  loadItemsIntoList: (items: { producto: Producto; cantidad: number }[]) => Promise<void>;
}

let isRealtimeSubscribed = false;

export const useStore = create<AppState>((set, get) => ({
  currentList: [],
  isInitialized: false,

  initRealtime: async () => {
    if (isRealtimeSubscribed) return;
    isRealtimeSubscribed = true;

    // 1. Carga inicial
    const fetchList = async () => {
      const { data, error } = await supabase
        .from('lista_actual')
        .select(`
          cantidad,
          checked,
          productos (*)
        `);
        
      if (data && !error) {
        const formattedList = data.map((item: any) => ({
          producto: item.productos,
          cantidad: item.cantidad,
          checked: item.checked,
        }));
        set({ currentList: formattedList });
      }
    };

    await fetchList();
    set({ isInitialized: true });

    // 2. Suscripción a cambios en tiempo real
    const channel = supabase.channel('lista_actual_changes');
    channel
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lista_actual' },
        () => {
          // Cada vez que haya un cambio, recargamos la lista
          fetchList();
        }
      )
      .subscribe();
  },

  addProductToList: async (producto, cantidad = 1) => {
    // UI Optimista
    const current = get().currentList;
    const existing = current.find((item) => item.producto.id === producto.id);
    
    if (existing) {
      const newCantidad = existing.cantidad + cantidad;
      set({
        currentList: current.map((item) =>
          item.producto.id === producto.id
            ? { ...item, cantidad: newCantidad }
            : item
        ),
      });
      
      // Update en base de datos
      await supabase
        .from('lista_actual')
        .update({ cantidad: newCantidad })
        .eq('producto_id', producto.id);
    } else {
      set({
        currentList: [...current, { producto, cantidad, checked: false }],
      });
      
      // Insert en base de datos
      await supabase
        .from('lista_actual')
        .insert({ producto_id: producto.id, cantidad, checked: false });
    }
  },

  updateQuantity: async (productId, delta) => {
    const current = get().currentList;
    const item = current.find(i => i.producto.id === productId);
    if (!item) return;
    
    const newQuantity = Math.max(0, Number((item.cantidad + delta).toFixed(3)));
    
    if (newQuantity <= 0.001) {
      set({ currentList: current.filter(i => i.producto.id !== productId) });
      await supabase.from('lista_actual').delete().eq('producto_id', productId);
    } else {
      set({
        currentList: current.map(i => 
          i.producto.id === productId ? { ...i, cantidad: newQuantity } : i
        )
      });
      await supabase
        .from('lista_actual')
        .update({ cantidad: newQuantity })
        .eq('producto_id', productId);
    }
  },

  setQuantity: async (productId, quantity) => {
    const current = get().currentList;
    
    if (quantity <= 0.001) {
      set({ currentList: current.filter(i => i.producto.id !== productId) });
      await supabase.from('lista_actual').delete().eq('producto_id', productId);
    } else {
      set({
        currentList: current.map(i => 
          i.producto.id === productId ? { ...i, cantidad: quantity } : i
        )
      });
      await supabase
        .from('lista_actual')
        .update({ cantidad: quantity })
        .eq('producto_id', productId);
    }
  },

  toggleChecked: async (productId) => {
    const current = get().currentList;
    const item = current.find(i => i.producto.id === productId);
    if (!item) return;

    set({
      currentList: current.map((i) =>
        i.producto.id === productId ? { ...i, checked: !i.checked } : i
      ),
    });

    await supabase
      .from('lista_actual')
      .update({ checked: !item.checked })
      .eq('producto_id', productId);
  },

  clearList: async () => {
    set({ currentList: [] });
    // Limpia toda la lista
    await supabase.from('lista_actual').delete().neq('producto_id', '00000000-0000-0000-0000-000000000000');
  },

  loadItemsIntoList: async (newItems) => {
    // Para simplificar, en modo compartido simplemente insertamos/actualizamos uno a uno
    // (Podría optimizarse con una RPC masiva)
    for (const newItem of newItems) {
      await get().addProductToList(newItem.producto, newItem.cantidad);
    }
  },
}));
