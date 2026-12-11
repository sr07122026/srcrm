'use client'

import Link from 'next/link'
import {
  Box, ArrowRight, ShieldCheck, Clock, Zap,
  Car, Wrench, Tent, Shirt, Bike, Hash, Wallet, PackageCheck
} from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-gray-900">
      <header className="h-20 flex items-center justify-between px-6 md:px-12 max-w-7xl mx-auto border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Box className="text-white" size={24} />
          </div>
          <span className="text-2xl font-bold tracking-tight">ПрокатPRO</span>
        </div>
        <nav className="hidden md:flex gap-8 text-sm font-medium text-gray-500">
          <a href="#features" className="hover:text-gray-900 transition">Возможности</a>
          <a href="#use-cases" className="hover:text-gray-900 transition">Для кого</a>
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

      <section className="pt-24 pb-20 px-6 md:px-12 max-w-7xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 text-sm font-medium mb-6">
          <Zap size={16} /> Учёт аренды нового поколения
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 max-w-4xl mx-auto leading-tight">
          Управляйте прокатом{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
            без хаоса в Excel
          </span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10">
          Универсальная CRM для проката любого имущества — авто и электротранспорт, инструмент и техника,
          снаряжение и одежда. Гибкие тарифы (минуты, часы, сутки), учёт серийных номеров и артикулов,
          залоги, автоматический расчёт просрочек и контроль остатков.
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

      <section id="use-cases" className="py-20 px-6 md:px-12 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Одна система — любой прокат</h2>
            <p className="text-gray-500">Не важно, что вы сдаёте. ПрокатPRO подстраивается под ваш бизнес.</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { Icon: Car, label: 'Авто и мото' },
              { Icon: Bike, label: 'Электротранспорт' },
              { Icon: Wrench, label: 'Инструмент и техника' },
              { Icon: Tent, label: 'Снаряжение и туризм' },
              { Icon: Shirt, label: 'Одежда и костюмы' },
            ].map(({ Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-3 p-5 rounded-2xl border border-gray-100 bg-gray-50 hover:bg-white hover:shadow-md transition">
                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                  <Icon size={24} />
                </div>
                <span className="text-sm font-medium text-gray-700 text-center">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-20 bg-gray-50 px-6 md:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Всё для идеального контроля</h2>
            <p className="text-gray-500">Больше никаких двойных бронирований, потерянных вещей и забытых залогов.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-6"><Box size={24} /></div>
              <h3 className="text-xl font-bold mb-2">Учёт позиций</h3>
              <p className="text-gray-500">Добавляйте имущество партиями, ведите серийные номера и артикулы, контролируйте, что сейчас в аренде, что на складе, а что на ремонте.</p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-6"><Clock size={24} /></div>
              <h3 className="text-xl font-bold mb-2">Гибкие тарифы</h3>
              <p className="text-gray-500">Сдавайте поминутно (самокаты), почасово (инструмент) или посуточно (палатки, авто). Система сама посчитает стоимость.</p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center mb-6"><ShieldCheck size={24} /></div>
              <h3 className="text-xl font-bold mb-2">Контроль просрочек</h3>
              <p className="text-gray-500">Живой счётчик опозданий и автоматический расчёт штрафов прямо в карточке заказа. Плюс — учёт залогов.</p>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-8 mt-8">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4">
              <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0"><Hash size={20} /></div>
              <div><h4 className="font-bold mb-1">Серийные номера и артикулы</h4><p className="text-sm text-gray-500">Учёт конкретных единиц: по серийнику, SKU или инвентарному номеру.</p></div>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4">
              <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center shrink-0"><Wallet size={20} /></div>
              <div><h4 className="font-bold mb-1">Залоги и доплаты</h4><p className="text-sm text-gray-500">Фиксируйте залог в карточке аренды — менеджер всегда видит сумму.</p></div>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4">
              <div className="w-10 h-10 bg-violet-100 text-violet-600 rounded-xl flex items-center justify-center shrink-0"><PackageCheck size={20} /></div>
              <div><h4 className="font-bold mb-1">Комплекты и услуги</h4><p className="text-sm text-gray-500">Собирайте наборы (палатка + спальник) и добавляйте услуги (доставка, сборка).</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20 px-6 md:px-12 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Простые тарифы</h2>
            <p className="text-gray-500">Начните с 20 BYN — этого хватит небольшому прокату. Растёте — переходите на Про.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
              <h3 className="text-2xl font-bold mb-2">Базовый</h3>
              <div className="text-4xl font-bold text-gray-900 mb-1">20 BYN<span className="text-base font-normal text-gray-500"> / мес</span></div>
              <p className="text-sm text-gray-500 mb-6">Для небольшого проката на старте</p>
              <ul className="space-y-3 text-sm text-gray-700">
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-500 shrink-0"/> До 3 точек проката</li>
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-500 shrink-0"/> До 3 сотрудников</li>
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-500 shrink-0"/> До 3 000 клиентов</li>
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-500 shrink-0"/> До 3 000 единиц инвентаря</li>
              </ul>
              <Link href="/login" className="mt-8 block text-center bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium transition">Начать</Link>
            </div>
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 border border-blue-500 rounded-2xl p-8 shadow-xl text-white relative">
              <div className="absolute top-4 right-4 bg-amber-400 text-gray-900 text-xs font-bold px-3 py-1 rounded-full">ПОПУЛЯРНЫЙ</div>
              <h3 className="text-2xl font-bold mb-2">Про</h3>
              <div className="text-4xl font-bold mb-1">40 BYN<span className="text-base font-normal text-blue-100"> / мес</span></div>
              <p className="text-sm text-blue-100 mb-6">Для растущей сети проката</p>
              <ul className="space-y-3 text-sm text-blue-50">
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="shrink-0"/> До 10 точек проката</li>
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="shrink-0"/> До 30 сотрудников</li>
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="shrink-0"/> До 30 000 клиентов</li>
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="shrink-0"/> До 30 000 единиц инвентаря</li>
              </ul>
              <Link href="/login" className="mt-8 block text-center bg-white text-blue-700 hover:bg-blue-50 px-6 py-3 rounded-xl font-medium transition">Начать</Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-8 text-center text-gray-500 text-sm border-t border-gray-100">
        © {new Date().getFullYear()} ПрокатPRO. Все права защищены.
      </footer>
    </div>
  )
}