'use client'

import Link from 'next/link'
import { Box, ArrowRight, ShieldCheck, Clock, Zap } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-gray-900">
      {/* Шапка */}
      <header className="h-20 flex items-center justify-between px-6 md:px-12 max-w-7xl mx-auto border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Box className="text-white" size={24} />
          </div>
          <span className="text-2xl font-bold tracking-tight">ПрокатPRO</span>
        </div>
        <nav className="hidden md:flex gap-8 text-sm font-medium text-gray-500">
          <a href="#features" className="hover:text-gray-900 transition">Возможности</a>
          <a href="#pricing" className="hover:text-gray-900 transition">Тарифы</a>
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition">
            Войти
          </Link>
          <Link href="/login" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition shadow-lg shadow-blue-500/30">
            Начать бесплатно
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-24 pb-20 px-6 md:px-12 max-w-7xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 text-sm font-medium mb-6">
          <Zap size={16} /> Учет аренды нового поколения
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 max-w-4xl mx-auto leading-tight">
          Управляйте прокатом <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">без хаоса в Excel</span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10">
          Удобная CRM для проката оборудования. Гибкие тарифы (минуты, часы, сутки), автоматический расчет просрочек и контроль остатков на складе.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/login" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl text-lg font-medium transition shadow-xl shadow-blue-500/30 flex items-center justify-center gap-2">
            Попробовать бесплатно <ArrowRight size={20} />
          </Link>
        </div>
        
        <div className="mt-16 mx-auto max-w-5xl rounded-2xl border border-gray-200 bg-gray-50 p-4 shadow-2xl">
          <div className="aspect-[16/9] bg-white rounded-xl border border-gray-100 flex items-center justify-center text-gray-400">
            [Здесь будет красивый скриншот вашей CRM]
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-gray-50 px-6 md:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Всё для идеального контроля</h2>
            <p className="text-gray-500">Больше никаких двойных бронирований и потерянных вещей.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-6">
                <Box size={24} />
              </div>
              <h3 className="text-xl font-bold mb-2">Учет инвентаря</h3>
              <p className="text-gray-500">Добавляйте оборудование партиями, контролируйте, что сейчас в аренде, а что на складе.</p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-6">
                <Clock size={24} />
              </div>
              <h3 className="text-xl font-bold mb-2">Гибкие тарифы</h3>
              <p className="text-gray-500">Сдавайте как поминутно (самокаты), так и посуточно (палатки). Система сама посчитает стоимость.</p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center mb-6">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-xl font-bold mb-2">Контроль просрочек</h3>
              <p className="text-gray-500">Живой счетчик опозданий и автоматический расчет штрафов прямо в карточке заказа.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 text-center text-gray-500 text-sm border-t border-gray-100">
        © {new Date().getFullYear()} ПрокатPRO. Все права защищены.
      </footer>
    </div>
  )
}