'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Package, Users, FileText, Tag } from 'lucide-react'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export default function ClientDataPage() {
  const router = useRouter()
  const params = useParams()
  const clientId = params.id as string
  
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [client, setClient] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [rentals, setRentals] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [tariffs, setTariffs] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<'products' | 'rentals' | 'clients' | 'tariffs'>('products')

  useEffect(() => {
    const checkAdminAndLoad = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.push('/login')

      const { data: profile } = await supabase.from('profiles').select('email').eq('id', user.id).single()
      if (!profile?.email) return router.push('/dashboard')

      const { data: adminData } = await supabase.from('admins').select('email').eq('email', profile.email).single()
      if (!adminData) return router.push('/dashboard')

      setIsAdmin(true)

      const [clientRes, productsRes, rentalsRes, clientsRes, tariffsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', clientId).single(),
        supabase.from('products').select('*, tariff:tariffs(*)').eq('user_id', clientId),
        supabase.from('rentals').select('*').eq('user_id', clientId).order('created_at', { ascending: false }),
        supabase.from('clients').select('*').eq('user_id', clientId),
        supabase.from('tariffs').select('*').eq('user_id', clientId)
      ])

      if (clientRes.data) setClient(clientRes.data)
      if (productsRes.data) setProducts(productsRes.data)
      if (rentalsRes.data) setRentals(rentalsRes.data)
      if (clientsRes.data) setClients(clientsRes.data)
      if (tariffsRes.data) setTariffs(tariffsRes.data)
      
      setLoading(false)
    }
    checkAdminAndLoad()
  }, [clientId, router])

  if (loading) return <div className="min-h-screen flex items-center justify-center text-blue-600">Загрузка...</div>
  if (!isAdmin) return <div className="min-h-screen flex items-center justify-center text-red-500 font-bold">Доступ запрещен</div>

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto">
        <button onClick={() => router.push('/admin')} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 font-medium"><ArrowLeft size={18}/> Назад в админку</button>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Данные клиента: {client?.email}</h1>
          <p className="text-sm text-gray-500 mt-1">Имя: {client?.full_name || '—'} · Тариф: {client?.plan === 'pro' ? 'PRO' : 'Базовый'}</p>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {[
            { id: 'products', label: 'Позиции', icon: Package, count: products.length },
            { id: 'rentals', label: 'Аренды', icon: FileText, count: rentals.length },
            { id: 'clients', label: 'Клиенты', icon: Users, count: clients.length },
            { id: 'tariffs', label: 'Тарифы', icon: Tag, count: tariffs.length },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition whitespace-nowrap ${
                activeTab === t.id ? 'bg-blue-600 text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <t.icon size={16} /> {t.label} ({t.count})
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {activeTab === 'products' && (
            <div className="divide-y divide-gray-100">
              {products.map(p => (
                <div key={p.id} className="p-4 flex justify-between items-center">
                  <div><div className="font-medium text-gray-900">{p.name}</div><div className="text-xs text-gray-500">SKU: {p.sku || '—'}</div></div>
                  <div className="text-sm text-gray-600">{p.total_quantity} шт. · {p.tariff?.name || 'Без тарифа'}</div>
                </div>
              ))}
              {products.length === 0 && <div className="p-8 text-center text-gray-500">Нет позиций</div>}
            </div>
          )}

          {activeTab === 'rentals' && (
            <div className="divide-y divide-gray-100">
              {rentals.map(r => (
                <div key={r.id} className="p-4 flex justify-between items-center">
                  <div><div className="font-medium text-gray-900">#{r.rental_number} · {r.customer_name}</div><div className="text-xs text-gray-500">{new Date(r.start_time).toLocaleString('ru-RU')} — {new Date(r.end_time).toLocaleString('ru-RU')}</div></div>
                  <div className="text-sm font-bold text-gray-900">{r.total_amount} BYN</div>
                </div>
              ))}
              {rentals.length === 0 && <div className="p-8 text-center text-gray-500">Нет аренд</div>}
            </div>
          )}

          {activeTab === 'clients' && (
            <div className="divide-y divide-gray-100">
              {clients.map(c => (
                <div key={c.id} className="p-4 flex justify-between items-center">
                  <div><div className="font-medium text-gray-900">{c.name}</div><div className="text-xs text-gray-500">{c.phone || '—'}</div></div>
                </div>
              ))}
              {clients.length === 0 && <div className="p-8 text-center text-gray-500">Нет клиентов</div>}
            </div>
          )}

          {activeTab === 'tariffs' && (
            <div className="divide-y divide-gray-100">
              {tariffs.map(t => (
                <div key={t.id} className="p-4 flex justify-between items-center">
                  <div className="font-medium text-gray-900">{t.name}</div>
                  <div className="text-sm text-gray-600">Мин: {t.price_per_minute} · Час: {t.price_per_hour} · Сутки: {t.price_per_day}</div>
                </div>
              ))}
              {tariffs.length === 0 && <div className="p-8 text-center text-gray-500">Нет тарифов</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}