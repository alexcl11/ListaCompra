export default function Loading() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50 justify-center items-center">
      <div className="w-12 h-12 border-4 border-gray-200 border-t-emerald-500 rounded-full animate-spin"></div>
      <p className="mt-4 text-emerald-600 font-semibold animate-pulse">Cargando producto...</p>
    </div>
  );
}
