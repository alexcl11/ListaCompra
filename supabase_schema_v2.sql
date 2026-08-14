-- MIGRACIÓN PARA SOPORTAR PRODUCTOS POR PESO (V2)

-- 1. Añadir columna 'tipo_venta' a 'productos'
-- Puede ser 'unidad' o 'peso'
ALTER TABLE productos 
ADD COLUMN tipo_venta TEXT NOT NULL DEFAULT 'unidad' 
CHECK (tipo_venta IN ('unidad', 'peso'));

-- 2. Modificar la tabla 'compras_items' para permitir decimales en la cantidad
-- Cambiamos de INTEGER a DECIMAL(10,3) para permitir hasta gramos (ej. 1.250 kg)
ALTER TABLE compras_items 
ALTER COLUMN cantidad TYPE DECIMAL(10, 3);

-- 3. (Opcional) Seed para añadir productos a granel para probar
INSERT INTO productos (nombre, precio, categoria, imagen_url, tipo_venta) VALUES
('Manzanas Golden (a granel)', 1.99, 'Fruta', 'https://images.unsplash.com/photo-1560806887-1e4cd0b6fc6c?q=80&w=200&auto=format&fit=crop', 'peso'),
('Tomate Pera (a granel)', 2.15, 'Verdura', 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?q=80&w=200&auto=format&fit=crop', 'peso'),
('Patatas (a granel)', 1.10, 'Verdura', 'https://images.unsplash.com/photo-1518977822534-7049a61ee0c2?q=80&w=200&auto=format&fit=crop', 'peso');
