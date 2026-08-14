import { supabase } from '@/lib/supabase';
import { notFound } from 'next/navigation';
import { Producto } from '@/types/database.types';
import Link from 'next/link';
import { ArrowLeft, Info, FileText } from 'lucide-react';
import AddToCartButton from './AddToCartButton';

interface MercadonaDetails {
  brand?: string;
  origin?: string;
  legal_name?: string;
  description?: string;
  mandatory_mentions?: string;
  storage_instructions?: string;
  nutrition_information?: any;
}

interface OpenFoodFactsData {
  nutriscore_grade?: string;
  nova_group?: number;
  additives_n?: number;
  ecoscore_grade?: string;
}

function calculateYukaScore(producto: Producto, offData: OpenFoodFactsData | null, detalles: MercadonaDetails | null) {
  let score = 50;
  let additivesCount = 0;

  // Si tenemos OpenFoodFacts
  if (offData) {
    const base = { 'a': 90, 'b': 75, 'c': 50, 'd': 30, 'e': 10 }[offData.nutriscore_grade?.toLowerCase() || 'c'] || 50;
    additivesCount = offData.additives_n || 0;
    score = base - (additivesCount * 5);
  } else {
    // Modo "Rescate" (Fallback) si no hay OpenFoodFacts
    const cat = (producto.categoria || '').toLowerCase();
    if (cat.includes('fruta') || cat.includes('verdura') || cat.includes('agua')) score = 95;
    else if (cat.includes('carne') || cat.includes('pescado') || cat.includes('huevo') || cat.includes('leche')) score = 85;
    else if (cat.includes('bollería') || cat.includes('pastelería') || cat.includes('refresco') || cat.includes('alcohol') || cat.includes('bodega')) score = 15;
    else if (cat.includes('pizza') || cat.includes('postre') || cat.includes('galleta')) score = 35;
    else score = 60;

    // Buscar aditivos (E-xxx) en los ingredientes
    if (detalles?.nutrition_information?.ingredients) {
      const ingText = detalles.nutrition_information.ingredients.toUpperCase();
      const matchE = ingText.match(/E-?\d{3,4}[A-Z]?/g);
      if (matchE) {
        additivesCount = new Set(matchE).size;
        score -= (additivesCount * 5);
      }
    }
  }

  score = Math.max(0, Math.min(100, score));

  let label = 'Malo';
  let colorClass = 'text-red-500';
  let bgClass = 'bg-red-50 border-red-500';
  let strokeClass = 'stroke-red-500';

  if (score >= 75) { label = 'Excelente'; colorClass = 'text-green-600'; bgClass = 'bg-green-50 border-green-500'; strokeClass = 'stroke-green-600'; }
  else if (score >= 50) { label = 'Bueno'; colorClass = 'text-lime-500'; bgClass = 'bg-lime-50 border-lime-500'; strokeClass = 'stroke-lime-500'; }
  else if (score >= 25) { label = 'Mediocre'; colorClass = 'text-orange-500'; bgClass = 'bg-orange-50 border-orange-500'; strokeClass = 'stroke-orange-500'; }

  return { score, label, colorClass, bgClass, strokeClass, additivesCount, isFallback: !offData };
}

export default async function ProductoPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  
  const { data, error } = await supabase
    .from('productos')
    .select('*')
    .eq('id', resolvedParams.id)
    .single();

  if (error || !data) {
    return <div className="p-8 text-center text-red-500">Producto no encontrado</div>;
  }

  const producto = data as Producto;

  // 2. Fetch details from Mercadona API using mercadona_id (Server-side fetch!)
  let detalles: MercadonaDetails | null = null;
  let ean: string | null = null;
  if (producto.mercadona_id) {
    try {
      const res = await fetch(`https://tienda.mercadona.es/api/products/${producto.mercadona_id}/`, {
        next: { revalidate: 86400 } // Cache for 24 hours
      });
      if (res.ok) {
        const json = await res.json();
        detalles = json.details;
        ean = json.ean;
      }
    } catch (e) {
      console.error('Error fetching Mercadona details:', e);
    }
  }

  // 3. Fetch OpenFoodFacts data if EAN exists
  let offData: OpenFoodFactsData | null = null;
  if (ean) {
    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${ean}.json`, {
        next: { revalidate: 86400 * 7 } // Cache for 7 days
      });
      if (res.ok) {
        const json = await res.json();
        if (json.status === 1) {
          offData = json.product;
        }
      }
    } catch (e) {
      console.error('Error fetching OpenFoodFacts:', e);
    }
  }

  // 4. Calcular el Yuka Score
  const yuka = calculateYukaScore(producto, offData, detalles);

  // Calculo del círculo SVG
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (yuka.score / 100) * circumference;

  return (
    <div className="flex flex-col h-full bg-white pb-24">
      {/* Header flotante transparente */}
      <div className="fixed top-0 w-full max-w-md mx-auto z-20 p-4">
        <Link 
          href="/" 
          className="w-10 h-10 bg-white/80 backdrop-blur-md rounded-full flex items-center justify-center shadow-sm text-gray-800 hover:bg-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
      </div>

      {/* Imagen */}
      <div className="w-full h-72 bg-gray-50 relative flex items-center justify-center pt-8">
        {producto.imagen_url ? (
          <img src={producto.imagen_url} alt={producto.nombre} className="h-full object-contain mix-blend-multiply p-8" />
        ) : (
          <div className="text-gray-300">Sin foto</div>
        )}
      </div>

      {/* Info Principal */}
      <div className="p-6 bg-white -mt-6 rounded-t-3xl relative z-10 shadow-[0_-8px_15px_-5px_rgba(0,0,0,0.05)]">
        <div className="flex justify-between items-start mb-2">
          <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase">
            {producto.categoria}
          </span>
        </div>

        <h1 className="text-2xl font-black text-gray-800 leading-tight mb-2">
          {producto.nombre}
        </h1>
        
        {detalles?.brand && (
          <p className="text-sm text-emerald-600 font-bold mb-4">Marca: {detalles.brand}</p>
        )}

        <div className="flex items-end gap-2 mb-8">
          <span className="text-4xl font-black text-gray-900">
            {producto.precio.toFixed(2)}€
          </span>
          <span className="text-gray-500 font-medium pb-1">
            {producto.tipo_venta === 'peso' ? '/kg' : '/unidad'}
          </span>
        </div>

        {/* Separador */}
        <div className="w-full h-px bg-gray-100 my-6"></div>

        {/* Detalles e Ingredientes (Desde Mercadona API) */}
        <div className="space-y-6">

          {/* OPENFOODFACTS / YUKA DATA */}
          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm relative overflow-hidden">
            <h3 className="text-[13px] font-black text-gray-400 mb-4 uppercase tracking-widest flex items-center gap-2">
              Análisis Nutricional
            </h3>
            
            <div className="flex items-center gap-6">
              {/* Círculo Yuka */}
              <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r={radius} className="stroke-gray-100" strokeWidth="8" fill="none" />
                  <circle 
                    cx="40" cy="40" r={radius} 
                    className={`${yuka.strokeClass} transition-all duration-1000 ease-out`} 
                    strokeWidth="8" fill="none" strokeLinecap="round"
                    style={{ strokeDasharray: circumference, strokeDashoffset }} 
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className={`text-2xl font-black ${yuka.colorClass} leading-none`}>{yuka.score}</span>
                  <span className="text-[10px] font-bold text-gray-400">/ 100</span>
                </div>
              </div>

              {/* Textos descriptivos */}
              <div className="flex-1">
                <h4 className={`text-xl font-black ${yuka.colorClass} mb-1`}>{yuka.label}</h4>
                <div className="space-y-2 mt-3">
                  {offData?.nutriscore_grade && (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                        <span className="text-[10px] font-black uppercase text-gray-600">{offData.nutriscore_grade}</span>
                      </div>
                      <span className="text-sm font-medium text-gray-600">Nutriscore</span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${yuka.additivesCount > 0 ? 'bg-orange-100' : 'bg-green-100'}`}>
                      <span className={`text-[11px] font-black ${yuka.additivesCount > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                        {yuka.additivesCount}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-gray-600">
                      Aditivos {yuka.additivesCount === 0 ? 'detectados' : yuka.additivesCount === 1 ? 'a evitar' : 'a evitar'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {yuka.isFallback && (
              <p className="text-[10px] text-gray-400 mt-4 text-center">
                * Puntuación estimada internamente debido a que este producto aún no está en la base de datos pública.
              </p>
            )}
          </div>

          {detalles?.description && (
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-gray-800 mb-3">
                <Info className="w-5 h-5 text-emerald-600" />
                Características
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed bg-gray-50 p-4 rounded-xl">
                {detalles.description}
              </p>
            </div>
          )}

          {detalles?.mandatory_mentions && (
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-gray-800 mb-3">
                <FileText className="w-5 h-5 text-emerald-600" />
                Información e Ingredientes
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed bg-orange-50/50 border border-orange-100 p-4 rounded-xl">
                {detalles.mandatory_mentions}
              </p>
            </div>
          )}

          {detalles?.origin && (
            <div className="bg-emerald-50 text-emerald-800 text-sm font-medium p-3 rounded-lg inline-block">
              🌍 Origen: {detalles.origin}
            </div>
          )}
        </div>
      </div>

      {/* Botón Flotante */}
      <AddToCartButton producto={producto} />
    </div>
  );
}
