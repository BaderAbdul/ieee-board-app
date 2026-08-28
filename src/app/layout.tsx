import type { Metadata } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';
import { Sidebar } from '@/components/Sidebar';
import { Toaster } from 'react-hot-toast';

const cairo = Cairo({ subsets: ['arabic', 'latin'] });

export const metadata: Metadata = {
  title: 'IEEE Qassim | Founding Board',
  description: 'Command Center for the IEEE Qassim Founding Board',
};

import { AuthProvider } from '@/context/AuthContext';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${cairo.className} bg-slate-50 text-slate-900 antialiased`}>
        <AuthProvider>
          <div className="flex min-h-screen pb-24 md:pb-0">
            <Sidebar />
            <main className="flex-1 md:ml-[280px] px-4 py-6 md:p-8 w-full overflow-x-hidden">
              <div className="max-w-6xl mx-auto">
                {children}
              </div>
            </main>
          </div>
          <Toaster 
            position="top-center"
            toastOptions={{
              className: 'font-bold text-sm',
              style: {
                background: '#fff',
                color: '#334155',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                padding: '12px 16px',
                borderRadius: '12px'
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}

