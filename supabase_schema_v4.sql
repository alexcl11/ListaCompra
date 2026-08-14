-- MIGRACIÓN PARA LISTA DE LA COMPRA COMPARTIDA EN TIEMPO REAL (V4)

-- 1. Crear tabla para la lista actual persistente
CREATE TABLE IF NOT EXISTS lista_actual (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    cantidad DECIMAL(10, 3) NOT NULL DEFAULT 1,
    checked BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    -- Asegurar que un producto solo está una vez en la lista actual
    UNIQUE(producto_id)
);

-- 2. Habilitar RLS
ALTER TABLE lista_actual ENABLE ROW LEVEL SECURITY;

-- 3. Políticas anónimas (cualquiera puede leer y escribir)
CREATE POLICY "Permitir lectura anonima lista_actual" ON lista_actual FOR SELECT USING (true);
CREATE POLICY "Permitir escritura anonima lista_actual" ON lista_actual FOR ALL USING (true) WITH CHECK (true);

-- 4. Importante para Realtime: habilitar la replicación de esta tabla
-- Para que los clientes escuchen cambios instantáneos
ALTER PUBLICATION supabase_realtime ADD TABLE lista_actual;
