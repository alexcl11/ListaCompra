'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { TrendingUp, ShoppingBag, Calendar, ArrowUpRight } from 'lucide-react';

export default function EstadisticasPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Fetch all compras and their items with product details
      const { data: comprasData, error } = await supabase
        .from('compras')
        .select(`
          id,
          fecha_creacion,
          precio_total,
          compras_items (
            cantidad,
            precio_historico,
            productos (
              id,
              nombre,
              categoria
            )
          )
        `)
        .order('fecha_creacion', { ascending: true });

      if (error) throw error;
      if (!comprasData || comprasData.length === 0) {
        setStats(null);
        return;
      }

      // 1. Totales y Medias
      const totalSpent = comprasData.reduce((acc, c) => acc + Number(c.precio_total), 0);
      const avgPerTicket = totalSpent / comprasData.length;

      // Gastado este mes
      const now = new Date();
      const currentMonthCompras = comprasData.filter(c => {
        const d = new Date(c.fecha_creacion);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
      const currentMonthTotal = currentMonthCompras.reduce((acc, c) => acc + Number(c.precio_total), 0);

      // Media por semana (muy simplificado: total / num de semanas desde la primera compra)
      const firstDate = new Date(comprasData[0].fecha_creacion);
      const diffTime = Math.abs(now.getTime() - firstDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const weeks = Math.max(1, diffDays / 7);
      const avgPerWeek = totalSpent / weeks;

      // 2. Agrupación por productos
      const productMap: Record<string, { name: string; qty: number; spend: number }> = {};
      const categoryMap: Record<string, number> = {};

      comprasData.forEach(compra => {
        compra.compras_items.forEach((item: any) => {
          const prodId = item.productos.id;
          const prodName = item.productos.nombre;
          const cat = item.productos.categoria || 'Sin Categoría';
          const spend = Number(item.cantidad) * Number(item.precio_historico);

          if (!productMap[prodId]) {
            productMap[prodId] = { name: prodName, qty: 0, spend: 0 };
          }
          productMap[prodId].qty += Number(item.cantidad);
          productMap[prodId].spend += spend;

          categoryMap[cat] = (categoryMap[cat] || 0) + spend;
        });
      });

      const topByQty = Object.values(productMap)
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 5);

      const topBySpend = Object.values(productMap)
        .sort((a, b) => b.spend - a.spend)
        .slice(0, 5);

      // 3. Preparar datos para gráficos
      const categoryData = Object.entries(categoryMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

      // Evolución temporal (Agrupado por día)
      const evolutionMap: Record<string, number> = {};
      comprasData.forEach(c => {
        const dateStr = new Date(c.fecha_creacion).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });
        evolutionMap[dateStr] = (evolutionMap[dateStr] || 0) + Number(c.precio_total);
      });
      const evolutionData = Object.entries(evolutionMap).map(([date, total]) => ({
        date,
        total
      }));

      setStats({
        currentMonthTotal,
        avgPerTicket,
        avgPerWeek,
        totalSpent,
        topByQty,
        topBySpend,
        categoryData,
        evolutionData,
        totalTickets: comprasData.length
      });

    } catch (error) {
      console.error('Error calculating stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1'];

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-gray-50 justify-center items-center">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-emerald-500 rounded-full animate-spin"></div>
        <p className="mt-4 text-emerald-600 font-semibold animate-pulse">Analizando tus compras...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="p-8 text-center text-gray-500">
        No hay datos suficientes para mostrar estadísticas. ¡Empieza a registrar tus compras!
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 pb-8">
      <div className="p-4 bg-emerald-600 text-white shadow-sm sticky top-0 z-10">
        <h2 className="text-xl font-bold">Dashboard</h2>
        <p className="text-emerald-100 text-sm">Tus métricas de supermercado</p>
      </div>

      <div className="p-4 space-y-6">
        
        {/* KPIs Principales */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 text-gray-500 mb-2">
              <Calendar className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-semibold uppercase">Este Mes</span>
            </div>
            <div className="text-2xl font-black text-gray-800">
              {stats.currentMonthTotal.toFixed(2)}€
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 text-gray-500 mb-2">
              <ShoppingBag className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-semibold uppercase">Media Ticket</span>
            </div>
            <div className="text-2xl font-black text-gray-800">
              {stats.avgPerTicket.toFixed(2)}€
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 col-span-2 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-gray-500 mb-1">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-semibold uppercase">Media Semanal</span>
              </div>
              <div className="text-3xl font-black text-gray-800">
                {stats.avgPerWeek.toFixed(2)}€ <span className="text-sm font-medium text-gray-400">/ semana</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center">
              <ArrowUpRight className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>

        {/* Gráfico de Evolución */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-sm font-bold text-gray-800 mb-4">Evolución de Gasto</h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.evolutionData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} width={40} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                />
                <Line type="monotone" dataKey="total" name="Gasto (€)" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico de Donut por Categorías */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-sm font-bold text-gray-800 mb-2">Gasto por Categorías</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.categoryData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: any) => `${Number(value).toFixed(2)}€`}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Leyenda manual más bonita */}
          <div className="flex flex-wrap gap-2 justify-center mt-2">
            {stats.categoryData.slice(0, 6).map((cat: any, i: number) => (
              <div key={i} className="flex items-center gap-1.5 text-[10px] font-medium text-gray-600 bg-gray-50 px-2 py-1 rounded-full">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                {cat.name}
              </div>
            ))}
          </div>
        </div>

        {/* Tops */}
        <div className="grid grid-cols-1 gap-6">
          {/* Top Sumideros de Dinero */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-sm font-bold text-gray-800 mb-4">Sumideros de Dinero 💸</h3>
            <div className="space-y-3">
              {stats.topBySpend.map((prod: any, i: number) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <span className="text-sm font-black text-emerald-600 w-4">{i + 1}.</span>
                    <p className="text-sm text-gray-700 truncate font-medium">{prod.name}</p>
                  </div>
                  <span className="text-sm font-bold text-gray-900 shrink-0 ml-2">{prod.spend.toFixed(2)}€</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Frecuentes */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-sm font-bold text-gray-800 mb-4">Más Comprados (Cantidad) 🛒</h3>
            <div className="space-y-3">
              {stats.topByQty.map((prod: any, i: number) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <span className="text-sm font-black text-emerald-600 w-4">{i + 1}.</span>
                    <p className="text-sm text-gray-700 truncate font-medium">{prod.name}</p>
                  </div>
                  <div className="bg-gray-100 px-2 py-0.5 rounded-md shrink-0 ml-2">
                    <span className="text-xs font-bold text-gray-600">x{prod.qty.toFixed(1)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
