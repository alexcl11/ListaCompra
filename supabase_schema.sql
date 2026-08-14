-- Habilitar extensión pgcrypto para UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Eliminar tablas si existen (útil para pruebas)
DROP TABLE IF EXISTS compras_items;
DROP TABLE IF EXISTS compras;
DROP TABLE IF EXISTS productos;

--------------------------------------------------------
-- 1. CREACIÓN DE TABLAS
--------------------------------------------------------

-- Tabla de Productos
CREATE TABLE productos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    imagen_url TEXT,
    categoria TEXT
);

-- Tabla de Compras (Cabecera)
CREATE TABLE compras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    precio_total DECIMAL(10, 2) NOT NULL
);

-- Tabla de Ítems de la Compra (Detalle)
CREATE TABLE compras_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    compra_id UUID NOT NULL REFERENCES compras(id) ON DELETE CASCADE,
    producto_id UUID NOT NULL REFERENCES productos(id),
    cantidad INTEGER NOT NULL DEFAULT 1,
    precio_historico DECIMAL(10, 2) NOT NULL -- Precio en el momento de la compra
);

--------------------------------------------------------
-- 2. POLÍTICAS DE SEGURIDAD (RLS) - ACCESO ANÓNIMO
--------------------------------------------------------

-- Habilitar RLS en todas las tablas
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE compras ENABLE ROW LEVEL SECURITY;
ALTER TABLE compras_items ENABLE ROW LEVEL SECURITY;

-- Crear políticas para permitir Lectura y Escritura de forma ANÓNIMA (cualquiera con el Anon Key)
-- Esto es útil para el MVP ya que el usuario solicitó no tener inicio de sesión.

-- Políticas para 'productos' (Generalmente solo se lee, pero permitimos todo)
CREATE POLICY "Permitir lectura anonima productos" ON productos FOR SELECT USING (true);
CREATE POLICY "Permitir escritura anonima productos" ON productos FOR ALL USING (true);

-- Políticas para 'compras'
CREATE POLICY "Permitir lectura anonima compras" ON compras FOR SELECT USING (true);
CREATE POLICY "Permitir escritura anonima compras" ON compras FOR ALL USING (true) WITH CHECK (true);

-- Políticas para 'compras_items'
CREATE POLICY "Permitir lectura anonima compras_items" ON compras_items FOR SELECT USING (true);
CREATE POLICY "Permitir escritura anonima compras_items" ON compras_items FOR ALL USING (true) WITH CHECK (true);

--------------------------------------------------------
-- 3. SEED (DATOS INICIALES - MERCADONA)
--------------------------------------------------------

INSERT INTO productos (nombre, precio, categoria, imagen_url) VALUES
('Leche Semidesnatada Hacendado (1L)', 0.91, 'Lácteos', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?q=80&w=200&auto=format&fit=crop'),
('Pechuga de Pollo Entera', 5.95, 'Carne', 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=200&auto=format&fit=crop'),
('Huevos XL (Docena)', 2.50, 'Frescos', 'https://images.unsplash.com/photo-1587486913049-53fc88980cb6?q=80&w=200&auto=format&fit=crop'),
('Plátano de Canarias', 1.99, 'Fruta', 'https://images.unsplash.com/photo-1481349518771-20055b2a7b24?q=80&w=200&auto=format&fit=crop'),
('Pan de Molde Blanco Hacendado', 1.25, 'Panadería', 'https://images.unsplash.com/photo-1598373182133-52452f7691ef?q=80&w=200&auto=format&fit=crop'),
('Tomate Frito Receta Artesana', 1.70, 'Despensa', 'https://images.unsplash.com/photo-1582878826629-29b7ad1cb438?q=80&w=200&auto=format&fit=crop'),
('Macarrones Hacendado (1kg)', 1.20, 'Despensa', 'https://images.unsplash.com/photo-1551462147-ff29053bfc14?q=80&w=200&auto=format&fit=crop'),
('Aceite de Oliva Virgen Extra (1L)', 8.50, 'Despensa', 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?q=80&w=200&auto=format&fit=crop'),
('Queso Edam en Lonchas', 1.85, 'Lácteos', 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?q=80&w=200&auto=format&fit=crop'),
('Yogur Natural Hacendado (Pack 6)', 1.05, 'Lácteos', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=200&auto=format&fit=crop'),
('Pizza Jamón y Queso Hacendado', 2.30, 'Congelados', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=200&auto=format&fit=crop'),
('Café Molido Mezcla Hacendado', 1.90, 'Despensa', 'https://images.unsplash.com/photo-1559525839-b184a4d698c7?q=80&w=200&auto=format&fit=crop'),
('Agua Mineral (Garrafa 5L)', 0.65, 'Bebidas', 'https://images.unsplash.com/photo-1548839140-29a749e1bc4c?q=80&w=200&auto=format&fit=crop'),
('Papel Higiénico Doble Rollo', 3.40, 'Hogar', 'https://images.unsplash.com/photo-1584556812952-905ffd0c611a?q=80&w=200&auto=format&fit=crop'),
('Detergente Líquido Colonia', 4.10, 'Hogar', 'https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?q=80&w=200&auto=format&fit=crop');
