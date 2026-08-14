import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/Navigation";
import StoreInitializer from "@/components/StoreInitializer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mi Mercadito - Lista de la Compra",
  description: "App para gestionar tu lista de la compra del supermercado con arrastrar y soltar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-gray-50 pb-16" suppressHydrationWarning>
        <StoreInitializer />
        <header className="bg-emerald-600 text-white p-4 shadow-md sticky top-0 z-10">
          <div className="max-w-md mx-auto flex items-center justify-center">
            <h1 className="text-xl font-bold tracking-tight">Mi Mercadito</h1>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto max-w-md mx-auto w-full bg-white shadow-sm min-h-[calc(100vh-120px)]">
          {children}
        </main>
        <Navigation />
      </body>
    </html>
  );
}
