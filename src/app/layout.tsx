import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DeskFlow — HelpDesk & Gestão de Chamados de TI",
  description:
    "Sistema fullstack de suporte e gestão de chamados com SLA automático, chat em tempo real, notas internas, anexos privados e dashboard analítico.",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('deskflow-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark) || saved === null) {
      if (saved === 'light') {
        document.documentElement.classList.remove('dark');
      } else {
        document.documentElement.classList.add('dark');
      }
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--fg)] antialiased selection:bg-indigo-500/25">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
