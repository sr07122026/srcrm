'use client'

import { useState, useEffect, useMemo } from 'react'
import { X, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, AlertTriangle, CheckCircle2, Ticket, Package } from 'lucide-react'

export interface CalendarProduct {
  id: string
  name: string
  sku: string
  total_quantity: number
}

export interface CalendarRental {
  id: string
  rental_number: number
  client_id?: string | null
  customer_name: string
  customer_phone: string
  status: 'active' | 'overdue' | 'booked' | 'completed' | 'cancelled' | string
  start_time: string
  end_time: string
  total_amount: number
  rental_items: { product_id: string; quantity: number }[]
}

interface Props {
  isOpen: boolean
  onClose: () => void
  products: CalendarProduct[]
  rentals: CalendarRental[]
  now: Date
  onCreateRental?: (productId: string, startIso: string) => void
  onOpenRental?: (rental: CalendarRental) => void
}

const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
const fmtDate = (date: Date) => date.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

const statusClasses = (status: string) => {
  switch (status) {
    case 'overdue': return 'bg-red-50 text-red-700 border-red-200'
    case 'booked': return 'bg-slate-50 text-slate-700 border-slate-200'
    case 'completed': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    default: return 'bg-blue-50 text-blue-700 border-blue-200'
  }
}

const statusIcons = (status: string) => {
  switch (status) {
    case 'overdue': return <AlertTriangle size={14} className="text-red-500" />
    case 'booked': return <Ticket size={14} className="text-slate-500" />
    case 'completed': return <CheckCircle2 size={14} className="text-emerald-500" />
    default: return <Clock size={14} className="text-blue-500" />
  }
}

export default function RentCalendarDrawer({
  isOpen, onClose, products, rentals, now, onCreateRental, onOpenRental,
}: Props) {
  const [viewDate, setViewDate] = useState<Date>(() => new Date())

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  const navigate = (dir: -1 | 1) => {
    const d = new Date(viewDate)
    d.setDate(d.getDate() + dir)
    setViewDate(d)
  }

  const goToday = () => setViewDate(new Date())

  // Фильтруем аренды, которые пересекаются с выбранным днем
  const dayStart = new Date(viewDate); dayStart.setHours(0, 0, 0, 0)
  const dayEnd = new Date(viewDate); dayEnd.setHours(23, 59, 59, 999)

  const dayRentals = rentals.filter(r => {
    if (r.status === 'cancelled') return false
    const rStart = new Date(r.start_time).getTime()
    const rEnd = new Date(r.end_time).getTime()
    return rStart <= dayEnd.getTime() && rEnd >= dayStart.getTime()
  })

  if (!isOpen) return null

  return (
    <>
      <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[500px] bg-gray-50 shadow-2xl flex flex-col">
        {/* Шапка */}
        <div className="px-4 py-4 bg-white border-b border-gray-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
              <CalendarIcon className="text-blue-600" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Календарь</h2>
              <p className="text-xs text-gray-500">Загруженность по дням</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition">
            <X size={20} />
          </button>
        </div>

        {/* Навигация по датам */}
        <div className="px-4 py-3 bg-white border-b border-gray-200 flex items-center justify-between shrink-0">
          <button onClick={() => navigate(-1)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><ChevronLeft size={20} /></button>
          <button onClick={goToday} className="font-semibold text-gray-900 capitalize">{fmtDate(viewDate)}</button>
          <button onClick={() => navigate(1)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><ChevronRight size={20} /></button>
        </div>

        {/* Список позиций и аренд */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {products.length === 0 && (
            <div className="text-center text-gray-500 text-sm mt-10">Нет позиций для отображения.</div>
          )}

          {products.map(product => {
            const productRentals = dayRentals.filter(r => r.rental_items.some(ri => ri.product_id === product.id))
            
            return (
              <div key={product.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                {/* Заголовок позиции */}
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package size={16} className="text-gray-400" />
                    <span className="font-bold text-gray-900">{product.name}</span>
                  </div>
                  <span className="text-xs font-medium text-gray-500 bg-white px-2 py-1 rounded-md border border-gray-200">{product.total_quantity} шт.</span>
                </div>

                {/* Аренды на этот день */}
                <div className="p-3 space-y-2">
                  {productRentals.length === 0 ? (
                    <button 
                      onClick={() => onCreateRental?.(product.id, dayStart.toISOString())}
                      className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-sm font-medium text-gray-400 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition flex items-center justify-center gap-2"
                    >
                      + Свободно (создать аренду)
                    </button>
                  ) : (
                    productRentals.map(rental => {
                      const item = rental.rental_items.find(ri => ri.product_id === product.id)
                      return (
                        <div 
                          key={rental.id} 
                          onClick={() => onOpenRental?.(rental)}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer hover:shadow-md transition ${statusClasses(rental.status)}`}
                        >
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2 font-bold text-sm mb-1">
                              {statusIcons(rental.status)} #{rental.rental_number} · {rental.customer_name}
                            </div>
                            <div className="text-xs opacity-80 flex items-center gap-1">
                              <Clock size={12} /> {fmtTime(rental.start_time)} — {fmtTime(rental.end_time)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-sm">{item?.quantity} шт.</div>
                            <div className="text-[10px] opacity-80">{rental.total_amount.toFixed(2)}</div>
                          </div>
                        </div>
                      )
                    })
                  )}
                  
                  {/* Если есть и аренды, и свободное место, показываем кнопку создания */}
                  {productRentals.length > 0 && (
                     <button 
                      onClick={() => onCreateRental?.(product.id, dayStart.toISOString())}
                      className="w-full py-2 text-xs font-medium text-gray-400 hover:text-blue-600 transition"
                    >
                      + Добавить ещё
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}