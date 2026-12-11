'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import {
  X, ChevronLeft, ChevronRight, Calendar as CalendarIcon,
  Clock, AlertTriangle, CheckCircle2, Bookmark
} from 'lucide-react'

type Scale = 'day' | 'week' | 'month'

export interface CalendarProduct {
  id: string
  name: string
  sku: string
  total_quantity: number
}

export interface CalendarRental {
  id: string
  rental_number: number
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

const LEFT_COL_W = 160
const ROW_H = 80
const HEADER_H = 48

const SCALE_PX = {
  day: 70,
  week: 180,
  month: 50,
}

const MONTH_SHORT = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек']
const DAY_SHORT   = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб']

function getViewRange(baseDate: Date, scale: Scale) {
  const start = new Date(baseDate)
  start.setHours(0, 0, 0, 0)

  if (scale === 'week') {
    const day = start.getDay()
    start.setDate(start.getDate() + (day === 0 ? -6 : 1 - day))
  } else if (scale === 'month') {
    start.setDate(1)
  }

  const end = new Date(start)
  if (scale === 'day') end.setDate(end.getDate() + 1)
  else if (scale === 'week') end.setDate(end.getDate() + 7)
  else end.setMonth(end.getMonth() + 1)

  return { start, end }
}

function buildCells(start: Date, end: Date, scale: Scale) {
  const cells: { label: string; sub?: string; startMs: number; endMs: number }[] = []
  const cur = new Date(start)

  while (cur < end) {
    const startMs = cur.getTime()
    let label = '', sub: string | undefined

    if (scale === 'day') {
      label = cur.getHours().toString().padStart(2, '0') + ':00'
      cur.setHours(cur.getHours() + 1)
    } else {
      label = scale === 'week' ? `${DAY_SHORT[cur.getDay()]} ${cur.getDate()}` : String(cur.getDate())
      if (scale === 'month') sub = MONTH_SHORT[cur.getMonth()]
      cur.setDate(cur.getDate() + 1)
    }
    cells.push({ label, sub, startMs, endMs: cur.getTime() })
  }
  return cells
}

const fmtTime = (iso: string, withDate = false) => {
  const d = new Date(iso)
  if (withDate) return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

const statusClasses = (status: string) => {
  switch (status) {
    case 'overdue':   return 'bg-red-500 border-red-600'
    case 'booked':    return 'bg-slate-400 border-slate-500'
    case 'completed': return 'bg-emerald-500 border-emerald-600'
    case 'active':
    default:          return 'bg-blue-500 border-blue-600'
  }
}

export default function RentCalendarDrawer({
  isOpen, onClose, products, rentals, now, onCreateRental, onOpenRental,
}: Props) {
  const [scale, setScale] = useState<Scale>('day')
  const [viewDate, setViewDate] = useState<Date>(() => new Date())
  const scrollRef = useRef<HTMLDivElement>(null)
  const hasAutoScrolled = useRef(false)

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

  useEffect(() => {
    if (!isOpen) hasAutoScrolled.current = false
  }, [isOpen])

  const { viewStart, viewEnd, totalMs, cells, cellPx } = useMemo(() => {
    const { start, end } = getViewRange(viewDate, scale)
    const ms = end.getTime() - start.getTime()
    const px = SCALE_PX[scale]
    return {
      viewStart: start,
      viewEnd: end,
      totalMs: ms,
      cells: buildCells(start, end, scale),
      cellPx: px,
    }
  }, [viewDate, scale])

  const totalWidth = cells.length * cellPx

  const navigate = (dir: -1 | 1) => {
    const d = new Date(viewDate)
    if (scale === 'day') d.setDate(d.getDate() + dir)
    else if (scale === 'week') d.setDate(d.getDate() + 7 * dir)
    else d.setMonth(d.getMonth() + dir)
    setViewDate(d)
    hasAutoScrolled.current = false
  }

  const goToday = () => {
    setViewDate(new Date())
    hasAutoScrolled.current = false
  }

  useEffect(() => {
    if (!isOpen || scale !== 'day' || hasAutoScrolled.current) return
    requestAnimationFrame(() => {
      const c = scrollRef.current
      if (!c) return
      const nowMs = Date.now()
      const pct = (nowMs - viewStart.getTime()) / totalMs
      if (pct < 0 || pct > 1) return
      const nowX = LEFT_COL_W + pct * totalWidth
      c.scrollLeft = Math.max(0, nowX - (c.clientWidth - LEFT_COL_W) / 2)
      hasAutoScrolled.current = true
    })
  }, [isOpen, scale, viewStart, totalMs, totalWidth])

  const nowLeftPct = useMemo(() => {
    const t = now.getTime()
    if (t < viewStart.getTime() || t > viewEnd.getTime()) return null
    return ((t - viewStart.getTime()) / totalMs) * 100
  }, [now, viewStart, viewEnd, totalMs])

  const getBlockStyle = (r: CalendarRental): { left: string; width: string } | null => {
    const rStart = new Date(r.start_time).getTime()
    const rEnd = new Date(r.end_time).getTime()
    const s = Math.max(rStart, viewStart.getTime())
    const e = Math.min(rEnd, viewEnd.getTime())
    if (e <= s) return null
    return {
      left: `${((s - viewStart.getTime()) / totalMs) * 100}%`,
      width: `${((e - s) / totalMs) * 100}%`,
    }
  }

  const handleEmptyClick = (e: React.MouseEvent<HTMLDivElement>, productId: string) => {
    if (!onCreateRental) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const clickMs = viewStart.getTime() + ratio * totalMs

    let rounded: number
    if (scale === 'day') {
      const half = 30 * 60 * 1000
      rounded = Math.round(clickMs / half) * half
    } else {
      const d = new Date(clickMs)
      d.setHours(0, 0, 0, 0)
      rounded = d.getTime()
    }
    onCreateRental(productId, new Date(rounded).toISOString())
  }

  if (!isOpen) return null

  const periodLabel =
    scale === 'day'   ? viewStart.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }) :
    scale === 'week'  ? `${viewStart.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })} — ${new Date(viewEnd.getTime() - 1).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}` :
                        viewStart.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })

  return (
    <>
      <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[92%] lg:w-[85%] bg-white shadow-2xl flex flex-col">
        <div className="px-4 sm:px-6 py-3 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
              <CalendarIcon className="text-blue-600" size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-gray-900 truncate">Календарь загруженности</h2>
              <p className="text-xs text-gray-500 truncate">Клик по свободному времени — создать аренду</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex bg-gray-100 rounded-lg p-1">
              {(['day', 'week', 'month'] as Scale[]).map(s => (
                <button
                  key={s}
                  onClick={() => { setScale(s); hasAutoScrolled.current = false }}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition ${
                    scale === s ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {s === 'day' ? 'День' : s === 'week' ? 'Неделя' : 'Месяц'}
                </button>
              ))}
            </div>

            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <button onClick={() => navigate(-1)} className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-white rounded transition">
                <ChevronLeft size={16} />
              </button>
              <button onClick={goToday} className="px-2.5 sm:px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-white rounded transition">
                Сегодня
              </button>
              <button onClick={() => navigate(1)} className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-white rounded transition">
                <ChevronRight size={16} />
              </button>
            </div>

            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-6 py-2 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between gap-4 flex-wrap">
          <span className="text-sm font-medium text-gray-700">{periodLabel}</span>
          <div className="flex items-center gap-3 text-[11px] text-gray-500">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-blue-500"></span> В работе</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-500"></span> Просрочен</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-slate-400"></span> Бронь</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span> Завершён</span>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-auto bg-gray-50/30">
          <div style={{ minWidth: LEFT_COL_W + totalWidth }}>

            <div className="flex sticky top-0 bg-white z-20 border-b border-gray-200" style={{ height: HEADER_H }}>
              <div
                className="shrink-0 sticky left-0 z-30 bg-gray-50 border-r border-gray-200 flex items-center px-3"
                style={{ width: LEFT_COL_W }}
              >
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Инвентарь</span>
              </div>
              {cells.map((cell, i) => (
                <div
                  key={i}
                  style={{ width: cellPx }}
                  className="shrink-0 border-r border-gray-100 flex flex-col items-center justify-center"
                >
                  <span className="text-xs font-semibold text-gray-700">{cell.label}</span>
                  {cell.sub && <span className="text-[10px] text-gray-400">{cell.sub}</span>}
                </div>
              ))}
            </div>

            {products.length === 0 && (
              <div className="p-10 text-center text-gray-500 text-sm">
                Нет инвентаря. Добавьте позиции, чтобы увидеть календарь.
              </div>
            )}

            {products.map(product => {
              const productRentals = rentals.filter(
                r => r.status !== 'cancelled' &&
                     r.rental_items.some(ri => ri.product_id === product.id)
              )

              return (
                <div key={product.id} className="flex border-b border-gray-100" style={{ height: ROW_H }}>
                  <div
                    className="shrink-0 sticky left-0 z-10 bg-gray-50 border-r border-gray-200 flex items-center px-3"
                    style={{ width: LEFT_COL_W }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">{product.name}</div>
                        <div className="text-[11px] text-gray-500 truncate">{product.sku || '—'}</div>
                      </div>
                    </div>
                  </div>

                  <div
                    className="relative cursor-pointer hover:bg-blue-50/30 transition-colors"
                    style={{ width: totalWidth }}
                    onClick={(e) => handleEmptyClick(e, product.id)}
                  >
                    <div className="absolute inset-0 flex pointer-events-none">
                      {cells.map((_, i) => (
                        <div
                          key={i}
                          style={{ width: cellPx }}
                          className="border-r border-gray-100 h-full shrink-0"
                        />
                      ))}
                    </div>

                    {productRentals.map(rental => {
                      const style = getBlockStyle(rental)
                      if (!style) return null
                      const item = rental.rental_items.find(ri => ri.product_id === product.id)
                      const cls = statusClasses(rental.status)

                      return (
                        <div
                          key={rental.id}
                          style={style}
                          onClick={(e) => { e.stopPropagation(); onOpenRental?.(rental) }}
                          className={`absolute top-2 bottom-2 ${cls} border rounded-lg text-white shadow-sm cursor-pointer hover:brightness-110 hover:shadow-md transition group/block`}
                        >
                          <div className="h-full overflow-hidden px-2 py-1.5">
                            <div className="text-[11px] font-bold truncate">
                              #{rental.rental_number} · {rental.customer_name}
                            </div>
                            <div className="text-[10px] opacity-90 truncate">
                              {item?.quantity || 1} шт · {rental.total_amount.toFixed(2)} BYN
                            </div>
                          </div>

                          <div className="hidden group-hover/block:block absolute z-40 left-1/2 -translate-x-1/2 bottom-full mb-2 w-56 p-3 bg-gray-900 text-white text-xs rounded-lg shadow-2xl pointer-events-none">
                            <div className="font-semibold mb-1 flex items-center gap-1">
                              {rental.status === 'overdue'
                                ? <AlertTriangle size={12} className="text-red-400" />
                                : rental.status === 'booked'
                                ? <Bookmark size={12} className="text-slate-300" />
                                : rental.status === 'completed'
                                ? <CheckCircle2 size={12} className="text-emerald-400" />
                                : <Clock size={12} className="text-blue-400" />}
                              Заказ #{rental.rental_number}
                            </div>
                            <div className="opacity-90 mb-1">{rental.customer_name}</div>
                            <div className="opacity-70 mb-1">{rental.customer_phone}</div>
                            <div className="opacity-80 mb-2 flex items-center gap-1">
                              <Clock size={11} />
                              {fmtTime(rental.start_time, scale !== 'day')} — {fmtTime(rental.end_time, scale !== 'day')}
                            </div>
                            <div className="font-bold">{rental.total_amount.toFixed(2)} BYN</div>
                            <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900" />
                          </div>
                        </div>
                      )
                    })}

                    {nowLeftPct !== null && (
                      <div
                        className="absolute top-0 bottom-0 w-px bg-red-500 z-20 pointer-events-none"
                        style={{ left: `${nowLeftPct}%` }}
                      >
                        <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-red-500 rounded-full shadow" />
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}