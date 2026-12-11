import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: {
    default: "ПрокатPRO — CRM для проката любого имущества",
    template: "%s · ПрокатPRO",
  },
  description:
    "Универсальная CRM для проката: авто и электротранспорт, инструмент и техника, снаряжение и одежда. Гибкие тарифы (минуты/часы/сутки), учёт серийных номеров и артикулов, залоги, контроль просрочек и остатков.",
  keywords: [
    "прокат", "аренда", "CRM для проката", "учёт аренды",
    "прокат инструмента", "прокат авто", "прокат снаряжения", "ПрокатPRO",
  ],
  applicationName: "ПрокатPRO",
  authors: [{ name: "ПрокатPRO" }],
  openGraph: {
    title: "ПрокатPRO — CRM для проката любого имущества",
    description:
      "Учёт аренды без хаоса в Excel: гибкие тарифы, серийные номера, залоги, автоматический расчёт просрочек.",
    type: "website",
    locale: "ru_RU",
    siteName: "ПрокатPRO",
  },
  twitter: {
    card: "summary_large_image",
    title: "ПрокатPRO — CRM для проката любого имущества",
    description:
      "Учёт аренды без хаоса в Excel: гибкие тарифы, серийные номера, залоги, автоматический расчёт просрочек.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-gray-900">
        {children}
      </body>
    </html>
  );
}