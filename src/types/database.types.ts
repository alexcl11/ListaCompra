export type Producto = {
  id: string;
  nombre: string;
  precio: number;
  imagen_url: string | null;
  categoria: string | null;
  tipo_venta: 'unidad' | 'peso';
  mercadona_id?: string | null;
};

export type Compra = {
  id: string;
  fecha_creacion: string;
  precio_total: number;
};

export type CompraItem = {
  id: string;
  compra_id: string;
  producto_id: string;
  cantidad: number;
  precio_historico: number;
};

// Tipo para el estado de la lista actual en memoria
export type CurrentListItem = {
  producto: Producto;
  cantidad: number;
  checked: boolean;
};
