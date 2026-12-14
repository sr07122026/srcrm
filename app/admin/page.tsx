'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import { Users, Crown, Wallet, TrendingUp, LogOut, ArrowLeft, Search, Settings, Lock, FileText, AlertTriangle } from 'lucide-react'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const ADMIN_PASSWORD = 'srooo2026admin'

export default function AdminDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [password, setPassword] = useState('')
  const [isPasswordCorrect, setIsPasswordCorrect] = useState(false)
  const [clients, setClients] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [stats, setStats] = useState({ total: 0, pro: 0, free: 0, revenue: 0 })
  const [editingClient, setEditingClient] = useState<any>(null)
  const [editForm, setEditForm] = useState({ plan: 'free', plan_expires_at: '', custom_locations_limit: '', custom_staff_limit: '', custom_clients_limit: '', custom_products_limit: '' })

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.push('/login')

      const { data: adminData } = await supabase.from('admins').select('email').eq('email', user.email).single()
      if (!adminData) { setIsAdmin(false); setLoading(false); return }

      setIsAdmin(true)
      setLoading(false)
    }
    checkAdmin()
  }, [router])

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (password === ADMIN_PASSWORD) {
      setIsPasswordCorrect(true)
      sessionStorage.setItem('admin_auth', 'true')
      loadClients()
    } else {
      alert('Неверный пароль')
    }
  }

  const loadClients = async () => {
    const { data: profiles } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    if (profiles) {
      setClients(profiles)
      const proCount = profiles.filter(p => p.plan === 'pro').length
      setStats({ total: profiles.length, pro: proCount, free: profiles.length - proCount, revenue: proCount * 40 })
    }
  }

  useEffect(() => {
    if (sessionStorage.getItem('admin_auth') === 'true' && isAdmin) {
      setIsPasswordCorrect(true)
      loadClients()
    }
  }, [isAdmin])

  const togglePlan = async (id: string, currentPlan: string) => {
    const newPlan = currentPlan === 'pro' ? 'free' : 'pro'
    if (!confirm(`Изменить тариф на ${newPlan === 'pro' ? 'PRO' : 'Базовый'}?`)) return
    const payload: any = { plan: newPlan }
    if (newPlan === 'pro') payload.plan_expires_at = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    else payload.plan_expires_at = null
    const { error } = await supabase.from('profiles').update(payload).eq('id', id)
    if (error) alert('Ошибка: ' + error.message)
    else await loadClients()
  }

  const extendSubscription = async (id: string, days: number = 30) => {
    const newExpiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
    const { error } = await supabase.from('profiles').update({ plan: 'pro', plan_expires_at: newExpiry }).eq('id', id)
    if (error) alert('Ошибка: ' + error.message)
    else await loadClients()
  }

  const openEditLimits = (client: any) => {
    setEditingClient(client)
    setEditForm({
      plan: client.plan || 'free',
      plan_expires_at: client.plan_expires_at ? new Date(client.plan_expires_at).toISOString().slice(0, 16) : '',
      custom_locations_limit: client.custom_locations_limit?.toString() || '',
      custom_staff_limit: client.custom_staff_limit?.toString() || '',
      custom_clients_limit: client.custom_clients_limit?.toString() || '',
      custom_products_limit: client.custom_products_limit?.toString() || '',
    })
  }

  const saveLimits = async () => {
    if (!editingClient) return
    const payload: any = {
      plan: editForm.plan,
      plan_expires_at: editForm.plan_expires_at ? new Date(editForm.plan_expires_at).toISOString() : null,
      custom_locations_limit: editForm.custom_locations_limit ? Number(editForm.custom_locations_limit) : null,
      custom_staff_limit: editForm.custom_staff_limit ? Number(editForm.custom_staff_limit) : null,
      custom_clients_limit: editForm.custom_clients_limit ? Number(editForm.custom_clients_limit) : null,
      custom_products_limit: editForm.custom_products_limit ? Number(editForm.custom_products_limit) : null,
    }
    const { error } = await supabase.from('profiles').update(payload).eq('id', editingClient.id)
    if (error) alert('Ошибка: ' + error.message)
    else { setEditingClient(null); await loadClients(); alert('Лимиты сохранены ✓') }
  }

  const filteredClients = clients.filter(c => !searchQuery || c.email?.toLowerCase().includes(searchQuery.toLowerCase()) || c.full_name?.toLowerCase().includes(searchQuery.toLowerCase()))

  // Подсчёт истекающих подписок
  const expiringClients = clients.filter(c => {
    if (c.plan !== 'pro' || !c.plan_expires_at) return false
    const days = Math.ceil((new Date(c.plan_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    return days <= 7 && days >= 0
  })

  if (loading) return <div className="min-h-screen flex items-center justify-center text-blue-600">Загрузка...</div>
  if (!isAdmin) return <div className="min-h-screen flex items-center justify-center flex-col gap-4"><div className="text-red-500 font-bold text-xl">Доступ запрещен</div><button onClick={() => router.push('/dashboard')} className="text-blue-600 hover:underline">Вернуться в CRM</button></div>

  if (!isPasswordCorrect) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm border border-gray-200">
          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4"><Lock size={24} /></div>
          <h2 className="text-xl font-bold text-center text-gray-900 mb-2">Вход в админку</h2>
          <p className="text-sm text-center text-gray-500 mb-6">Введите секретный пароль</p>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Пароль" className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20" autoFocus />
            <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition">Войти</button>
          </form>
          <button onClick={() => router.push('/dashboard')} className="w-full mt-3 text-sm text-gray-500 hover:text-gray-700">Вернуться в CRM</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Суперадминка</h1>
            <p className="text-sm text-gray-500">Управление клиентами ПрокатPRO</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/dashboard')} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"><ArrowLeft size={16}/> В CRM</button>
            <button onClick={() => { sessionStorage.removeItem('admin_auth'); supabase.auth.signOut(); }} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"><LogOut size={16}/> Выйти</button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8">
          <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-200"><div className="flex items-center gap-2 text-gray-500 text-xs md:text-sm mb-2"><Users size={16}/> Всего клиентов</div><div className="text-2xl md:text-3xl font-bold text-gray-900">{stats.total}</div></div>
          <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-200"><div className="flex items-center gap-2 text-gray-500 text-xs md:text-sm mb-2"><Crown size={16}/> На PRO</div><div className="text-2xl md:text-3xl font-bold text-amber-500">{stats.pro}</div></div>
          <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-200"><div className="flex items-center gap-2 text-gray-500 text-xs md:text-sm mb-2"><Users size={16}/> На Базовом</div><div className="text-2xl md:text-3xl font-bold text-blue-500">{stats.free}</div></div>
          <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-200"><div className="flex items-center gap-2 text-gray-500 text-xs md:text-sm mb-2"><Wallet size={16}/> Выручка (мес)</div><div className="text-2xl md:text-3xl font-bold text-emerald-500">{stats.revenue} BYN</div></div>
        </div>

        {expiringClients.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6">
            <h3 className="font-bold text-amber-800 mb-3 flex items-center gap-2"><AlertTriangle size={18} /> Истекающие подписки (в ближайшие 7 дней)</h3>
            <div className="space-y-2">
              {expiringClients.map(c => {
                const days = Math.ceil((new Date(c.plan_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                return (
                  <div key={c.id} className="flex items-center justify-between bg-white p-3 rounded-xl">
                    <div>
                      <div className="font-medium text-gray-900">{c.email}</div>
                      <div className="text-xs text-amber-600">Истекает через {days} дн.</div>
                    </div>
                    <button onClick={() => extendSubscription(c.id, 30)} className="text-xs font-medium px-3 py-1.5 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition">Продлить на 30 дней</button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col sm:flex-row justify-between gap-3">
            <h2 className="font-bold text-gray-800 flex items-center gap-2"><TrendingUp size={18}/> Все клиенты</h2>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input type="text" placeholder="Поиск по email..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Тариф</th>
                  <th className="px-4 py-3 font-medium">Окончание</th>
                  <th className="px-4 py-3 font-medium text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredClients.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 text-gray-900">{c.email}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-bold ${c.plan === 'pro' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>{c.plan === 'pro' ? 'PRO' : 'Базовый'}</span></td>
                    <td className="px-4 py-3 text-gray-500">{c.plan_expires_at ? new Date(c.plan_expires_at).toLocaleDateString('ru-RU') : '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {c.plan === 'pro' ? (
                          <>
                            <button onClick={() => extendSubscription(c.id, 30)} className="text-xs font-medium px-3 py-1.5 rounded-lg text-emerald-600 hover:text-emerald-800 bg-emerald-50">Продлить на 30 дн.</button>
                            <button onClick={() => togglePlan(c.id, c.plan)} className="text-xs font-medium px-3 py-1.5 rounded-lg text-red-600 hover:text-red-800 bg-red-50">Понизить</button>
                          </>
                        ) : (
                          <button onClick={() => togglePlan(c.id, c.plan)} className="text-xs font-medium px-3 py-1.5 rounded-lg text-amber-600 hover:text-amber-800 bg-amber-50">Включить PRO</button>
                        )}
                        <button onClick={() => router.push(`/admin/client/${c.id}`)} className="p-1.5 text-gray-400 hover:text-emerald-600 bg-gray-50 rounded-lg" title="Просмотр данных клиента"><FileText size={16} /></button>
                        <button onClick={() => openEditLimits(c)} className="p-1.5 text-gray-400 hover:text-blue-600 bg-gray-50 rounded-lg" title="Изменить лимиты"><Settings size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredClients.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">Клиентов не найдено</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editingClient && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900">Лимиты для {editingClient.email}</h2>
              <button onClick={() => setEditingClient(null)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="space-y-4">
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Тариф</label><select value={editForm.plan} onChange={e => setEditForm({ ...editForm, plan: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm"><option value="free">Базовый</option><option value="pro">Про</option></select></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Окончание подписки</label><input type="datetime-local" value={editForm.plan_expires_at} onChange={e => setEditForm({ ...editForm, plan_expires_at: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm" /></div>
              <div className="border-t border-gray-100 pt-3 mt-3">
                <h3 className="text-sm font-bold text-gray-900 mb-2">Индивидуальные лимиты (если пусто — стандартные)</h3>
                <div className="space-y-2">
                  <div><label className="text-xs text-gray-500">Точки проката</label><input type="number" value={editForm.custom_locations_limit} onChange={e => setEditForm({ ...editForm, custom_locations_limit: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Стандартный" /></div>
                  <div><label className="text-xs text-gray-500">Сотрудники</label><input type="number" value={editForm.custom_staff_limit} onChange={e => setEditForm({ ...editForm, custom_staff_limit: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Стандартный" /></div>
                  <div><label className="text-xs text-gray-500">Клиенты</label><input type="number" value={editForm.custom_clients_limit} onChange={e => setEditForm({ ...editForm, custom_clients_limit: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Стандартный" /></div>
                  <div><label className="text-xs text-gray-500">Позиции</label><input type="number" value={editForm.custom_products_limit} onChange={e => setEditForm({ ...editForm, custom_products_limit: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Стандартный" /></div>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setEditingClient(null)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button>
              <button onClick={saveLimits} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg font-medium text-sm">Сохранить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
