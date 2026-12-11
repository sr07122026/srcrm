'use client'

import Link from 'next/link'
import {
  Box, ArrowRight, ShieldCheck, Clock, Zap,
  Car, Wrench, Tent, Shirt, Bike, Hash, Wallet, PackageCheck,
  CheckCircle2
} from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-gray-900 overflow-x-hidden selection:bg-blue-100 selection:text-blue-900">
      {/* Декоративный фон (сетка) */}
      <div className="fixed inset-0 z-[-1] bg-[linear-gradient(to_right,#f0f0f0_1px,transparent_1px),linear-gradient(to_bottom,#f0f0f0_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-60"></div>

      {/* Шапка */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 transition-all duration-300">
        <div className="h-20 flex items-center justify-between px-6 md:px-12 max-w-7xl mx-auto">
          <div className="flex items-center gap-2.5 cursor-pointer">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Box className="text-white" size={24} />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-gray-900">ПрокатPRO</span>
          </div>
          <nav className="hidden md:flex gap-8 text-sm font-medium text-gray-500">
            <a href="#features" className="hover:text-blue-600 transition-colors">Возможности</a>
            <a href="#use-cases" className="hover:text-blue-600 transition-colors">Для кого</a>
            <a href="#pricing" className="hover:text-blue-600 transition-colors">Тарифы</a>
          </nav>
          <div className="flex items-center gap-3 sm:gap-5">
            <Link href="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition">
              Войти
            </Link>
            <Link href="/login" className="bg-gray-900 hover:bg-gray-800 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition shadow-md hover:shadow-lg">
              Начать бесплатно
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-24 pb-20 px-6 md:px-12 max-w-7xl mx-auto text-center relative">
        {/* Свечение за заголовком */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-blue-400/20 blur-[120px] rounded-full pointer-events-none -z-10"></div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-sm font-medium mb-8 shadow-sm">
          <Zap size={16} className="text-blue-500" /> Учёт аренды нового поколения
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 max-w-4xl mx-auto leading-[1.1] text-gray-900">
          Управляйте прокатом <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600">
            без хаоса в Excel
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          Универсальная CRM для проката любого имущества — авто и электротранспорт, инструмент и техника,
          снаряжение и одежда. Гибкие тарифы, учёт серийных номеров, залоги и автоматический расчёт просрочек.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/login" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all shadow-xl shadow-blue-500/30 hover:shadow-blue-500/40 hover:-translate-y-0.5 flex items-center justify-center gap-2 group">
            Попробовать бесплатно <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      {/* Для кого */}
      <section id="use-cases" className="py-24 px-6 md:px-12 bg-white relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">Одна система — любой прокат</h2>
            <p className="text-lg text-gray-500">Не важно, что вы сдаёте. ПрокатPRO подстраивается под ваш бизнес.</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-6">
            {[
              { Icon: Car, label: 'Авто и мото' },
              { Icon: Bike, label: 'Электротранспорт' },
              { Icon: Wrench, label: 'Инструмент' },
              { Icon: Tent, label: 'Снаряжение' },
              { Icon: Shirt, label: 'Одежда' },
            ].map(({ Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-4 p-6 rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                  <Icon size={28} />
                </div>
                <span className="text-sm font-semibold text-gray-700 text-center">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-[#f8fafc] px-6 md:px-12 border-y border-gray-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">Всё для идеального контроля</h2>
            <p className="text-lg text-gray-500">Больше никаких двойных бронирований и потерянных вещей.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 hover:shadow-lg transition-shadow duration-300">
              <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
                <Box size={28} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">Учёт позиций</h3>
              <p className="text-gray-500 leading-relaxed">
                Добавляйте имущество партиями, ведите серийные номера и артикулы. Всегда видно, что в аренде, а что на складе.
              </p>
            </div>
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 hover:shadow-lg transition-shadow duration-300">
              <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-6">
                <Clock size={28} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">Гибкие тарифы</h3>
              <p className="text-gray-500 leading-relaxed">
                Поминутно, почасово или посуточно. А также пакетные предложения (например, 3 часа со скидкой).
              </p>
            </div>
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 hover:shadow-lg transition-shadow duration-300">
              <div className="w-14 h-14 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-6">
                <ShieldCheck size={28} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">Контроль залогов</h3>
              <p className="text-gray-500 leading-relaxed">
                Фиксируйте залог в карточке клиента. Живой счётчик просрочек и автоматический расчёт штрафов.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mt-6">
            <div className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-gray-100 flex items-start gap-4">
              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0"><Hash size={20} /></div>
              <div><h4 className="font-bold text-gray-900 mb-1">Серийники</h4><p className="text-sm text-gray-500">Учёт по конкретным единицам.</p></div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-gray-100 flex items-start gap-4">
              <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center shrink-0"><Wallet size={20} /></div>
              <div><h4 className="font-bold text-gray-900 mb-1">Доплаты</h4><p className="text-sm text-gray-500">Любые манипуляции с ценой.</p></div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-gray-100 flex items-start gap-4">
              <div className="w-10 h-10 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center shrink-0"><PackageCheck size={20} /></div>
              <div><h4 className="font-bold text-gray-900 mb-1">Комплекты</h4><p className="text-sm text-gray-500">Сборные наборы для сдачи.</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 md:px-12 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">Простые и честные тарифы</h2>
            <p className="text-lg text-gray-500">Начните развивать прокат уже сегодня.</p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 items-stretch">
            {/* Базовый */}
            <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm flex flex-col hover:border-blue-200 transition-colors">
              <h3 className="text-2xl font-bold mb-2 text-gray-900">Базовый</h3>
              <div className="text-5xl font-extrabold text-gray-900 mb-2">20 <span className="text-xl font-medium text-gray-500">BYN/мес</span></div>
              <p className="text-sm text-gray-500 mb-8">Для небольшого проката на старте</p>
              
              <ul className="space-y-4 text-sm text-gray-700 mb-8 flex-1">
                <li className="flex items-center gap-3"><CheckCircle2 size={18} className="text-blue-500 shrink-0"/> До 3 точек проката</li>
                <li className="flex items-center gap-3"><CheckCircle2 size={18} className="text-blue-500 shrink-0"/> До 3 сотрудников</li>
                <li className="flex items-center gap-3"><CheckCircle2 size={18} className="text-blue-500 shrink-0"/> До 3 000 клиентов</li>
                <li className="flex items-center gap-3"><CheckCircle2 size={18} className="text-blue-500 shrink-0"/> До 3 000 единиц инвентаря</li>
              </ul>
              <Link href="/login" className="w-full text-center bg-gray-100 hover:bg-gray-200 text-gray-900 px-6 py-3.5 rounded-xl font-semibold transition">Начать</Link>
            </div>

            {/* Про */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 border border-blue-500 rounded-3xl p-8 shadow-2xl shadow-blue-500/20 text-white relative flex flex-col transform md:-translate-y-4">
              <div className="absolute top-0 right-8 -translate-y-1/2 bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">ПОПУЛЯРНЫЙ</div>
              <h3 className="text-2xl font-bold mb-2">Про</h3>
              <div className="text-5xl font-extrabold mb-2">40 <span className="text-xl font-medium text-blue-200">BYN/мес</span></div>
              <p className="text-sm text-blue-100 mb-8">Для растущей сети проката</p>
              
              <ul className="space-y-4 text-sm text-white mb-8 flex-1">
                <li className="flex items-center gap-3"><CheckCircle2 size={18} className="text-white shrink-0"/> До 10 точек проката</li>
                <li className="flex items-center gap-3"><CheckCircle2 size={18} className="text-white shrink-0"/> До 30 сотрудников</li>
                <li className="flex items-center gap-3"><CheckCircle2 size={18} className="text-white shrink-0"/> До 30 000 клиентов</li>
                <li className="flex items-center gap-3"><CheckCircle2 size={18} className="text-white shrink-0"/> До 30 000 единиц инвентаря</li>
              </ul>
              <Link href="/login" className="w-full text-center bg-white text-blue-700 hover:bg-blue-50 px-6 py-3.5 rounded-xl font-semibold transition shadow-lg">Начать</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 text-center text-gray-500 text-sm border-t border-gray-100 bg-white">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Box size={20} className="text-gray-400" />
          <span className="font-bold text-gray-900">ПрокатPRO</span>
        </div>
        <p>© {new Date().getFullYear()} Все права защищены.</p>
      </footer>
    </div>
  )
}