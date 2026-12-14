'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import {
  Box, Plus, Clock, AlertTriangle, Play, LogOut, Menu, X, Bell, ChevronRight, CheckCircle2, FileText, Tag, 
  Crown, Calendar as CalendarIcon, Percent, Trash2, Ticket, TrendingUp, Pencil, AlertOctagon, Settings as SettingsIcon, 
  Save, Search, Users, Phone, Send, ShoppingBag, Package, Layers, Briefcase, BarChart3, Wallet, Coins, MapPin, Download, Printer
} from 'lucide-react'
import RentCalendarDrawer from './RentCalendarDrawer'
import { useNowSec } from './useNow'
import Pagination from './Pagination'
import { exportToCSV } from './exportUtils'

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || ''
const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || ''
const supabaseUrl = rawUrl.startsWith('http') ? rawUrl : 'https://placeholder.supabase.co'
const supabaseKey = rawKey || 'placeholder-key'
const supabase = createClient(supabaseUrl, supabaseKey)

type TariffType = 'minute' | 'hour' | 'day'
type Tab = 'analytics' | 'orders' | 'clients' | 'inventory' | 'bundles' | 'services' | 'tariffs' | 'adjustments' | 'locations' | 'staff' | 'settings'
type AdjustKind = 'discount' | 'markup'
type ProductStatus = 'available' | 'broken'
type Currency = 'BYN' | 'RUB' | 'KZT' | 'USD'

const TAB_LABELS: Record<Tab, string> = {
  analytics: 'Аналитика', orders: 'Аренды', clients: 'Клиенты', inventory: 'Позиции',
  bundles: 'Комплекты', services: 'Услуги', tariffs: 'Тарифы', adjustments: 'Скидки/наценки',
  locations: 'Точки проката', staff: 'Сотрудники', settings: 'Настройки',
}

interface Profile { 
  id: string; email: string; plan: string; currency: Currency; timezone: string; full_name: string | null; phone: string | null;
  company_name?: string | null; unp?: string | null; legal_address?: string | null; bank_account?: string | null; bank_name?: string | null;
  plan_expires_at?: string | null;
  custom_locations_limit?: number | null; custom_staff_limit?: number | null; custom_clients_limit?: number | null; custom_products_limit?: number | null;
}
interface Client { id: string; name: string; phone: string | null; telegram: string | null; notes: string | null }
interface Tariff { id: string; name: string; price_per_minute: number | null; price_per_hour: number | null; price_per_day: number | null; overdue_rate_per_minute: number | null; min_duration: number | null }
interface TariffPackage { id: string; tariff_id: string; type: 'hour' | 'day'; duration: number; price: number }
interface Product { id: string; name: string; sku: string; total_quantity: number; tariff_id: string | null; status: ProductStatus; tariff?: Tariff }
interface Adjustment { id: string; name: string; kind: AdjustKind; type: 'percent' | 'fixed'; value: number; is_active: boolean }
interface Service { id: string; name: string; price: number }
interface Bundle { id: string; name: string; price: number; notes: string | null }
interface BundleItem { id: string; bundle_id: string; product_id: string; quantity: number }
interface Location { id: string; name: string; address: string | null; phone: string | null }
interface Staff { id: string; name: string; phone: string | null; role: string; location_id: string | null }

interface FormItem { product_id: string; quantity: number }
interface FormService { service_id: string; quantity: number }
interface RentalItem { id?: string; product_id: string; quantity: number; applied_rate: number; product?: Product }
interface RentalService { id?: string; service_id: string; quantity: number; price: number; service?: Service }

interface Rental {
  id: string; rental_number: number; client_id: string | null; customer_name: string; customer_phone: string;
  status: string; start_time: string; end_time: string; payment_date: string | null; created_at?: string; tariff_type: TariffType;
  bundle_id: string | null; bundle_quantity: number | null;
  duration_units: number; base_amount: number; services_amount?: number;
  discount_amount: number; markup_amount: number; overdue_amount: number; total_amount: number; 
  rental_items: RentalItem[]; rental_services?: RentalService[];
  deposit_note?: string;
}

const PLAN_LIMITS = {
  free: { name: 'Базовый', price: 20, locations: 3, staff: 3, clients: 3000, products: 3000 },
  pro:  { name: 'Про',     price: 40, locations: 10, staff: 30, clients: 30000, products: 30000 },
} as const

const CURRENCIES: { value: Currency; label: string; symbol: string }[] = [
  { value: 'BYN', label: 'Белорусский рубль', symbol: 'Br' },
  { value: 'RUB', label: 'Российский рубль', symbol: '₽' },
  { value: 'KZT', label: 'Казахстанский тенге', symbol: '₸' },
  { value: 'USD', label: 'Доллар США', symbol: '$' },
]

const TIMEZONES: { value: string; label: string }[] = [
  { value: 'Europe/Minsk', label: 'Минск (UTC+3)' }, { value: 'Europe/Moscow', label: 'Москва (UTC+3)' },
  { value: 'Europe/Kaliningrad', label: 'Калининград (UTC+2)' }, { value: 'Europe/Samara', label: 'Самара (UTC+4)' },
  { value: 'Asia/Yekaterinburg', label: 'Екатеринбург (UTC+5)' }, { value: 'Asia/Omsk', label: 'Омск (UTC+6)' },
  { value: 'Asia/Novosibirsk', label: 'Новосибирск (UTC+7)' }, { value: 'Asia/Krasnoyarsk', label: 'Красноярск (UTC+7)' },
  { value: 'Asia/Irkutsk', label: 'Иркутск (UTC+8)' }, { value: 'Asia/Yakutsk', label: 'Якутск (UTC+9)' },
  { value: 'Asia/Vladivostok', label: 'Владивосток (UTC+10)' }, { value: 'Asia/Magadan', label: 'Магадан (UTC+11)' },
  { value: 'Asia/Kamchatka', label: 'Камчатка (UTC+12)' }, { value: 'Asia/Almaty', label: 'Алматы (UTC+6)' },
  { value: 'UTC', label: 'UTC (всемирное)' },
]

export default function RentalCRM() {
  const router = useRouter()
  const now = useNowSec()

  const [session, setSession] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('orders')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'overdue' | 'completed' | 'booked'>('all')
  const [selectedRentals, setSelectedRentals] = useState<string[]>([])
  const [showOverdueAlert, setShowOverdueAlert] = useState(false)

  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [tariffs, setTariffs] = useState<Tariff[]>([])
  const [tariffPackages, setTariffPackages] = useState<TariffPackage[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [adjustments, setAdjustments] = useState<Adjustment[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [rentals, setRentals] = useState<Rental[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [bundles, setBundles] = useState<Bundle[]>([])
  const [bundleItems, setBundleItems] = useState<BundleItem[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [locationsAvailable, setLocationsAvailable] = useState(true)
  const [staffAvailable, setStaffAvailable] = useState(true)
  
  const [loading, setLoading] = useState(true)

  // Модалки
  const [isTariffModalOpen, setIsTariffModalOpen] = useState(false)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [isRentalModalOpen, setIsRentalModalOpen] = useState(false)
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false)
  const [isClientModalOpen, setIsClientModalOpen] = useState(false)
  const [isBundleModalOpen, setIsBundleModalOpen] = useState(false)
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false)
  const [returnRental, setReturnRental] = useState<Rental | null>(null)
  const [isProModalOpen, setIsProModalOpen] = useState(false)
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)
  const [isExtendModalOpen, setIsExtendModalOpen] = useState(false)
  const [extendRental, setExtendRental] = useState<Rental | null>(null)
  const [newEndTime, setNewEndTime] = useState('')

  // Редактирование
  const [editingTariff, setEditingTariff] = useState<Tariff | null>(null)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editingAdjustment, setEditingAdjustment] = useState<Adjustment | null>(null)
  const [editingRental, setEditingRental] = useState<Rental | null>(null)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [editingBundle, setEditingBundle] = useState<Bundle | null>(null)
  const [editingService, setEditingService] = useState<Service | null>(null)

  // Формы
  const [tariffForm, setTariffForm] = useState<Partial<Tariff>>({})
  const [productForm, setProductForm] = useState<Partial<Product>>({})
  const [adjustmentForm, setAdjustmentForm] = useState<{ name: string; kind: AdjustKind; type: 'percent' | 'fixed'; value: string }>({ name: '', kind: 'discount', type: 'percent', value: '' })
  const [clientForm, setClientForm] = useState({ name: '', phone: '', telegram: '', notes: '' })
  const [serviceForm, setServiceForm] = useState({ name: '', price: '' })
  const [bundleForm, setBundleForm] = useState({ name: '', price: '', notes: '', items: [{ product_id: '', quantity: 1 }] as FormItem[] })
  
  const [rentalForm, setRentalForm] = useState({
    type: 'products' as 'products' | 'bundle',
    bundle_id: '', bundle_quantity: 1,
    client_id: '', customer_name: '', customer_phone: '', start_time: '', end_time: '', tariff_type: 'hour' as TariffType,
    items: [{ product_id: '', quantity: 1 }] as FormItem[], 
    appliedServices: [{ service_id: '', quantity: 1 }] as FormService[],
    discount_id: '', markup_id: '',
    deposit_note: '',
  })

  const [manualTotal, setManualTotal] = useState<string>('')
  const [manualOverdueAmount, setManualOverdueAmount] = useState<string>('')
  
  const [settingsForm, setSettingsForm] = useState<{ 
    currency: Currency; timezone: string; full_name: string; phone: string;
    company_name: string; unp: string; legal_address: string; bank_account: string; bank_name: string;
  }>({ 
    currency: 'BYN', timezone: 'Europe/Minsk', full_name: '', phone: '',
    company_name: '', unp: '', legal_address: '', bank_account: '', bank_name: ''
  })
  const [isSavingSettings, setIsSavingSettings] = useState(false)

  const [exportStartDate, setExportStartDate] = useState('')
  const [exportEndDate, setExportEndDate] = useState('')
  const [sortField, setSortField] = useState<'date' | 'amount'>('date')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')

  useEffect(() => { setSearchQuery(''); setCurrentPage(1); setStatusFilter('all') }, [activeTab])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.push('/login')
      else { setSession(data.session); loadData(data.session.user.id) }
    })
    const { data: authListener } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (event === 'SIGNED_OUT' || !currentSession) router.push('/login')
      else setSession(currentSession)
    })
    return () => authListener.subscription.unsubscribe()
  }, [router])

  // Автообновление
  useEffect(() => {
    if (!session?.user) return
    const interval = setInterval(() => { loadData(session.user.id) }, 30000)
    return () => clearInterval(interval)
  }, [session])

  const loadData = async (userId: string) => {
    setLoading(true)
    const [pRes, tRes, tpRes, prRes, adjRes, srvRes, rRes, cRes, bRes, biRes, locRes, stfRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('tariffs').select('*').order('created_at', { ascending: false }),
      supabase.from('tariff_packages').select('*'),
      supabase.from('products').select('*, tariff:tariffs(*)').order('created_at', { ascending: false }),
      supabase.from('discounts').select('*').order('created_at', { ascending: false }),
      supabase.from('services').select('*').order('created_at', { ascending: false }),
      supabase.from('rentals').select('*, rental_items(*), rental_services(*)').order('created_at', { ascending: false }),
      supabase.from('clients').select('*').order('name', { ascending: true }),
      supabase.from('bundles').select('*').order('created_at', { ascending: false }),
      supabase.from('bundle_items').select('*'),
      supabase.from('locations').select('*').order('created_at', { ascending: false }),
      supabase.from('staff').select('*').order('created_at', { ascending: false }),
    ])
    if (pRes.data) {
      setProfile(pRes.data)
      setSettingsForm({ currency: (pRes.data.currency || 'BYN') as Currency, timezone: pRes.data.timezone || 'Europe/Minsk', full_name: pRes.data.full_name || '', phone: pRes.data.phone || '', company_name: pRes.data.company_name || '', unp: pRes.data.unp || '', legal_address: pRes.data.legal_address || '', bank_account: pRes.data.bank_account || '', bank_name: pRes.data.bank_name || '' })
    }
    if (tRes.data) setTariffs(tRes.data)
    if (tpRes.data) setTariffPackages(tpRes.data as TariffPackage[])
    if (prRes.data) setProducts(prRes.data)
    if (adjRes.data) setAdjustments(adjRes.data)
    if (srvRes.data) setServices(srvRes.data)
    if (rRes.data) setRentals(rRes.data as Rental[])
    if (cRes.data) setClients(cRes.data as Client[])
    if (bRes.data) setBundles(bRes.data as Bundle[])
    if (biRes.data) setBundleItems(biRes.data as BundleItem[])
    if (locRes.error) setLocationsAvailable(false)
    else if (locRes.data) { setLocationsAvailable(true); setLocations(locRes.data as Location[]) }
    if (stfRes.error) setStaffAvailable(false)
    else if (stfRes.data) { setStaffAvailable(true); setStaff(stfRes.data as Staff[]) }
    setLoading(false)
  }

  const currency: Currency = profile?.currency || 'BYN'
  const tz = profile?.timezone || 'Europe/Minsk'
  const fmtMoney = (n: number) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency }).format(n || 0)
  const fmtDateTime = (d: string) => new Date(d).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: tz })
  const fmtDateOnly = (d: string) => new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz })

  const isPro = profile?.plan === 'pro'
  const baseLimits = isPro ? PLAN_LIMITS.pro : PLAN_LIMITS.free
  const planLimits = {
    locations: profile?.custom_locations_limit || baseLimits.locations,
    staff: profile?.custom_staff_limit || baseLimits.staff,
    clients: profile?.custom_clients_limit || baseLimits.clients,
    products: profile?.custom_products_limit || baseLimits.products,
    name: baseLimits.name,
    price: baseLimits.price
  }

  // Вычисляем, сколько дней осталось до конца подписки
  const daysUntilExpiry = profile?.plan_expires_at 
    ? Math.ceil((new Date(profile.plan_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null
  const isExpiringSoon = isPro && daysUntilExpiry !== null && daysUntilExpiry <= 7 && daysUntilExpiry >= 0
  const isExpired = isPro && daysUntilExpiry !== null && daysUntilExpiry < 0

  const totalProductQty = products.reduce((s, p) => s + (p.total_quantity || 0), 0)
  const atProductLimit = !isPro && totalProductQty >= planLimits.products
  const atClientLimit = !isPro && clients.length >= planLimits.clients
  const discounts = adjustments.filter(a => a.kind === 'discount' && a.is_active)
  const markups = adjustments.filter(a => a.kind === 'markup' && a.is_active)

  const getOverdueDetails = (rental: Rental, currentTime: Date) => {
    if (rental.status !== 'active') return { minutes: 0, amount: 0 }
    const end = new Date(rental.end_time).getTime()
    const diffMinutes = Math.max(0, Math.floor((currentTime.getTime() - end) / 60000))
    if (diffMinutes <= 5) return { minutes: 0, amount: 0 }
    let maxPenalty = 0
    rental.rental_items?.forEach(item => {
      const product = products.find(p => p.id === item.product_id)
      let penalty = product?.tariff?.overdue_rate_per_minute || 0
      if (!penalty && product?.tariff) {
        const baseRate = rental.tariff_type === 'minute' ? product.tariff.price_per_minute : rental.tariff_type === 'hour' ? product.tariff.price_per_hour : product.tariff.price_per_day
        const divisor = rental.tariff_type === 'minute' ? 1 : rental.tariff_type === 'hour' ? 60 : 1440
        penalty = (baseRate || 0) / divisor
      }
      if (penalty > maxPenalty) maxPenalty = penalty
    })
    return { minutes: diffMinutes, amount: diffMinutes * maxPenalty }
  }

  const filteredRentals = rentals.filter(r => {
    if (statusFilter !== 'all') {
      if (statusFilter === 'active' && r.status !== 'active') return false
      if (statusFilter === 'completed' && r.status !== 'completed') return false
      if (statusFilter === 'booked' && r.status !== 'booked') return false
      if (statusFilter === 'overdue' && getOverdueDetails(r, now).minutes <= 0) return false
    }
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    const hasMatchingProduct = r.rental_items?.some(ri => {
      const p = products.find(prod => prod.id === ri.product_id)
      return p && p.name.toLowerCase().includes(q)
    })
    const hasMatchingService = r.rental_services?.some(rs => {
      const s = services.find(srv => srv.id === rs.service_id)
      return s && s.name.toLowerCase().includes(q)
    })
    const bundle = r.bundle_id ? bundles.find(b => b.id === r.bundle_id) : null
    const matchesBundle = bundle && bundle.name.toLowerCase().includes(q)
    return r.customer_name.toLowerCase().includes(q) || (r.customer_phone && r.customer_phone.toLowerCase().includes(q)) || hasMatchingProduct || hasMatchingService || matchesBundle || r.rental_number.toString().includes(q)
  })

  const totalRentals = filteredRentals.length
  const totalPages = Math.ceil(totalRentals / pageSize)
  const startIndex = (currentPage - 1) * pageSize
  const paginatedRentals = filteredRentals.slice(startIndex, startIndex + pageSize)
  
  const sortedRentals = [...paginatedRentals].sort((a, b) => {
    if (sortField === 'amount') {
      return sortDirection === 'asc' ? a.total_amount - b.total_amount : b.total_amount - a.total_amount
    }
    return sortDirection === 'asc' ? new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime() : new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  })

  const filteredProducts = products.filter(p => !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase())))
  const filteredClients = clients.filter(c => !searchQuery || c.name.toLowerCase().includes(searchQuery.toLowerCase()) || (c.phone && c.phone.toLowerCase().includes(searchQuery.toLowerCase())))
  const filteredBundles = bundles.filter(b => !searchQuery || b.name.toLowerCase().includes(searchQuery.toLowerCase()))
  const filteredServices = services.filter(s => !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()))

  const dailyRevenue = useMemo(() => {
    const map = new Map<string, { total: number, count: number }>()
    rentals.filter(r => r.status === 'completed').forEach(r => {
      const dateStr = r.payment_date || r.created_at || new Date().toISOString()
      const day = dateStr.split('T')[0]
      if (!map.has(day)) map.set(day, { total: 0, count: 0 })
      const entry = map.get(day)!
      entry.total += Number(r.total_amount)
      entry.count += 1
    })
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [rentals])

  const totalRevenue = useMemo(() => dailyRevenue.reduce((sum, [, data]) => sum + data.total, 0), [dailyRevenue])
  const avgRevenue = useMemo(() => dailyRevenue.length > 0 ? totalRevenue / dailyRevenue.length : 0, [totalRevenue, dailyRevenue])

  const activeRentals = rentals.filter(r => r.status === 'active' || r.status === 'booked')
  const overdueRentals = activeRentals.filter(r => getOverdueDetails(r, now).minutes > 0)

  const todayReturns = activeRentals.filter(r => {
    const end = new Date(r.end_time)
    const today = new Date()
    return end.toDateString() === today.toDateString() && r.status === 'active'
  })

  useEffect(() => {
    if (overdueRentals.length > 0 && !showOverdueAlert) {
      const timer = setTimeout(() => { setShowOverdueAlert(true) }, 2000)
      return () => clearTimeout(timer)
    }
  }, [overdueRentals, showOverdueAlert])
    const openNewProduct = () => { if (atProductLimit) return setIsProModalOpen(true); setEditingProduct(null); setProductForm({ status: 'available' }); setIsProductModalOpen(true) }
  const openEditProduct = (p: Product) => { setEditingProduct(p); setProductForm({ name: p.name, sku: p.sku, total_quantity: p.total_quantity, tariff_id: p.tariff_id, status: p.status || 'available' }); setIsProductModalOpen(true) }
  const openNewTariff = () => { setEditingTariff(null); setTariffForm({}); setIsTariffModalOpen(true) }
  const openEditTariff = (t: Tariff) => { setEditingTariff(t); setTariffForm({ name: t.name, price_per_minute: t.price_per_minute, price_per_hour: t.price_per_hour, price_per_day: t.price_per_day, overdue_rate_per_minute: t.overdue_rate_per_minute, min_duration: t.min_duration }); setIsTariffModalOpen(true) }
  const openNewAdjustment = () => { setEditingAdjustment(null); setAdjustmentForm({ name: '', kind: 'discount', type: 'percent', value: '' }); setIsAdjustmentModalOpen(true) }
  const openEditAdjustment = (a: Adjustment) => { setEditingAdjustment(a); setAdjustmentForm({ name: a.name, kind: a.kind, type: a.type, value: String(a.value) }); setIsAdjustmentModalOpen(true) }
  
  const openNewClient = () => { if (atClientLimit) return setIsProModalOpen(true); setEditingClient(null); setClientForm({ name: '', phone: '', telegram: '', notes: '' }); setIsClientModalOpen(true) }
  const openEditClient = (c: Client) => { setEditingClient(c); setClientForm({ name: c.name, phone: c.phone || '', telegram: c.telegram || '', notes: c.notes || '' }); setIsClientModalOpen(true) }

  const openNewBundle = () => { setEditingBundle(null); setBundleForm({ name: '', price: '', notes: '', items: [{ product_id: '', quantity: 1 }] }); setIsBundleModalOpen(true) }
  const openEditBundle = (b: Bundle) => {
    setEditingBundle(b)
    const items = bundleItems.filter(bi => bi.bundle_id === b.id).map(bi => ({ product_id: bi.product_id, quantity: bi.quantity }))
    setBundleForm({ name: b.name, price: String(b.price), notes: b.notes || '', items: items.length > 0 ? items : [{ product_id: '', quantity: 1 }] })
    setIsBundleModalOpen(true)
  }

  const openNewService = () => { setEditingService(null); setServiceForm({ name: '', price: '' }); setIsServiceModalOpen(true) }
  const openEditService = (s: Service) => { setEditingService(s); setServiceForm({ name: s.name, price: String(s.price) }); setIsServiceModalOpen(true) }
  
  const openNewRental = (presetClientId?: string) => {
    const nowIso = new Date().toISOString().slice(0, 16); const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 16)
    setEditingRental(null)
    const presetClient = presetClientId ? clients.find(c => c.id === presetClientId) : null
    setRentalForm({ 
      type: 'products', bundle_id: '', bundle_quantity: 1,
      client_id: presetClientId || '', customer_name: presetClient?.name || '', customer_phone: presetClient?.phone || '', 
      start_time: nowIso, end_time: tomorrow, tariff_type: 'hour', 
      items: [{ product_id: '', quantity: 1 }], appliedServices: [{ service_id: '', quantity: 1 }],
      discount_id: '', markup_id: '', deposit_note: '',
    })
    setManualTotal('')
    setIsRentalModalOpen(true)
  }
  
  const openEditRental = (r: Rental) => {
    setEditingRental(r)
    const isBundle = !!r.bundle_id
    const formItems = r.rental_items.map(ri => ({ product_id: ri.product_id, quantity: ri.quantity }))
    const formServices = (r.rental_services || []).map(rs => ({ service_id: rs.service_id, quantity: rs.quantity }))
    setRentalForm({
      type: isBundle ? 'bundle' : 'products', bundle_id: r.bundle_id || '', bundle_quantity: r.bundle_quantity || 1,
      client_id: r.client_id || '', customer_name: r.customer_name, customer_phone: r.customer_phone || '',
      start_time: new Date(r.start_time).toISOString().slice(0, 16), end_time: new Date(r.end_time).toISOString().slice(0, 16),
      tariff_type: r.tariff_type, items: formItems.length > 0 ? formItems : [{ product_id: '', quantity: 1 }],
      appliedServices: formServices.length > 0 ? formServices : [{ service_id: '', quantity: 1 }],
      discount_id: (r as any).discount_id || '', markup_id: (r as any).markup_id || '', deposit_note: r.deposit_note || '',
    })
    setManualTotal('')
    setIsRentalModalOpen(true)
  }

  const getProductDisplayStatus = (product: Product, currentTime: Date) => {
    if (product.status === 'broken') return { label: 'Сломан', bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', Icon: AlertOctagon }
    const nowMs = currentTime.getTime()
    const hasActiveNow = rentals.some(r => r.status === 'active' && r.rental_items?.some(i => i.product_id === product.id) && new Date(r.start_time).getTime() <= nowMs && new Date(r.end_time).getTime() >= nowMs)
    if (hasActiveNow) return { label: 'В аренде', bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200', Icon: Clock }
    const hasFutureBooking = rentals.some(r => r.status === 'booked' && r.rental_items?.some(i => i.product_id === product.id) && new Date(r.start_time).getTime() > nowMs)
    if (hasFutureBooking) return { label: 'Забронирован', bg: 'bg-violet-100', text: 'text-violet-700', border: 'border-violet-200', Icon: Ticket }
    return { label: 'Свободен', bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200', Icon: CheckCircle2 }
  }

  const checkAvailability = (productId: string, start: string, end: string, requestedQty: number, excludeRentalId: string | null = null) => {
    const product = products.find(p => p.id === productId)
    if (!product || product.status === 'broken') return false
    const overlappingRentals = rentals.filter(r => r.id !== excludeRentalId && ['booked', 'active'].includes(r.status) && r.rental_items?.some(item => item.product_id === productId) && new Date(r.start_time) < new Date(end) && new Date(r.end_time) > new Date(start))
    const busyQty = overlappingRentals.reduce((sum, r) => sum + (r.rental_items?.find(i => i.product_id === productId)?.quantity || 0), 0)
    return (product.total_quantity - busyQty) >= requestedQty
  }

  const calculateAdjustment = (adj: Adjustment | undefined, baseAmount: number) => {
    if (!adj) return 0
    if (adj.type === 'percent') return Math.round(baseAmount * (adj.value / 100) * 100) / 100
    return adj.kind === 'discount' ? Math.min(adj.value, baseAmount) : adj.value
  }

  const availableProductsForRental = products.filter(p => p.status !== 'broken')
  const brokenProductsCount = products.filter(p => p.status === 'broken').length

  const handleExportRentals = () => {
    const dataToExport = filteredRentals
      .filter(r => {
        if (exportStartDate && new Date(r.start_time) < new Date(exportStartDate)) return false
        if (exportEndDate && new Date(r.start_time) > new Date(exportEndDate)) return false
        return true
      })
      .map(r => ({
        number: r.rental_number, customer: r.customer_name, phone: r.customer_phone,
        status: r.status === 'completed' ? 'Завершен' : r.status === 'active' ? 'В работе' : r.status === 'booked' ? 'Бронь' : 'Просрочен',
        start: r.start_time, end: r.end_time, amount: r.total_amount, discount: r.discount_amount, markup: r.markup_amount, payment_date: r.payment_date
      }))
    const headers = [
      { key: 'number', label: 'Номер аренды' }, { key: 'customer', label: 'Клиент' }, { key: 'phone', label: 'Телефон' },
      { key: 'status', label: 'Статус' }, { key: 'start', label: 'Начало' }, { key: 'end', label: 'Окончание' },
      { key: 'amount', label: 'Итого (BYN)' }, { key: 'discount', label: 'Скидка' }, { key: 'markup', label: 'Наценка' }, { key: 'payment_date', label: 'Дата оплаты' },
    ]
    exportToCSV(dataToExport, 'Аренды', headers)
  }

  const handleExportClients = () => {
    const dataToExport = filteredClients.map(c => ({ name: c.name, phone: c.phone, telegram: c.telegram, notes: c.notes }))
    const headers = [{ key: 'name', label: 'Имя' }, { key: 'phone', label: 'Телефон' }, { key: 'telegram', label: 'Telegram' }, { key: 'notes', label: 'Заметки' }]
    exportToCSV(dataToExport, 'Клиенты', headers)
  }

  const handleExportProducts = () => {
    const dataToExport = filteredProducts.map(p => ({ name: p.name, sku: p.sku, qty: p.total_quantity, tariff: p.tariff?.name || '' }))
    const headers = [{ key: 'name', label: 'Название' }, { key: 'sku', label: 'Артикул / Серийный номер' }, { key: 'qty', label: 'Количество' }, { key: 'tariff', label: 'Тариф' }]
    exportToCSV(dataToExport, 'Позиции', headers)
  }

  const handleSaveService = async () => {
    if (!session?.user || !serviceForm.name.trim()) return alert('Введите название')
    const price = Number(serviceForm.price)
    if (!price || price < 0) return alert('Введите цену')
    const payload = { name: serviceForm.name.trim(), price, user_id: session.user.id }
    const { error } = editingService ? await supabase.from('services').update(payload).eq('id', editingService.id) : await supabase.from('services').insert(payload)
    if (error) alert('Ошибка: ' + error.message)
    else { setIsServiceModalOpen(false); setEditingService(null); setServiceForm({ name: '', price: '' }); loadData(session.user.id) }
  }
  const handleDeleteService = async (s: Service) => {
    if (!session?.user || !confirm(`Удалить услугу "${s.name}"?`)) return
    const { error } = await supabase.from('services').delete().eq('id', s.id)
    if (error) { alert('Ошибка: ' + error.message); return }
    loadData(session.user.id)
  }

  const handleSaveClient = async () => {
    if (!session?.user || !clientForm.name.trim()) return alert('Введите имя')
    const payload = { name: clientForm.name.trim(), phone: clientForm.phone.trim() || null, telegram: clientForm.telegram.trim() || null, notes: clientForm.notes.trim() || null, user_id: session.user.id }
    const { error } = editingClient ? await supabase.from('clients').update(payload).eq('id', editingClient.id) : await supabase.from('clients').insert(payload)
    if (error) alert('Ошибка: ' + error.message)
    else { setIsClientModalOpen(false); setEditingClient(null); setClientForm({ name: '', phone: '', telegram: '', notes: '' }); loadData(session.user.id) }
  }
  const handleDeleteClient = async (c: Client) => {
    const activeRentals = rentals.filter(r => r.client_id === c.id && ['active', 'booked'].includes(r.status))
    if (activeRentals.length > 0) {
      return alert(`Нельзя удалить клиента "${c.name}". У него ${activeRentals.length} активных аренд. Сначала завершите их.`)
    }
    const cnt = rentals.filter(r => r.client_id === c.id).length
    const msg = cnt > 0 ? `У клиента ${cnt} аренд. Они сохранятся, но потеряют связь. Удалить?` : `Удалить "${c.name}"?`
    if (!session?.user || !confirm(msg)) return
    await supabase.from('clients').delete().eq('id', c.id)
    loadData(session.user.id)
  }

  const handleSaveBundle = async () => {
    if (!session?.user || !bundleForm.name.trim()) return alert('Введите название комплекта')
    const validItems = bundleForm.items.filter(i => i.product_id)
    if (validItems.length === 0) return alert('Добавьте хотя бы одну позицию')
    const price = Number(bundleForm.price)
    if (!price || price < 0) return alert('Введите цену комплекта')

    try {
      let bundleId = editingBundle?.id
      if (editingBundle) {
        await supabase.from('bundles').update({ name: bundleForm.name.trim(), price, notes: bundleForm.notes.trim() || null }).eq('id', editingBundle.id)
        await supabase.from('bundle_items').delete().eq('bundle_id', editingBundle.id)
      } else {
        const { data, error } = await supabase.from('bundles').insert({ name: bundleForm.name.trim(), price, notes: bundleForm.notes.trim() || null, user_id: session.user.id }).select().single()
        if (error) throw error
        bundleId = data.id
      }
      if (bundleId) {
        await supabase.from('bundle_items').insert(validItems.map(i => ({ bundle_id: bundleId, product_id: i.product_id, quantity: i.quantity })))
      }
      setIsBundleModalOpen(false); setEditingBundle(null); setBundleForm({ name: '', price: '', notes: '', items: [{ product_id: '', quantity: 1 }] }); loadData(session.user.id)
    } catch (e: any) {
      alert('Ошибка: ' + e.message)
    }
  }
  const handleDeleteBundle = async (b: Bundle) => {
    const activeCnt = rentals.filter(r => r.bundle_id === b.id && ['active', 'booked'].includes(r.status)).length
    if (activeCnt > 0) return alert(`Нельзя удалить: ${activeCnt} активных аренд с этим комплектом.`)
    if (!confirm(`Удалить комплект "${b.name}"?`)) return
    await supabase.from('bundles').delete().eq('id', b.id)
    loadData(session.user.id)
  }

  const handleSaveTariff = async () => {
    if (!session?.user || !tariffForm.name) return alert('Введите название')
    const payload = { 
      name: tariffForm.name, 
      price_per_minute: tariffForm.price_per_minute || 0, 
      price_per_hour: tariffForm.price_per_hour || 0, 
      price_per_day: tariffForm.price_per_day || 0, 
      overdue_rate_per_minute: tariffForm.overdue_rate_per_minute || 0,
      min_duration: tariffForm.min_duration || 0,
      user_id: session.user.id 
    }
    const { error } = editingTariff ? await supabase.from('tariffs').update(payload).eq('id', editingTariff.id) : await supabase.from('tariffs').insert(payload)
    if (error) alert('Ошибка: ' + error.message)
    else { setIsTariffModalOpen(false); setEditingTariff(null); setTariffForm({}); loadData(session.user.id) }
  }

  const handleDeleteTariff = async (t: Tariff) => {
    if (!session?.user || products.some(p => p.tariff_id === t.id) || !confirm(`Удалить тариф "${t.name}"?`)) return
    await supabase.from('tariffs').delete().eq('id', t.id); loadData(session.user.id)
  }

  const handleSaveProduct = async () => {
    if (!session?.user || !productForm.name || !productForm.tariff_id) return alert('Заполните все поля')
    const payload = { name: productForm.name, sku: productForm.sku || '', total_quantity: Number(productForm.total_quantity) || 1, tariff_id: productForm.tariff_id, status: productForm.status || 'available', user_id: session.user.id }
    const { error } = editingProduct ? await supabase.from('products').update(payload).eq('id', editingProduct.id) : await supabase.from('products').insert(payload)
    if (error) alert('Ошибка: ' + error.message)
    else { setIsProductModalOpen(false); setEditingProduct(null); setProductForm({}); loadData(session.user.id) }
  }

  const handleDeleteProduct = async (p: Product) => {
    if (!session?.user) return
    if (rentals.some(r => ['active', 'booked'].includes(r.status) && r.rental_items?.some(i => i.product_id === p.id))) return alert('Нельзя удалить: в аренде/брони')
    if (bundleItems.some(bi => bi.product_id === p.id)) return alert('Нельзя удалить: позиция входит в комплект')
    if (!confirm(`Удалить "${p.name}"?`)) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) { alert('Ошибка: ' + error.message); return }
    loadData(session.user.id)
  }

  const handleSaveAdjustment = async () => {
    if (!session?.user || !adjustmentForm.name.trim()) return alert('Введите название')
    const value = Number(adjustmentForm.value)
    if (!value || value <= 0 || (adjustmentForm.type === 'percent' && value > 100)) return alert('Проверьте значение')
    const payload = { name: adjustmentForm.name.trim(), kind: adjustmentForm.kind, type: adjustmentForm.type, value, is_active: true, user_id: session.user.id }
    const { error } = editingAdjustment ? await supabase.from('discounts').update(payload).eq('id', editingAdjustment.id) : await supabase.from('discounts').insert(payload)
    if (error) alert('Ошибка: ' + error.message)
    else { setIsAdjustmentModalOpen(false); setEditingAdjustment(null); setAdjustmentForm({ name: '', kind: 'discount', type: 'percent', value: '' }); loadData(session.user.id) }
  }

  const handleDeleteAdjustment = async (a: Adjustment) => {
    if (!session?.user || !confirm(`Удалить "${a.name}"?`)) return
    await supabase.from('discounts').delete().eq('id', a.id); loadData(session.user.id)
  }
    const handleSaveRental = async () => {
    if (!session?.user || !rentalForm.start_time || !rentalForm.end_time) return alert('Укажите даты')
    const start = new Date(rentalForm.start_time).getTime()
    const end = new Date(rentalForm.end_time).getTime()
    if (end <= start) return alert('Дата окончания позже начала!')

    const diffMinutes = (end - start) / 60000
    let durationUnits = 0
    if (rentalForm.tariff_type === 'minute') durationUnits = Math.ceil(diffMinutes)
    else if (rentalForm.tariff_type === 'hour') durationUnits = Math.ceil(diffMinutes / 60)
    else durationUnits = Math.ceil(diffMinutes / 1440)
    
    let totalBaseAmount = 0
    let totalServicesAmount = 0
    let bundleIdForSave: string | null = null
    let bundleQtyForSave: number | null = null
    const itemsPayload: any[] = []
    const servicesPayload: any[] = []

    const validServices = rentalForm.appliedServices.filter(s => s.service_id)
    for (const s of validServices) {
      const service = services.find(srv => srv.id === s.service_id)
      if (!service) return alert('Услуга не найдена')
      totalServicesAmount += service.price * s.quantity
      servicesPayload.push({ service_id: service.id, quantity: s.quantity, price: service.price })
    }

    if (rentalForm.type === 'bundle') {
      if (!rentalForm.bundle_id) return alert('Выберите комплект')
      const bundle = bundles.find(b => b.id === rentalForm.bundle_id)
      if (!bundle) return alert('Комплект не найден')
      const items = bundleItems.filter(bi => bi.bundle_id === bundle.id)
      if (items.length === 0) return alert('В комплекте нет инвентаря')

      for (const bi of items) {
        const product = products.find(p => p.id === bi.product_id)
        if (!product) return alert('Ошибка: в комплекте есть удалённый инвентарь')
        if (product.status === 'broken') return alert(`Инвентарь "${product.name}" сломан`)
        const neededQty = bi.quantity * rentalForm.bundle_quantity
        if (!checkAvailability(bi.product_id, rentalForm.start_time, rentalForm.end_time, neededQty, editingRental?.id || null)) {
          return alert(`Инвентаря "${product.name}" не хватает (нужно ${neededQty} шт.)`)
        }
        itemsPayload.push({ product_id: bi.product_id, quantity: neededQty, applied_rate: 0, applied_overdue_rate_per_minute: product.tariff?.overdue_rate_per_minute || 0 })
      }
      totalBaseAmount = bundle.price * rentalForm.bundle_quantity
      bundleIdForSave = bundle.id
      bundleQtyForSave = rentalForm.bundle_quantity
    } else {
      const validItems = rentalForm.items.filter(i => i.product_id)
      if (validItems.length === 0) return alert('Добавьте хотя бы один инвентарь')

      for (const item of validItems) {
        const product = products.find(p => p.id === item.product_id)
        if (!product || !product.tariff) return alert('Ошибка: выберите тариф для всего инвентаря')
        if (product.status === 'broken') return alert(`Инвентарь "${product.name}" сломан!`)
        if (!checkAvailability(item.product_id, rentalForm.start_time, rentalForm.end_time, item.quantity, editingRental?.id || null)) {
          return alert(`Инвентаря "${product.name}" не хватает!`)
        }
        
        let itemBaseAmount = 0
        let itemDuration = durationUnits
        
        // Учитываем минимальное время по тарифу
        if (product.tariff && product.tariff.min_duration && itemDuration < product.tariff.min_duration) {
          itemDuration = product.tariff.min_duration
        }

        if (product.tariff_id) {
          const pkgs = tariffPackages.filter(p => p.tariff_id === product.tariff_id && p.type === rentalForm.tariff_type)
            .sort((a, b) => b.duration - a.duration)
            
          let remainingUnits = itemDuration
          
          for (const pkg of pkgs) {
            if (remainingUnits >= pkg.duration) {
              const count = Math.floor(remainingUnits / pkg.duration)
              itemBaseAmount += count * pkg.price
              remainingUnits -= count * pkg.duration
            }
          }
          
          if (remainingUnits > 0) {
            let baseRate = 0
            if (rentalForm.tariff_type === 'minute') baseRate = product.tariff.price_per_minute || 0
            else if (rentalForm.tariff_type === 'hour') baseRate = product.tariff.price_per_hour || 0
            else baseRate = product.tariff.price_per_day || 0
            itemBaseAmount += baseRate * remainingUnits
          }
        } else {
          let baseRate = 0
          if (rentalForm.tariff_type === 'minute') baseRate = product.tariff.price_per_minute || 0
          else if (rentalForm.tariff_type === 'hour') baseRate = product.tariff.price_per_hour || 0
          else baseRate = product.tariff.price_per_day || 0
          itemBaseAmount = baseRate * itemDuration
        }

        totalBaseAmount += itemBaseAmount * item.quantity
        itemsPayload.push({ product_id: item.product_id, quantity: item.quantity, applied_rate: itemBaseAmount, applied_overdue_rate_per_minute: product.tariff.overdue_rate_per_minute })
      }
    }

    let finalClientId = rentalForm.client_id || null
    let finalName = rentalForm.customer_name.trim()
    let finalPhone = rentalForm.customer_phone.trim()
    
    if (!finalName && !finalClientId) {
      finalName = 'Анонимный клиент'
    }

    if (finalClientId) {
      const c = clients.find(x => x.id === finalClientId)
      if (c) { finalName = c.name; finalPhone = c.phone || '' }
    } else if (finalName !== 'Анонимный клиент') {
      const existing = clients.find(c => c.name.trim().toLowerCase() === finalName.toLowerCase() && (c.phone || '') === finalPhone)
      if (existing) { finalClientId = existing.id }
      else {
        const { data: newClient, error: cErr } = await supabase.from('clients').insert({ name: finalName, phone: finalPhone || null, user_id: session.user.id }).select().single()
        if (cErr) return alert('Ошибка создания клиента: ' + cErr.message)
        finalClientId = newClient.id
      }
    }

    let discountAmount = 0
    let markupAmount = 0
    let selectedDiscount: any = null
    let selectedMarkup: any = null
    if (rentalForm.type === 'products') {
      selectedDiscount = rentalForm.discount_id ? discounts.find(d => d.id === rentalForm.discount_id) : undefined
      selectedMarkup = rentalForm.markup_id ? markups.find(m => m.id === rentalForm.markup_id) : undefined
      const baseForDiscount = totalBaseAmount + totalServicesAmount
      discountAmount = calculateAdjustment(selectedDiscount, baseForDiscount)
      markupAmount = calculateAdjustment(selectedMarkup, baseForDiscount)
    }
    
    const calculatedTotal = totalBaseAmount + totalServicesAmount - discountAmount + markupAmount + (editingRental?.overdue_amount || 0)
    const finalTotal = manualTotal.trim() !== '' ? Number(manualTotal) : calculatedTotal

    const payload = {
      client_id: finalClientId, customer_name: finalName, customer_phone: finalPhone,
      start_time: rentalForm.start_time, end_time: rentalForm.end_time, tariff_type: rentalForm.tariff_type, duration_units: durationUnits, 
      base_amount: totalBaseAmount, services_amount: totalServicesAmount,
      discount_id: selectedDiscount?.id || null, discount_amount: discountAmount, markup_id: selectedMarkup?.id || null, markup_amount: markupAmount, total_amount: finalTotal,
      bundle_id: bundleIdForSave, bundle_quantity: bundleQtyForSave,
      deposit_note: rentalForm.deposit_note || null,
    }
    
    let rentalId: string | null = null
    if (editingRental) {
      const { error } = await supabase.from('rentals').update(payload).eq('id', editingRental.id)
      if (error) return alert('Ошибка БД: ' + error.message)
      rentalId = editingRental.id
      await supabase.from('rental_items').delete().eq('rental_id', editingRental.id)
      await supabase.from('rental_services').delete().eq('rental_id', editingRental.id)
    } else {
      const { data, error } = await supabase.from('rentals').insert({ ...payload, user_id: session.user.id, status: 'active' }).select().single()
      if (error) return alert('ОШИБКА БД: ' + error.message)
      rentalId = data?.id || null
    }
    
    if (rentalId) {
      if (itemsPayload.length > 0) {
        const { error } = await supabase.from('rental_items').insert(itemsPayload.map(p => ({ ...p, rental_id: rentalId })))
        if (error) return alert('Ошибка позиций: ' + error.message)
      }
      if (servicesPayload.length > 0) {
        const { error } = await supabase.from('rental_services').insert(servicesPayload.map(s => ({ ...s, rental_id: rentalId })))
        if (error) return alert('Ошибка услуг: ' + error.message)
      }
      setIsRentalModalOpen(false); setEditingRental(null); loadData(session.user.id)
    }
  }

  const handleDeleteRental = async (r: Rental) => {
    if (r.status === 'completed') {
      return alert('Нельзя удалить завершенную аренду. Она влияет на выручку в аналитике.')
    }
    if (!session?.user || !confirm(`Удалить аренду #${r.rental_number}?`)) return
    await supabase.from('rentals').delete().eq('id', r.id); loadData(session.user.id)
  }

  const handleCompleteRental = async () => {
    if (!returnRental || !session?.user) return
    const od = getOverdueDetails(returnRental, now)
    const finalOD = manualOverdueAmount !== '' ? Number(manualOverdueAmount) : od.amount
    await supabase.from('rentals').update({ 
      status: 'completed', 
      actual_return_time: now.toISOString(), 
      payment_date: now.toISOString(),
      overdue_amount: finalOD, 
      total_amount: returnRental.base_amount + (returnRental.services_amount || 0) - (returnRental.discount_amount || 0) + (returnRental.markup_amount || 0) + finalOD 
    }).eq('id', returnRental.id)
    setReturnRental(null); setManualOverdueAmount(''); loadData(session.user.id)
  }

  const handleExtendRental = async () => {
    if (!extendRental || !session?.user || !newEndTime) return alert('Укажите новую дату')
    const newEnd = new Date(newEndTime).getTime()
    const start = new Date(extendRental.start_time).getTime()
    if (newEnd <= start) return alert('Дата окончания должна быть позже начала')

    const diffMinutes = (newEnd - start) / 60000
    let durationUnits = 0
    if (extendRental.tariff_type === 'minute') durationUnits = Math.ceil(diffMinutes)
    else if (extendRental.tariff_type === 'hour') durationUnits = Math.ceil(diffMinutes / 60)
    else durationUnits = Math.ceil(diffMinutes / 1440)

    let totalBaseAmount = 0
    for (const item of extendRental.rental_items) {
      const product = products.find(p => p.id === item.product_id)
      if (product && product.tariff) {
        let baseRate = 0
        if (extendRental.tariff_type === 'minute') baseRate = product.tariff.price_per_minute || 0
        else if (extendRental.tariff_type === 'hour') baseRate = product.tariff.price_per_hour || 0
        else baseRate = product.tariff.price_per_day || 0
        totalBaseAmount += baseRate * durationUnits * item.quantity
      }
    }

    const newTotal = totalBaseAmount + (extendRental.services_amount || 0) - (extendRental.discount_amount || 0) + (extendRental.markup_amount || 0) + (extendRental.overdue_amount || 0)

    const { error } = await supabase.from('rentals').update({
      end_time: newEndTime,
      duration_units: durationUnits,
      base_amount: totalBaseAmount,
      total_amount: newTotal
    }).eq('id', extendRental.id)

    if (error) return alert('Ошибка: ' + error.message)
    setIsExtendModalOpen(false)
    setExtendRental(null)
    loadData(session.user.id)
  }

  const handleMassDelete = async () => {
    if (selectedRentals.length === 0) return
    if (!confirm(`Удалить ${selectedRentals.length} аренд?`)) return
    const { error } = await supabase.from('rentals').delete().in('id', selectedRentals)
    if (error) alert('Ошибка: ' + error.message)
    else { setSelectedRentals([]); loadData(session.user.id) }
  }

  const handleSaveSettings = async () => {
    if (!session?.user) return
    setIsSavingSettings(true)
    const { data, error } = await supabase.from('profiles').update({ 
      currency: settingsForm.currency, 
      timezone: settingsForm.timezone, 
      full_name: settingsForm.full_name.trim(), 
      phone: settingsForm.phone.trim() || null,
      company_name: settingsForm.company_name.trim() || null,
      unp: settingsForm.unp.trim() || null,
      legal_address: settingsForm.legal_address.trim() || null,
      bank_account: settingsForm.bank_account.trim() || null,
      bank_name: settingsForm.bank_name.trim() || null,
    }).eq('id', session.user.id).select()
    if (error) alert('Ошибка: ' + error.message)
    else if (!data || data.length === 0) alert('Не удалось сохранить (RLS).')
    else { await loadData(session.user.id); alert('Настройки сохранены ✓') }
    setIsSavingSettings(false)
  }

  const handleDeleteAccount = async () => {
    if (!session?.user || !confirm('Это удалит ВСЁ навсегда. Продолжить?') || !confirm('Точно? Данные не восстановить.')) return
    try {
      const { error } = await supabase.rpc('delete_own_account'); if (error) throw error
      await supabase.auth.signOut(); router.push('/')
    } catch (err: any) { alert('Ошибка: ' + err.message) }
  }

  if (loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-blue-600"><Clock className="animate-spin" size={32} /></div>
  if (!session) return null
    return (
    <div className="min-h-screen bg-gray-50 flex font-sans text-gray-900">
      {isMobileMenuOpen && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setIsMobileMenuOpen(false)}></div>}

      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:static'} flex flex-col`}>
        <div className="h-16 flex items-center px-5 border-b border-gray-100">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3 shadow-sm shrink-0"><Box className="text-white" size={18} /></div>
          <span className="text-base font-bold text-gray-800 tracking-tight">ПрокатPRO</span>
          <button className="md:hidden ml-auto text-gray-400 p-1" onClick={() => setIsMobileMenuOpen(false)}><X size={20}/></button>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          <div className="pb-3 mb-2 border-b border-gray-100">
            <button onClick={() => { openNewRental(); setIsMobileMenuOpen(false); }} className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm text-sm font-medium transition">
              <Play size={16} /> Новая аренда
            </button>
          </div>
          <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1 px-3">Основное</div>
          <button onClick={() => { setActiveTab('analytics'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'analytics' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><BarChart3 size={18} className="shrink-0" /> Аналитика</button>
          <button onClick={() => { setActiveTab('orders'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'orders' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><FileText size={18} className="shrink-0" /> Аренды{overdueRentals.length > 0 && <span className="ml-auto bg-red-100 text-red-600 text-[10px] px-2 py-0.5 rounded-full font-bold">{overdueRentals.length}</span>}</button>
          <button onClick={() => { setIsCalendarOpen(true); setIsMobileMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-gray-600 hover:bg-gray-100"><CalendarIcon size={18} className="shrink-0" /> Календарь</button>
          <button onClick={() => { setActiveTab('clients'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'clients' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><Users size={18} className="shrink-0" /> Клиенты</button>
          <button onClick={() => { setActiveTab('locations'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'locations' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><MapPin size={18} className="shrink-0" /> Точки проката</button>
          <button onClick={() => { setActiveTab('staff'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'staff' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><Users size={18} className="shrink-0" /> Сотрудники</button>
          
          <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1 px-3 mt-5">База</div>
          <button onClick={() => { setActiveTab('inventory'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'inventory' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><Box size={18} className="shrink-0" /> Позиции</button>
          <button onClick={() => { setActiveTab('bundles'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'bundles' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><Package size={18} className="shrink-0" /> Комплекты</button>
          <button onClick={() => { setActiveTab('services'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'services' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><Briefcase size={18} className="shrink-0" /> Услуги</button>
          <button onClick={() => { setActiveTab('tariffs'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'tariffs' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><Tag size={18} className="shrink-0" /> Тарифы</button>
          <button onClick={() => { setActiveTab('adjustments'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'adjustments' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><Percent size={18} className="shrink-0" /> Скидки/наценки</button>

          <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1 px-3 mt-5">Аккаунт</div>
          <button onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === 'settings' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}><SettingsIcon size={18} className="shrink-0" /> Настройки</button>
          <button onClick={() => { setIsProModalOpen(true); setIsMobileMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-amber-600 hover:bg-amber-50"><Crown size={18} className="shrink-0" /> Мой тариф</button>
        </nav>
        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm border border-blue-200 shrink-0">{session?.user?.email?.[0].toUpperCase()}</div>
            <div className="overflow-hidden min-w-0"><div className="text-sm font-medium text-gray-800 truncate">{session?.user?.email}</div><div className="text-[11px] text-gray-500">{isPro ? 'Про' : 'Базовый'} · {currency}</div></div>
          </div>
          <button onClick={() => supabase.auth.signOut()} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-lg text-sm font-medium"><LogOut size={16} /> Выйти</button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 shrink-0">
          <div className="flex items-center md:hidden">
            <button onClick={() => setIsMobileMenuOpen(true)} className="text-gray-500 p-2 -ml-2"><Menu size={24} /></button>
            <span className="font-bold text-gray-800 ml-2 text-base">ПрокатPRO</span>
          </div>
          <div className="hidden md:flex items-center text-sm text-gray-500">
            <span className="font-medium text-gray-800 mr-2">Моя компания</span>
            <ChevronRight size={16} className="text-gray-400" />
            <span className="ml-2">{TAB_LABELS[activeTab]}</span>
          </div>
          <div className="flex items-center gap-3">
            {isExpiringSoon && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                <Clock size={14} /> Тариф истекает через {daysUntilExpiry} дн.
                <button onClick={() => setIsProModalOpen(true)} className="ml-1 underline hover:text-amber-900">Продлить</button>
              </div>
            )}
            {isExpired && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200 animate-pulse">
                <AlertTriangle size={14} /> Подписка истекла!
                <button onClick={() => setIsProModalOpen(true)} className="ml-1 underline hover:text-red-900">Продлить</button>
              </div>
            )}
            {todayReturns.length > 0 && (
              <div className="hidden sm:flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2 py-1 rounded-full border border-amber-200">
                <Clock size={12} /> Сегодня вернуть: {todayReturns.length}
              </div>
            )}
            {!isPro && <button onClick={() => setIsProModalOpen(true)} className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gradient-to-r from-amber-400 to-yellow-500 text-white shadow-sm"><Crown size={14} /> PRO</button>}
            <button 
              onClick={() => { setActiveTab('orders'); setStatusFilter('overdue'); }} 
              className="text-gray-400 hover:text-gray-600 relative p-1"
              title="Просроченные аренды"
            >
              <Bell size={20} />
              {overdueRentals.length > 0 && <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>}
            </button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0">{session?.user?.email?.[0].toUpperCase()}</div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-8 bg-gray-50/50">
          <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6">
            
            {activeTab !== 'settings' && (
              <div className="relative w-full sm:w-72 ml-auto mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input type="text" placeholder="Поиск..." value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1) }} className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm" />
              </div>
            )}

            {/* НАСТРОЙКИ */}
            {activeTab === 'settings' && (
              <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
                <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 md:p-8 shadow-sm">
                  <div className="flex items-center gap-3 mb-4 sm:mb-6"><div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-xl flex items-center justify-center shrink-0"><SettingsIcon className="text-blue-600" size={22} /></div><div><h2 className="text-lg sm:text-xl font-bold text-gray-900">Настройки аккаунта</h2><p className="text-xs sm:text-sm text-gray-500">Личные данные, валюта и часовой пояс</p></div></div>
                  <div className="space-y-4 sm:space-y-5">
                    <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label><input type="email" value={session?.user?.email || ''} disabled className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed" /><p className="text-xs text-gray-500 mt-1">Email изменить нельзя</p></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-1">ФИО</label><input type="text" value={settingsForm.full_name} onChange={e => setSettingsForm({ ...settingsForm, full_name: e.target.value })} placeholder="Иванов Иван Иванович" className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-1">Телефон</label><input type="tel" value={settingsForm.phone} onChange={e => setSettingsForm({ ...settingsForm, phone: e.target.value })} placeholder="+375 (29) 123-45-67" className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-1">Валюта</label><select value={settingsForm.currency} onChange={e => setSettingsForm({ ...settingsForm, currency: e.target.value as Currency })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900">{CURRENCIES.map(c => <option key={c.value} value={c.value}>{c.label} ({c.symbol})</option>)}</select></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-1">Часовой пояс</label><select value={settingsForm.timezone} onChange={e => setSettingsForm({ ...settingsForm, timezone: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900">{TIMEZONES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
                    
                    <div className="border-t border-gray-100 pt-4 mt-4">
                      <h3 className="text-sm font-bold text-gray-900 mb-3">Реквизиты компании (для договора)</h3>
                      <div className="space-y-3">
                        <div><label className="block text-sm font-medium text-gray-700 mb-1">Название компании</label><input type="text" value={settingsForm.company_name} onChange={e => setSettingsForm({ ...settingsForm, company_name: e.target.value })} placeholder="ООО ПрокатPRO" className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900" /></div>
                        <div><label className="block text-sm font-medium text-gray-700 mb-1">УНП / ИНН</label><input type="text" value={settingsForm.unp} onChange={e => setSettingsForm({ ...settingsForm, unp: e.target.value })} placeholder="123456789" className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900" /></div>
                        <div><label className="block text-sm font-medium text-gray-700 mb-1">Юридический адрес</label><input type="text" value={settingsForm.legal_address} onChange={e => setSettingsForm({ ...settingsForm, legal_address: e.target.value })} placeholder="г. Минск, ул. Ленина, д. 1" className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900" /></div>
                        <div><label className="block text-sm font-medium text-gray-700 mb-1">Расчетный счет</label><input type="text" value={settingsForm.bank_account} onChange={e => setSettingsForm({ ...settingsForm, bank_account: e.target.value })} placeholder="BY00 XXXX 0000 0000 0000 0000" className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900" /></div>
                        <div><label className="block text-sm font-medium text-gray-700 mb-1">Банк</label><input type="text" value={settingsForm.bank_name} onChange={e => setSettingsForm({ ...settingsForm, bank_name: e.target.value })} placeholder="ОАО Приорбанк" className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900" /></div>
                      </div>
                    </div>

                    <button onClick={handleSaveSettings} disabled={isSavingSettings} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-medium text-sm mt-4"><Save size={16} />{isSavingSettings ? 'Сохранение...' : 'Сохранить настройки'}</button>
                  </div>
                </div>
                <div className="bg-white border border-red-200 rounded-2xl p-4 sm:p-6 shadow-sm">
                  <h3 className="text-base font-bold text-red-600 mb-3">Опасная зона</h3>
                  <div className="space-y-3">
                    <button onClick={() => supabase.auth.signOut()} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl text-sm font-medium"><LogOut size={16} /> Выйти</button>
                    <button onClick={handleDeleteAccount} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 rounded-xl text-sm font-medium"><Trash2 size={16} /> Удалить аккаунт навсегда</button>
                  </div>
                </div>
              </div>
            )}

            {/* АНАЛИТИКА */}
            {activeTab === 'analytics' && (
              <div className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                  <div className="bg-white border border-gray-200 p-4 md:p-6 rounded-2xl shadow-sm">
                    <div className="text-gray-500 text-xs md:text-sm mb-2 flex items-center gap-2"><Wallet size={16}/> Общая выручка</div>
                    <div className="text-xl sm:text-2xl md:text-3xl font-bold text-emerald-600 break-words">{fmtMoney(totalRevenue)}</div>
                  </div>
                  <div className="bg-white border border-gray-200 p-4 md:p-6 rounded-2xl shadow-sm">
                    <div className="text-gray-500 text-xs md:text-sm mb-2 flex items-center gap-2"><BarChart3 size={16}/> Средний чек</div>
                    <div className="text-xl sm:text-2xl md:text-3xl font-bold text-blue-600 break-words">{fmtMoney(avgRevenue)}</div>
                  </div>
                  <div className="bg-white border border-gray-200 p-4 md:p-6 rounded-2xl shadow-sm">
                    <div className="text-gray-500 text-xs md:text-sm mb-2 flex items-center gap-2"><CalendarIcon size={16}/> Дней с выручкой</div>
                    <div className="text-xl sm:text-2xl md:text-3xl font-bold text-purple-600">{dailyRevenue.length}</div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-gray-200 bg-gray-50/50">
                    <h2 className="font-bold text-gray-800 flex items-center gap-2"><Coins size={18} className="text-emerald-600"/> Выручка по дням</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                        <tr><th className="px-4 py-3 font-medium">Дата оплаты</th><th className="px-4 py-3 font-medium">Кол-во аренд</th><th className="px-4 py-3 font-medium">Сумма</th></tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {dailyRevenue.map(([date, data]) => (
                          <tr key={date} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3 text-gray-900 font-medium">{fmtDateOnly(date + 'T00:00:00')}</td>
                            <td className="px-4 py-3 text-gray-600">{data.count}</td>
                            <td className="px-4 py-3 font-bold text-emerald-600">{fmtMoney(data.total)}</td>
                          </tr>
                        ))}
                        {dailyRevenue.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-500">Нет завершенных аренд</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* КЛИЕНТЫ */}
            {activeTab === 'clients' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Список клиентов</h2>
                  <button onClick={openNewClient} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition shadow-sm">
                    <Plus size={16} /> Добавить клиента
                  </button>
                </div>
                <div className="flex justify-end">
                  <button onClick={handleExportClients} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs sm:text-sm font-medium hover:bg-emerald-100 transition">
                    <Download size={16} /> Экспорт клиентов
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                  {filteredClients.map(c => {
                    const cRentals = rentals.filter(r => r.client_id === c.id)
                    const totalSpent = cRentals.reduce((s, r) => s + (r.status === 'completed' ? Number(r.total_amount) : 0), 0)
                    const tgLink = c.telegram ? `https://t.me/${c.telegram.replace(/^@+/, '')}` : null
                    return (
                      <div key={c.id} className="bg-white border border-gray-200 rounded-xl p-4 md:p-5 shadow-sm hover:shadow-md transition flex flex-col">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 text-white flex items-center justify-center font-bold text-base shrink-0">{c.name[0]?.toUpperCase()}</div>
                            <div className="min-w-0"><h3 className="font-bold text-gray-900 text-base md:text-lg truncate">{c.name}</h3>{c.phone && <p className="text-sm text-gray-500 truncate">{c.phone}</p>}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={() => openEditClient(c)} title="Редактировать" className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil size={14} /></button>
                            <button onClick={() => handleDeleteClient(c)} title="Удалить" className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 size={14} /></button>
                          </div>
                        </div>
                        {c.notes && <p className="text-xs text-gray-500 bg-gray-50 p-2 rounded-lg mb-3 line-clamp-2">{c.notes}</p>}
                        <div className="grid grid-cols-2 gap-2 mb-3 pt-2 border-t border-gray-100">
                          <div><div className="text-xs text-gray-500">Аренд</div><div className="font-bold text-gray-900">{cRentals.length}</div></div>
                          <div><div className="text-xs text-gray-500">Потратил</div><div className="font-bold text-emerald-600 break-words">{fmtMoney(totalSpent)}</div></div>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-auto">
                          {c.phone && <a href={`tel:${c.phone}`} className="flex-1 min-w-[calc(50%-4px)] flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-gray-700"><Phone size={13} /> Позвонить</a>}
                          {tgLink && <a href={tgLink} target="_blank" rel="noreferrer" className="flex-1 min-w-[calc(50%-4px)] flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-xs font-medium text-sky-700"><Send size={13} /> Telegram</a>}
                          <button onClick={() => openNewRental(c.id)} className="flex-1 min-w-[calc(50%-4px)] flex items-center justify-center gap-1.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-medium text-blue-700"><Play size={13} /> Аренда</button>
                        </div>
                      </div>
                    )
                  })}
                  {filteredClients.length === 0 && <div className="col-span-full text-center text-gray-500 py-12 bg-white border border-dashed border-gray-300 rounded-2xl text-sm">Клиентов пока нет.</div>}
                </div>
              </div>
            )}

            {/* УСЛУГИ */}
            {activeTab === 'services' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Услуги</h2>
                  <button onClick={openNewService} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition shadow-sm">
                    <Plus size={16} /> Добавить услугу
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                  {filteredServices.map(s => (
                    <div key={s.id} className="bg-white border border-gray-200 rounded-xl p-4 md:p-5 shadow-sm hover:shadow-md transition flex flex-col">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shrink-0"><Briefcase size={22} /></div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-gray-900 text-base md:text-lg truncate">{s.name}</h3>
                            <p className="text-sm text-emerald-600 font-bold break-words">{fmtMoney(s.price)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button onClick={() => openEditService(s)} title="Редактировать" className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil size={14} /></button>
                          <button onClick={() => handleDeleteService(s)} title="Удалить" className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredServices.length === 0 && <div className="col-span-full text-center text-gray-500 py-12 bg-white border border-dashed border-gray-300 rounded-2xl text-sm">Услуг пока нет.</div>}
                </div>
              </div>
            )}

            {/* КОМПЛЕКТЫ */}
            {activeTab === 'bundles' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Комплекты</h2>
                  <button onClick={openNewBundle} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition shadow-sm">
                    <Plus size={16} /> Добавить комплект
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                  {filteredBundles.map(b => {
                    const items = bundleItems.filter(bi => bi.bundle_id === b.id)
                    const activeCnt = rentals.filter(r => r.bundle_id === b.id && ['active', 'booked'].includes(r.status)).length
                    return (
                      <div key={b.id} className="bg-white border border-gray-200 rounded-xl p-4 md:p-5 shadow-sm hover:shadow-md transition flex flex-col">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-purple-500 to-pink-500 text-white flex items-center justify-center shrink-0"><Package size={22} /></div>
                            <div className="min-w-0">
                              <h3 className="font-bold text-gray-900 text-base md:text-lg truncate">{b.name}</h3>
                              <p className="text-sm text-emerald-600 font-bold break-words">{fmtMoney(b.price)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={() => openEditBundle(b)} title="Редактировать" className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil size={14} /></button>
                            <button onClick={() => handleDeleteBundle(b)} title="Удалить" className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 size={14} /></button>
                          </div>
                        </div>
                        <div className="bg-gray-50 p-2.5 rounded-lg mb-3">
                          <div className="text-xs font-semibold text-gray-700 mb-1">В составе ({items.length}):</div>
                          <ul className="text-xs text-gray-600 space-y-0.5">
                            {items.slice(0, 5).map(bi => {
                              const p = products.find(prod => prod.id === bi.product_id)
                              return <li key={bi.id}>• {p?.name || 'Удалён'} × {bi.quantity}</li>
                            })}
                            {items.length > 5 && <li className="text-gray-400">...и ещё {items.length - 5}</li>}
                          </ul>
                        </div>
                        {b.notes && <p className="text-xs text-gray-500 mb-2 line-clamp-2">{b.notes}</p>}
                        <div className="mt-auto pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                          <span className="text-xs text-gray-500 truncate">{activeCnt > 0 ? `В аренде: ${activeCnt}` : 'Не сдаётся сейчас'}</span>
                          <button onClick={() => openNewRental()} className="shrink-0 text-xs font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1"><Play size={12} /> Сдать</button>
                        </div>
                      </div>
                    )
                  })}
                  {filteredBundles.length === 0 && <div className="col-span-full text-center text-gray-500 py-12 bg-white border border-dashed border-gray-300 rounded-2xl text-sm">Комплектов пока нет. Создайте первый!</div>}
                </div>
              </div>
            )}

            {/* ТОЧКИ ПРОКАТА */}
            {activeTab === 'locations' && (
              <div className="space-y-4">
                {!locationsAvailable && <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center text-amber-800 text-sm">Раздел «Точки проката» временно недоступен. Обратитесь к администратору для активации.</div>}
                {locationsAvailable && (
                  <>
                    <div className="flex justify-end">
                      <button onClick={() => { if (!isPro && locations.length >= planLimits.locations) return setIsProModalOpen(true); const name = prompt('Название точки?'); if (!name || !session?.user) return; supabase.from('locations').insert({ name, user_id: session.user.id }).then(() => loadData(session.user.id)) }} className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium"><Plus size={16}/> Добавить точку</button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {locations.map(loc => (
                        <div key={loc.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                          <h3 className="font-bold text-gray-900 mb-1 flex items-center gap-2"><MapPin size={16} className="text-blue-600"/>{loc.name}</h3>
                          {loc.address && <p className="text-sm text-gray-500">{loc.address}</p>}
                          {loc.phone && <p className="text-sm text-gray-500">{loc.phone}</p>}
                        </div>
                      ))}
                      {locations.length === 0 && <div className="col-span-full text-center text-gray-500 py-12 bg-white border border-dashed border-gray-300 rounded-2xl text-sm">Точек пока нет.</div>}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* СОТРУДНИКИ */}
            {activeTab === 'staff' && (
              <div className="space-y-4">
                {!staffAvailable && <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center text-amber-800 text-sm">Раздел «Сотрудники» временно недоступен. Обратитесь к администратору для активации.</div>}
                {staffAvailable && (
                  <>
                    <div className="flex justify-end">
                      <button onClick={() => { if (!isPro && staff.length >= planLimits.staff) return setIsProModalOpen(true); const name = prompt('Имя сотрудника?'); if (!name || !session?.user) return; supabase.from('staff').insert({ name, user_id: session.user.id }).then(() => loadData(session.user.id)) }} className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium"><Plus size={16}/> Добавить сотрудника</button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {staff.map(s => (
                        <div key={s.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                          <h3 className="font-bold text-gray-900 mb-1 flex items-center gap-2"><Users size={16} className="text-blue-600"/>{s.name}</h3>
                          <p className="text-sm text-gray-500 capitalize">{s.role}</p>
                          {s.phone && <p className="text-sm text-gray-500">{s.phone}</p>}
                        </div>
                      ))}
                      {staff.length === 0 && <div className="col-span-full text-center text-gray-500 py-12 bg-white border border-dashed border-gray-300 rounded-2xl text-sm">Сотрудников пока нет.</div>}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* АРЕНДЫ */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2 overflow-x-auto pb-2 -mx-3 px-3 sm:mx-0 sm:px-0 md:flex-wrap md:overflow-visible">
                    {[
                      { id: 'all', label: 'Все' },
                      { id: 'active', label: 'В работе' },
                      { id: 'overdue', label: 'Просроченные' },
                      { id: 'booked', label: 'Брони' },
                      { id: 'completed', label: 'Завершенные' }
                    ].map(f => (
                      <button
                        key={f.id}
                        onClick={() => setStatusFilter(f.id as any)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                          statusFilter === f.id 
                            ? 'bg-blue-600 text-white shadow-sm' 
                            : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input type="date" value={exportStartDate} onChange={e => setExportStartDate(e.target.value)} className="bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    <span className="text-gray-400">—</span>
                    <input type="date" value={exportEndDate} onChange={e => setExportEndDate(e.target.value)} className="bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    <button onClick={handleExportRentals} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-sm font-medium hover:bg-emerald-100 transition shadow-sm">
                      <Download size={18} /> Экспорт аренд в Excel
                    </button>
                  </div>
                </div>

                {selectedRentals.length > 0 && (
                  <div className="flex items-center gap-2 bg-blue-50 p-2 rounded-lg border border-blue-200 mb-2">
                    <span className="text-sm text-blue-700 font-medium">Выбрано: {selectedRentals.length}</span>
                    <button onClick={handleMassDelete} className="text-red-600 hover:text-red-800 text-xs font-medium bg-white px-2 py-1 rounded border border-red-200">Удалить</button>
                    <button onClick={() => setSelectedRentals([])} className="text-gray-500 hover:text-gray-700 text-xs">Сбросить</button>
                  </div>
                )}
                
                <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                      <thead className="bg-gray-50 text-gray-500 border-b border-gray-200"><tr>
                        <th className="px-2 md:px-4 py-3 w-10">
                          <input 
                            type="checkbox" 
                            onChange={(e) => {
                              if (e.target.checked) setSelectedRentals(paginatedRentals.map(r => r.id))
                              else setSelectedRentals([])
                            }}
                            checked={selectedRentals.length > 0 && selectedRentals.length === paginatedRentals.length}
                            className="rounded border-gray-300 text-blue-600"
                          />
                        </th>
                        <th className="px-3 md:px-6 py-3 font-medium text-xs md:text-sm">#</th>
                        <th className="hidden md:table-cell px-6 py-3 font-medium text-xs md:text-sm">Даты</th>
                        <th className="px-2 md:px-6 py-3 font-medium text-xs md:text-sm">Статус</th>
                        <th className="px-2 md:px-6 py-3 font-medium text-xs md:text-sm">Клиент</th>
                        <th className="hidden lg:table-cell px-6 py-3 font-medium text-xs md:text-sm">Состав</th>
                        <th onClick={() => { setSortField('amount'); setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc') }} className="px-2 md:px-6 py-3 font-medium text-xs md:text-sm cursor-pointer hover:text-blue-600 transition">Итого {sortField === 'amount' && (sortDirection === 'asc' ? '↑' : '↓')}</th>
                        <th className="px-2 md:px-6 py-3 font-medium text-xs md:text-sm text-right">Действия</th>
                      </tr></thead>
                      <tbody className="divide-y divide-gray-100">
                        {sortedRentals.map(rental => {
                          const isOverdue = getOverdueDetails(rental, now).minutes > 0
                          const hasD = (rental.discount_amount || 0) > 0
                          const hasM = (rental.markup_amount || 0) > 0
                          const canEdit = true
                          const bundle = rental.bundle_id ? bundles.find(b => b.id === rental.bundle_id) : null
                          const productsList = rental.rental_items?.map(item => {
                            const p = products.find(prod => prod.id === item.product_id)
                            return p ? `${p.name} (${item.quantity})` : 'Удален'
                          }).join(', ')
                          const servicesList = rental.rental_services?.map(rs => {
                            const s = services.find(srv => srv.id === rs.service_id)
                            return s ? `${s.name} (${rs.quantity})` : 'Удалена'
                          }).join(', ')
                          
                          return (
                            <tr key={rental.id} className="hover:bg-gray-50 transition">
                              <td className="px-2 md:px-4 py-3 md:py-4">
                                <input 
                                  type="checkbox" 
                                  checked={selectedRentals.includes(rental.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) setSelectedRentals([...selectedRentals, rental.id])
                                    else setSelectedRentals(selectedRentals.filter(id => id !== rental.id))
                                  }}
                                  className="rounded border-gray-300 text-blue-600"
                                />
                              </td>
                              <td className="px-3 md:px-6 py-3 md:py-4 font-bold text-gray-900 text-xs sm:text-sm md:text-base">#{rental.rental_number}</td>
                              <td className="hidden md:table-cell px-6 py-4 text-gray-500"><div className="text-xs">{fmtDateTime(rental.start_time)}</div><div className="text-xs text-gray-400">до {fmtDateTime(rental.end_time)}</div></td>
                              <td className="px-2 md:px-6 py-3 md:py-4">
                                {rental.status === 'completed' && <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 md:px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-green-100 text-green-700"><CheckCircle2 size={11} /> <span className="hidden sm:inline">Завершён</span></span>}
                                {rental.status === 'booked' && <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 md:px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-violet-100 text-violet-700"><Ticket size={11} /> <span className="hidden sm:inline">Бронь</span></span>}
                                {rental.status === 'active' && isOverdue && <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 md:px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-red-100 text-red-700 animate-pulse"><AlertTriangle size={11} /> <span className="hidden sm:inline">Просрочен</span></span>}
                                {rental.status === 'active' && !isOverdue && <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 md:px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-blue-100 text-blue-700"><Clock size={11} /> <span className="hidden sm:inline">В работе</span></span>}
                              </td>
                              <td className="px-2 md:px-6 py-3 md:py-4"><div className="font-medium text-gray-900 text-xs sm:text-sm truncate max-w-[100px] md:max-w-none">{rental.customer_name}</div></td>
                              <td className="hidden lg:table-cell px-6 py-4 text-gray-600 text-sm truncate max-w-[200px]" title={bundle ? `Комплект: ${bundle.name}` : `${productsList}${servicesList ? ' + ' + servicesList : ''}`}>
                                {bundle ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700"><Package size={11} /> {bundle.name} × {rental.bundle_quantity}</span>
                                ) : (
                                  <div className="flex flex-col">
                                    <span className="truncate">{productsList}</span>
                                    {servicesList && <span className="text-[10px] text-emerald-600 truncate">+ {servicesList}</span>}
                                  </div>
                                )}
                              </td>
                              <td className="px-2 md:px-6 py-3 md:py-4"><div className="font-bold text-gray-900 text-xs sm:text-sm md:text-base">{fmtMoney(rental.total_amount)}</div>{hasD && <div className="text-[10px] sm:text-xs text-emerald-600 font-medium">−{fmtMoney(rental.discount_amount)}</div>}{hasM && <div className="text-[10px] sm:text-xs text-orange-600 font-medium">+{fmtMoney(rental.markup_amount)}</div>}</td>
                              <td className="px-2 md:px-6 py-3 md:py-4">
                                <div className="flex items-center justify-end gap-0.5 sm:gap-1 flex-wrap">
                                  {canEdit && <button onClick={() => openEditRental(rental)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Редактировать"><Pencil size={14} /></button>}
                                  {rental.status === 'booked' && <button onClick={() => { if(confirm(`Выдать аренду #${rental.rental_number}?`)) supabase.from('rentals').update({status:'active'}).eq('id',rental.id).then(()=>loadData(session.user.id)) }} className="text-violet-600 hover:text-violet-800 font-medium text-[10px] sm:text-xs bg-violet-50 px-1.5 sm:px-2 py-1.5 rounded-lg whitespace-nowrap">Выдать</button>}
                                  {rental.status === 'active' && (
                                    <button 
                                      onClick={() => { setExtendRental(rental); setNewEndTime(new Date(rental.end_time).toISOString().slice(0, 16)); setIsExtendModalOpen(true) }} 
                                      className="text-amber-600 hover:text-amber-800 font-medium text-[10px] sm:text-xs bg-amber-50 px-1.5 sm:px-2 py-1.5 rounded-lg whitespace-nowrap"
                                      title="Продлить аренду"
                                    >
                                      Продлить
                                    </button>
                                  )}
                                  {rental.status === 'active' && <button onClick={() => { setReturnRental(rental); setManualOverdueAmount('') }} className="text-blue-600 hover:text-blue-800 font-medium text-[10px] sm:text-xs bg-blue-50 px-1.5 sm:px-2 py-1.5 rounded-lg whitespace-nowrap">Принять</button>}
                                  
                                  <a 
                                    href={`/dashboard/print?id=${rental.id}`} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    title="Печать договора"
                                    className="p-1.5 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
                                    onClick={(e) => {
                                      if (!profile?.company_name || !profile?.unp) {
                                        e.preventDefault()
                                        alert('Пожалуйста, заполните реквизиты компании в настройках перед печатью.')
                                      }
                                    }}
                                  >
                                    <Printer size={14} />
                                  </a>
                                  
                                  <a 
                                    href={`/dashboard/print?id=${rental.id}&type=receipt`} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    title="Печать чека"
                                    className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                                  >
                                    <FileText size={14} />
                                  </a>

                                  <button onClick={() => handleDeleteRental(rental)} className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg" title="Удалить"><Trash2 size={14} /></button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                        {filteredRentals.length === 0 && <tr><td colSpan={8} className="px-6 py-12 text-center text-gray-500 text-sm">Аренд не найдено</td></tr>}
                      </tbody>
                    </table>
                  </div>
                  <Pagination 
                    currentPage={currentPage} 
                    totalPages={totalPages} 
                    pageSize={pageSize} 
                    onPageChange={setCurrentPage} 
                    onPageSizeChange={setPageSize}
                    totalItems={totalRentals}
                  />
                </div>
              </div>
            )}

            {/* ИНВЕНТАРЬ */}
            {activeTab === 'inventory' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Инвентарь</h2>
                  <button onClick={openNewProduct} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition shadow-sm">
                    <Plus size={16} /> Добавить позицию
                  </button>
                </div>
                <div className="flex justify-end">
                  <button onClick={handleExportProducts} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs sm:text-sm font-medium hover:bg-emerald-100 transition">
                    <Download size={16} /> Экспорт позиций
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                  {filteredProducts.map(p => {
                    const st = getProductDisplayStatus(p, now); const StIcon = st.Icon
                    const inBundles = bundleItems.filter(bi => bi.product_id === p.id).length
                    return (
                      <div key={p.id} className={`bg-white border rounded-xl p-4 md:p-5 shadow-sm flex flex-col ${p.status === 'broken' ? 'border-red-200' : 'border-gray-200'}`}>
                        <div className="flex justify-between items-start mb-3">
                          <div className="min-w-0 pr-2 flex-1"><h3 className="font-bold text-gray-900 text-base md:text-lg truncate">{p.name}</h3><p className="text-xs md:text-sm text-gray-500 truncate">SKU: {p.sku || '—'}</p></div>
                          <div className="flex items-center gap-1 shrink-0"><span className="bg-gray-100 text-xs px-2 py-1 rounded-md text-gray-600 font-medium whitespace-nowrap">{p.total_quantity} шт.</span><button onClick={() => openEditProduct(p)} className="p-1.5 text-gray-400 hover:text-blue-600"><Pencil size={14} /></button><button onClick={() => handleDeleteProduct(p)} className="p-1.5 text-gray-400 hover:text-rose-600"><Trash2 size={14} /></button></div>
                        </div>
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${st.bg} ${st.text} ${st.border}`}><StIcon size={12} /> {st.label}</span>
                          {inBundles > 0 && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-200"><Layers size={10} /> в {inBundles} компл.</span>}
                        </div>
                        <div className="bg-blue-50 p-2.5 rounded-lg border border-blue-100 mt-auto"><div className="text-xs text-blue-600 font-medium flex items-center gap-1.5 truncate"><Tag size={13} /> {p.tariff?.name || 'Тариф не выбран'}</div></div>
                      </div>
                    )
                  })}
                  {filteredProducts.length === 0 && <div className="col-span-full text-center text-gray-500 py-8 bg-white border border-dashed border-gray-300 rounded-2xl text-sm">Позиции не найдены</div>}
                </div>
              </div>
            )}

            {/* ТАРИФЫ */}
            {activeTab === 'tariffs' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Тарифы</h2>
                  <button onClick={openNewTariff} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition shadow-sm">
                    <Plus size={16} /> Добавить тариф
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                  {tariffs.map(t => {
                    const pkgs = tariffPackages.filter(p => p.tariff_id === t.id)
                    return (
                      <div key={t.id} className="bg-white border border-gray-200 rounded-xl p-4 md:p-5 shadow-sm">
                        <div className="flex justify-between items-start mb-3"><h3 className="font-bold text-gray-900 text-base md:text-lg truncate pr-2">{t.name}</h3><div className="flex gap-1 shrink-0"><button onClick={() => openEditTariff(t)} className="p-1.5 text-gray-400 hover:text-blue-600"><Pencil size={14} /></button><button onClick={() => handleDeleteTariff(t)} className="p-1.5 text-gray-400 hover:text-rose-600"><Trash2 size={14} /></button></div></div>
                        <div className="space-y-1.5 text-sm mb-3">
                          <div className="flex justify-between border-b border-gray-100 pb-1"><span className="text-gray-500">Мин:</span><span className="font-medium">{t.price_per_minute ? fmtMoney(t.price_per_minute) : '—'}</span></div>
                          <div className="flex justify-between border-b border-gray-100 pb-1"><span className="text-gray-500">Час:</span><span className="font-medium">{t.price_per_hour ? fmtMoney(t.price_per_hour) : '—'}</span></div>
                          <div className="flex justify-between border-b border-gray-100 pb-1"><span className="text-gray-500">Сутки:</span><span className="font-medium">{t.price_per_day ? fmtMoney(t.price_per_day) : '—'}</span></div>
                          <div className="flex justify-between pt-1"><span className="text-red-500">Штраф:</span><span className="font-medium text-red-500">{t.overdue_rate_per_minute ? fmtMoney(t.overdue_rate_per_minute) + '/мин' : '—'}</span></div>
                          {t.min_duration && <div className="flex justify-between pt-1 border-t border-gray-100"><span className="text-blue-500">Мин. время:</span><span className="font-medium text-blue-600">{t.min_duration} мин</span></div>}
                        </div>
                        {pkgs.length > 0 && (
                          <div className="bg-gray-50 rounded-lg p-2 text-xs">
                            <div className="font-semibold text-gray-700 mb-1">Пакеты:</div>
                            <ul className="space-y-0.5 text-gray-600">
                              {pkgs.map(p => (
                                <li key={p.id}>{p.duration} {p.type === 'hour' ? 'ч' : 'сут.'} — {fmtMoney(p.price)}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )
                  })}
                  {tariffs.length === 0 && <div className="col-span-full text-center text-gray-500 py-8 bg-white border border-dashed border-gray-300 rounded-2xl text-sm">Тарифов пока нет</div>}
                </div>
              </div>
            )}

            {/* СКИДКИ */}
            {activeTab === 'adjustments' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Скидки и наценки</h2>
                  <button onClick={openNewAdjustment} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition shadow-sm">
                    <Plus size={16} /> Добавить
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                  {adjustments.map(a => {
                    const isD = a.kind === 'discount'
                    return (
                      <div key={a.id} className="bg-white border border-gray-200 rounded-xl p-4 md:p-5 shadow-sm">
                        <div className="flex justify-between items-start mb-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isD ? (a.type === 'percent' ? 'bg-purple-100 text-purple-600' : 'bg-emerald-100 text-emerald-600') : 'bg-orange-100 text-orange-600'}`}>{isD ? (a.type === 'percent' ? <Percent size={20} /> : <Ticket size={20} />) : <TrendingUp size={20} />}</div>
                          <div className="flex gap-1"><button onClick={() => openEditAdjustment(a)} className="p-1.5 text-gray-400 hover:text-blue-600"><Pencil size={14} /></button><button onClick={() => handleDeleteAdjustment(a)} className="p-1.5 text-gray-400 hover:text-rose-600"><Trash2 size={14} /></button></div>
                        </div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider mb-1" style={{color: isD ? '#9333ea' : '#ea580c'}}>{isD ? 'Скидка' : 'Наценка'}</div>
                        <h3 className="font-bold text-gray-900 text-base md:text-lg mb-1 truncate">{a.name}</h3>
                        <div className={`text-xl md:text-2xl font-bold break-words ${isD ? 'text-emerald-600' : 'text-orange-600'}`}>{isD ? '−' : '+'}{a.type === 'percent' ? `${a.value}%` : fmtMoney(a.value)}</div>
                      </div>
                    )
                  })}
                  {adjustments.length === 0 && <div className="col-span-full text-center text-gray-500 py-8 bg-white border border-dashed border-gray-300 rounded-2xl text-sm">Скидок и наценок пока нет</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* МОДАЛКА УСЛУГИ */}
      {isServiceModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6"><h2 className="text-lg sm:text-xl font-bold text-gray-900">{editingService ? 'Редактировать услугу' : 'Новая услуга'}</h2><button onClick={() => setIsServiceModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div>
            <div className="space-y-3 sm:space-y-4">
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Название *</label><input placeholder="Например, Доставка" value={serviceForm.name} onChange={e => setServiceForm({ ...serviceForm, name: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Цена ({currency}) *</label><input type="number" min="0" step="0.01" placeholder="0.00" value={serviceForm.price} onChange={e => setServiceForm({ ...serviceForm, price: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
            </div>
            <div className="flex gap-3 mt-6 sm:mt-8"><button onClick={() => setIsServiceModalOpen(false)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button><button onClick={handleSaveService} className="flex-1 py-2.5 bg-blue-600 rounded-lg text-white font-medium text-sm">{editingService ? 'Сохранить' : 'Создать'}</button></div>
          </div>
        </div>
      )}

      {/* МОДАЛКА КОМПЛЕКТА */}
      {isBundleModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6"><h2 className="text-lg sm:text-xl font-bold text-gray-900">{editingBundle ? 'Редактировать комплект' : 'Новый комплект'}</h2><button onClick={() => setIsBundleModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div>
            <div className="space-y-3 sm:space-y-4">
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Название *</label><input placeholder="Например, Всё для похода" value={bundleForm.name} onChange={e => setBundleForm({ ...bundleForm, name: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Цена комплекта ({currency}) *</label><input type="number" min="0" step="0.01" placeholder="0.00" value={bundleForm.price} onChange={e => setBundleForm({ ...bundleForm, price: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              
              <div className="border-t border-gray-100 pt-3">
                <label className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-1.5"><ShoppingBag size={16} className="text-blue-600"/> Состав комплекта</label>
                <div className="space-y-2">
                  {bundleForm.items.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <div className="flex-1 min-w-0">
                        <select 
                          value={item.product_id} 
                          onChange={e => {
                            const newItems = [...bundleForm.items]
                            newItems[index].product_id = e.target.value
                            setBundleForm({ ...bundleForm, items: newItems })
                          }} 
                          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
                        >
                          <option value="">Выберите инвентарь</option>
                          {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </div>
                      <div className="w-16 sm:w-20 shrink-0">
                        <input 
                          type="number" min="1" value={item.quantity} 
                          onChange={e => {
                            const newItems = [...bundleForm.items]
                            newItems[index].quantity = Number(e.target.value)
                            setBundleForm({ ...bundleForm, items: newItems })
                          }} 
                          className="w-full bg-white border border-gray-300 rounded-lg px-2 py-2 text-sm text-center text-gray-900" 
                        />
                      </div>
                      <button 
                        onClick={() => {
                          const newItems = bundleForm.items.filter((_, i) => i !== index)
                          setBundleForm({ ...bundleForm, items: newItems.length > 0 ? newItems : [{ product_id: '', quantity: 1 }] })
                        }}
                        disabled={bundleForm.items.length === 1}
                        className="p-2 text-gray-400 hover:text-rose-600 disabled:opacity-30 transition shrink-0"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
                <button 
                  onClick={() => setBundleForm({ ...bundleForm, items: [...bundleForm.items, { product_id: '', quantity: 1 }] })}
                  className="mt-3 flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 transition"
                >
                  <Plus size={16} /> Добавить позицию
                </button>
              </div>

              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Заметки</label><textarea rows={2} placeholder="Описание..." value={bundleForm.notes} onChange={e => setBundleForm({ ...bundleForm, notes: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 resize-none" /></div>
            </div>
            <div className="flex gap-3 mt-6 sm:mt-8"><button onClick={() => setIsBundleModalOpen(false)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button><button onClick={handleSaveBundle} className="flex-1 py-2.5 bg-blue-600 rounded-lg text-white font-medium text-sm">{editingBundle ? 'Сохранить' : 'Создать'}</button></div>
          </div>
        </div>
      )}

      {/* МОДАЛКА КЛИЕНТА */}
      {isClientModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6"><h2 className="text-lg sm:text-xl font-bold text-gray-900">{editingClient ? 'Редактировать клиента' : 'Новый клиент'}</h2><button onClick={() => setIsClientModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div>
            <div className="space-y-3 sm:space-y-4">
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Имя *</label><input placeholder="Иванов Иван" value={clientForm.name} onChange={e => setClientForm({ ...clientForm, name: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="text-sm font-medium text-gray-700 mb-1 block">Телефон</label><input type="tel" placeholder="+375..." value={clientForm.phone} onChange={e => setClientForm({ ...clientForm, phone: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
                <div><label className="text-sm font-medium text-gray-700 mb-1 block">Telegram</label><input placeholder="@username" value={clientForm.telegram} onChange={e => setClientForm({ ...clientForm, telegram: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              </div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Заметки</label><textarea rows={3} placeholder="Дополнительная информация..." value={clientForm.notes} onChange={e => setClientForm({ ...clientForm, notes: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 resize-none" /></div>
            </div>
            <div className="flex gap-3 mt-6 sm:mt-8"><button onClick={() => setIsClientModalOpen(false)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button><button onClick={handleSaveClient} className="flex-1 py-2.5 bg-blue-600 rounded-lg text-white font-medium text-sm">{editingClient ? 'Сохранить' : 'Создать'}</button></div>
          </div>
        </div>
      )}

      {/* МОДАЛКА: ТАРИФ */}
      {isTariffModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6"><h2 className="text-lg sm:text-xl font-bold text-gray-900">{editingTariff ? 'Редактировать тариф' : 'Новый тариф'}</h2><button onClick={() => setIsTariffModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div>
            <div className="space-y-3">
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Название</label><input placeholder="Например, Выходной" value={tariffForm.name || ''} onChange={e => setTariffForm({ ...tariffForm, name: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Цена за минуту ({currency})</label><input type="number" step="0.01" value={tariffForm.price_per_minute ?? ''} onChange={e => setTariffForm({ ...tariffForm, price_per_minute: e.target.value ? Number(e.target.value) : undefined })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Цена за час ({currency})</label><input type="number" step="0.01" value={tariffForm.price_per_hour ?? ''} onChange={e => setTariffForm({ ...tariffForm, price_per_hour: e.target.value ? Number(e.target.value) : undefined })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Цена за сутки ({currency})</label><input type="number" step="0.01" value={tariffForm.price_per_day ?? ''} onChange={e => setTariffForm({ ...tariffForm, price_per_day: e.target.value ? Number(e.target.value) : undefined })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Мин. время (мин)</label><input type="number" step="1" value={tariffForm.min_duration ?? 0} onChange={e => setTariffForm({ ...tariffForm, min_duration: Number(e.target.value) })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div><label className="text-sm font-medium text-red-600 mb-1 block">Штраф за 1 мин. просрочки</label><input type="number" step="0.01" value={tariffForm.overdue_rate_per_minute ?? ''} onChange={e => setTariffForm({ ...tariffForm, overdue_rate_per_minute: e.target.value ? Number(e.target.value) : undefined })} className="w-full bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-sm text-red-900" /></div>
            </div>
            <div className="flex gap-3 mt-6 sm:mt-8"><button onClick={() => setIsTariffModalOpen(false)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button><button onClick={handleSaveTariff} className="flex-1 py-2.5 bg-blue-600 rounded-lg text-white font-medium text-sm">{editingTariff ? 'Сохранить' : 'Создать'}</button></div>
          </div>
        </div>
      )}

      {/* МОДАЛКА: ИНВЕНТАРЬ */}
      {isProductModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6"><h2 className="text-lg sm:text-xl font-bold text-gray-900">{editingProduct ? 'Редактировать позицию' : 'Новая позиция'}</h2><button onClick={() => setIsProductModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div>
            <div className="space-y-3 sm:space-y-4">
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Название</label><input placeholder="Например, Велосипед" value={productForm.name || ''} onChange={e => setProductForm({ ...productForm, name: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="text-sm font-medium text-gray-700 mb-1 block">Артикул / серийный номер</label><input placeholder="SKU-001 или SN:ABC123" value={productForm.sku || ''} onChange={e => setProductForm({ ...productForm, sku: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
                <div><label className="text-sm font-medium text-gray-700 mb-1 block">Кол-во</label><input type="number" value={productForm.total_quantity || 1} onChange={e => setProductForm({ ...productForm, total_quantity: Number(e.target.value) })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              </div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Тариф</label><select value={productForm.tariff_id || ''} onChange={e => setProductForm({ ...productForm, tariff_id: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"><option value="">Выберите тариф</option>{tariffs.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
              <div className="border-t border-gray-100 pt-3"><label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" checked={productForm.status === 'broken'} onChange={e => setProductForm({ ...productForm, status: e.target.checked ? 'broken' : 'available' })} className="w-5 h-5 rounded border-gray-300 text-red-600 focus:ring-red-500 shrink-0" /><div><div className="text-sm font-medium text-gray-900 flex items-center gap-1.5"><AlertOctagon size={14} className="text-red-500"/> Сломан / не сдаётся</div><div className="text-xs text-gray-500">Такая позиция не появится при создании аренды</div></div></label></div>
            </div>
            <div className="flex gap-3 mt-6 sm:mt-8"><button onClick={() => setIsProductModalOpen(false)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button><button onClick={handleSaveProduct} className="flex-1 py-2.5 bg-blue-600 rounded-lg text-white font-medium text-sm">{editingProduct ? 'Сохранить' : 'Создать'}</button></div>
          </div>
        </div>
      )}

      {/* МОДАЛКА: СКИДКА/НАЦЕНКА */}
      {isAdjustmentModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6"><h2 className="text-lg sm:text-xl font-bold text-gray-900">{editingAdjustment ? 'Редактировать' : (adjustmentForm.kind === 'discount' ? 'Новая скидка' : 'Новая наценка')}</h2><button onClick={() => setIsAdjustmentModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div>
            <div className="space-y-3 sm:space-y-4">
              <div><label className="text-sm font-medium text-gray-700 mb-2 block">Тип</label><div className="flex bg-gray-100 rounded-lg p-1 border border-gray-200"><button onClick={() => setAdjustmentForm({ ...adjustmentForm, kind: 'discount' })} className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-md transition ${adjustmentForm.kind === 'discount' ? 'bg-white shadow-sm text-emerald-600' : 'text-gray-500'}`}><Ticket size={14} /> Скидка</button><button onClick={() => setAdjustmentForm({ ...adjustmentForm, kind: 'markup' })} className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-md transition ${adjustmentForm.kind === 'markup' ? 'bg-white shadow-sm text-orange-600' : 'text-gray-500'}`}><TrendingUp size={14} /> Наценка</button></div></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Название</label><input placeholder={adjustmentForm.kind === 'discount' ? 'Постоянный клиент' : 'Срочность'} value={adjustmentForm.name} onChange={e => setAdjustmentForm({ ...adjustmentForm, name: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              <div><label className="text-sm font-medium text-gray-700 mb-2 block">Формат</label><div className="flex bg-gray-100 rounded-lg p-1 border border-gray-200"><button onClick={() => setAdjustmentForm({ ...adjustmentForm, type: 'percent' })} className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-md transition ${adjustmentForm.type === 'percent' ? 'bg-white shadow-sm text-purple-600' : 'text-gray-500'}`}><Percent size={14} /> Процент</button><button onClick={() => setAdjustmentForm({ ...adjustmentForm, type: 'fixed' })} className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-md transition ${adjustmentForm.type === 'fixed' ? 'bg-white shadow-sm text-emerald-600' : 'text-gray-500'}`}><Tag size={14} /> Фикс ({currency})</button></div></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">{adjustmentForm.type === 'percent' ? 'Процент (%)' : `Сумма (${currency})`}</label><input type="number" step="0.01" min="0" max={adjustmentForm.type === 'percent' ? 100 : undefined} placeholder={adjustmentForm.type === 'percent' ? '10' : '20.00'} value={adjustmentForm.value} onChange={e => setAdjustmentForm({ ...adjustmentForm, value: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
            </div>
            <div className="flex gap-3 mt-6 sm:mt-8"><button onClick={() => setIsAdjustmentModalOpen(false)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button><button onClick={handleSaveAdjustment} className="flex-1 py-2.5 bg-blue-600 rounded-lg text-white font-medium text-sm">{editingAdjustment ? 'Сохранить' : 'Создать'}</button></div>
          </div>
        </div>
      )}

      {/* МОДАЛКА: АРЕНДА */}
      {isRentalModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6"><h2 className="text-lg sm:text-xl font-bold text-gray-900">{editingRental ? `Редактировать аренду #${editingRental.rental_number}` : 'Оформить аренду'}</h2><button onClick={() => setIsRentalModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div>
            <div className="space-y-3 sm:space-y-4">
              
              {/* КЛИЕНТ */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Клиент (необязательно)</label>
                <select value={rentalForm.client_id} onChange={e => {
                  const cid = e.target.value
                  const c = clients.find(x => x.id === cid)
                  setRentalForm({ ...rentalForm, client_id: cid, customer_name: c?.name || '', customer_phone: c?.phone || '' })
                }} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 mb-2">
                  <option value="">-- Новый клиент / Ввести вручную --</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name} ({c.phone || 'без телефона'})</option>)}
                </select>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input placeholder="Имя клиента" value={rentalForm.customer_name} onChange={e => setRentalForm({ ...rentalForm, customer_name: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" />
                  <input placeholder="Телефон" value={rentalForm.customer_phone} onChange={e => setRentalForm({ ...rentalForm, customer_phone: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" />
                </div>
              </div>

              {/* ДАТЫ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="text-sm font-medium text-gray-700 mb-1 block">Начало</label><input type="datetime-local" value={rentalForm.start_time} onChange={e => setRentalForm({ ...rentalForm, start_time: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
                <div><label className="text-sm font-medium text-gray-700 mb-1 block">Окончание</label><input type="datetime-local" value={rentalForm.end_time} onChange={e => setRentalForm({ ...rentalForm, end_time: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" /></div>
              </div>

              {/* ВЫБОР: ИНВЕНТАРЬ / КОМПЛЕКТ */}
              <div className="border-t border-gray-100 pt-3">
                <label className="text-sm font-medium text-gray-700 mb-2 block">Что сдаём?</label>
                <div className="flex bg-gray-100 rounded-lg p-1 border border-gray-200 mb-3">
                  <button onClick={() => setRentalForm({ ...rentalForm, type: 'products' })} className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-md transition ${rentalForm.type === 'products' ? 'bg-white shadow-sm text-blue-700' : 'text-gray-500'}`}><ShoppingBag size={14} /> Позиции</button>
                  <button onClick={() => setRentalForm({ ...rentalForm, type: 'bundle' })} className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium rounded-md transition ${rentalForm.type === 'bundle' ? 'bg-white shadow-sm text-purple-700' : 'text-gray-500'}`} disabled={bundles.length === 0}><Package size={14} /> Комплект</button>
                </div>

                {rentalForm.type === 'products' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3">
                      <div><label className="text-sm font-medium text-gray-700 mb-1 block">Считать по</label><select value={rentalForm.tariff_type} onChange={e => setRentalForm({ ...rentalForm, tariff_type: e.target.value as TariffType })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"><option value="minute">Минутам</option><option value="hour">Часам</option><option value="day">Суткам</option></select></div>
                    </div>
                    <div className="flex justify-between items-center mb-2 gap-2">
                      <label className="text-sm font-medium text-gray-900 flex items-center gap-1.5"><ShoppingBag size={16} className="text-blue-600"/> Позиции</label>
                      {brokenProductsCount > 0 && <span className="text-xs text-gray-500">(сломанный скрыт)</span>}
                    </div>
                    <div className="space-y-2">
                      {rentalForm.items.map((item, index) => (
                        <div key={index} className="flex gap-2 items-center">
                          <div className="flex-1 min-w-0">
                            <select 
                              value={item.product_id} 
                              onChange={e => {
                                const newItems = [...rentalForm.items]
                                newItems[index].product_id = e.target.value
                                setRentalForm({ ...rentalForm, items: newItems })
                              }} 
                              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
                            >
                              <option value="">Выберите позицию</option>
                              {availableProductsForRental.map(p => <option key={p.id} value={p.id}>{p.name} ({p.tariff?.name || 'Без тарифа'})</option>)}
                            </select>
                          </div>
                          <div className="w-16 sm:w-20 shrink-0">
                            <input 
                              type="number" min="1" value={item.quantity} 
                              onChange={e => {
                                const newItems = [...rentalForm.items]
                                newItems[index].quantity = Number(e.target.value)
                                setRentalForm({ ...rentalForm, items: newItems })
                              }} 
                              className="w-full bg-white border border-gray-300 rounded-lg px-2 py-2 text-sm text-center text-gray-900" 
                            />
                          </div>
                          <button 
                            onClick={() => {
                              const newItems = rentalForm.items.filter((_, i) => i !== index)
                              setRentalForm({ ...rentalForm, items: newItems.length > 0 ? newItems : [{ product_id: '', quantity: 1 }] })
                            }}
                            disabled={rentalForm.items.length === 1}
                            className="p-2 text-gray-400 hover:text-rose-600 disabled:opacity-30 transition shrink-0"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button 
                      onClick={() => setRentalForm({ ...rentalForm, items: [...rentalForm.items, { product_id: '', quantity: 1 }] })}
                      className="mt-3 flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 transition"
                    >
                      <Plus size={16} /> Добавить ещё позицию
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-4">
                      <div><label className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1.5"><Ticket size={14} className="text-emerald-500" /> Скидка</label><select value={rentalForm.discount_id} onChange={e => setRentalForm({ ...rentalForm, discount_id: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"><option value="">Без скидки</option>{discounts.map(d => <option key={d.id} value={d.id}>{d.name} — {d.type === 'percent' ? `${d.value}%` : fmtMoney(d.value)}</option>)}</select></div>
                      <div><label className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1.5"><TrendingUp size={14} className="text-orange-500" /> Наценка</label><select value={rentalForm.markup_id} onChange={e => setRentalForm({ ...rentalForm, markup_id: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"><option value="">Без наценки</option>{markups.map(m => <option key={m.id} value={m.id}>{m.name} — {m.type === 'percent' ? `${m.value}%` : fmtMoney(m.value)}</option>)}</select></div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-1 block">Комплект</label>
                      <select value={rentalForm.bundle_id} onChange={e => setRentalForm({ ...rentalForm, bundle_id: e.target.value })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900">
                        <option value="">Выберите комплект</option>
                        {bundles.map(b => <option key={b.id} value={b.id}>{b.name} — {fmtMoney(b.price)}</option>)}
                      </select>
                    </div>
                    {rentalForm.bundle_id && (() => {
                      const b = bundles.find(x => x.id === rentalForm.bundle_id)
                      const items = bundleItems.filter(bi => bi.bundle_id === rentalForm.bundle_id)
                      return b ? (
                        <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg">
                          <div className="text-xs font-semibold text-purple-900 mb-2">Состав комплекта "{b.name}":</div>
                          <ul className="text-xs text-purple-800 space-y-0.5">
                            {items.map(bi => {
                              const p = products.find(prod => prod.id === bi.product_id)
                              return <li key={bi.id}>• {p?.name || '?'} × {bi.quantity * rentalForm.bundle_quantity}</li>
                            })}
                          </ul>
                          <div className="text-xs font-bold text-purple-900 mt-2 pt-2 border-t border-purple-200">
                            Стоимость: {fmtMoney(b.price * rentalForm.bundle_quantity)}
                          </div>
                        </div>
                      ) : null
                    })()}
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-1 block">Сколько комплектов?</label>
                      <input type="number" min="1" value={rentalForm.bundle_quantity} onChange={e => setRentalForm({ ...rentalForm, bundle_quantity: Number(e.target.value) || 1 })} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" />
                    </div>
                  </div>
                )}
              </div>

              {/* ЗАЛОГ (справочно) */}
              <div className="border-t border-gray-100 pt-3">
                <label className="text-sm font-medium text-gray-900 mb-1 flex items-center gap-1.5">
                  <Wallet size={16} className="text-amber-600" /> Залог (справочно)
                </label>
                <input
                  type="text"
                  placeholder="Например, 100 BYN или паспорт"
                  value={rentalForm.deposit_note}
                  onChange={e => setRentalForm({ ...rentalForm, deposit_note: e.target.value })}
                  className="w-full bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-sm text-gray-900"
                />
                <p className="text-xs text-gray-500 mt-1">Сохраняется в БД. Видно в договоре и при возврате.</p>
              </div>

              {/* РУЧНОЙ ВВОД СУММЫ */}
              <div className="border-t border-gray-100 pt-3">
                <label className="flex items-center gap-3 cursor-pointer mb-2">
                  <input 
                    type="checkbox" 
                    checked={manualTotal !== ''} 
                    onChange={e => setManualTotal(e.target.checked ? '0' : '')} 
                    className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 shrink-0" 
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-900">Указать сумму вручную</div>
                    <div className="text-xs text-gray-500">Игнорировать тарифы и ввести итоговую стоимость</div>
                  </div>
                </label>
                {manualTotal !== '' && (
                  <div className="mt-2 pl-8">
                    <label className="text-xs font-medium text-gray-500 mb-1 block">Итоговая сумма ({currency})</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      value={manualTotal} 
                      onChange={e => setManualTotal(e.target.value)} 
                      className="w-full bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-lg font-bold text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20" 
                      placeholder="0.00"
                    />
                  </div>
                )}
              </div>

              {/* ДОП. УСЛУГИ */}
              <div className="border-t border-gray-100 pt-3">
                <label className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-1.5"><Briefcase size={16} className="text-emerald-600"/> Доп. услуги</label>
                <div className="space-y-2">
                  {rentalForm.appliedServices.map((s, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <div className="flex-1 min-w-0">
                        <select 
                          value={s.service_id} 
                          onChange={e => {
                            const newItems = [...rentalForm.appliedServices]
                            newItems[index].service_id = e.target.value
                            setRentalForm({ ...rentalForm, appliedServices: newItems })
                          }} 
                          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
                        >
                          <option value="">Выберите услугу</option>
                          {services.map(srv => <option key={srv.id} value={srv.id}>{srv.name} — {fmtMoney(srv.price)}</option>)}
                        </select>
                      </div>
                      <div className="w-16 sm:w-20 shrink-0">
                        <input 
                          type="number" min="1" value={s.quantity} 
                          onChange={e => {
                            const newItems = [...rentalForm.appliedServices]
                            newItems[index].quantity = Number(e.target.value)
                            setRentalForm({ ...rentalForm, appliedServices: newItems })
                          }} 
                          className="w-full bg-white border border-gray-300 rounded-lg px-2 py-2 text-sm text-center text-gray-900" 
                        />
                      </div>
                      <button 
                        onClick={() => {
                          const newItems = rentalForm.appliedServices.filter((_, i) => i !== index)
                          setRentalForm({ ...rentalForm, appliedServices: newItems.length > 0 ? newItems : [{ service_id: '', quantity: 1 }] })
                        }}
                        disabled={rentalForm.appliedServices.length === 1}
                        className="p-2 text-gray-400 hover:text-rose-600 disabled:opacity-30 transition shrink-0"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
                <button 
                  onClick={() => setRentalForm({ ...rentalForm, appliedServices: [...rentalForm.appliedServices, { service_id: '', quantity: 1 }] })}
                  className="mt-3 flex items-center gap-1.5 text-sm font-medium text-emerald-600 hover:text-emerald-700 transition"
                >
                  <Plus size={16} /> Добавить услугу
                </button>
              </div>

            </div>
            <div className="flex gap-3 mt-6 sm:mt-8"><button onClick={() => setIsRentalModalOpen(false)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button><button onClick={handleSaveRental} className="flex-1 py-2.5 bg-blue-600 rounded-lg text-white font-medium text-sm">{editingRental ? 'Сохранить' : 'Оформить'}</button></div>
          </div>
        </div>
      )}

      {/* МОДАЛКА: ВОЗВРАТ */}
      {returnRental && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6"><h2 className="text-lg sm:text-xl font-bold text-gray-900">Принять возврат</h2><button onClick={() => { setReturnRental(null); setManualOverdueAmount('') }} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div>
            <div className="bg-gray-50 p-3 sm:p-4 rounded-xl border border-gray-200 mb-4 space-y-1.5 text-sm">
              <div className="text-gray-600">Клиент: <span className="text-gray-900 font-medium">{returnRental.customer_name}</span></div>
              <div className="text-gray-600">План: <span className="text-gray-900">{fmtDateTime(returnRental.end_time)}</span></div>
              <div className="pt-2 mt-2 border-t border-gray-200 space-y-1">
                <div className="flex justify-between text-gray-600"><span>Базовая:</span><span className="text-gray-900">{fmtMoney(returnRental.base_amount || 0)}</span></div>
                {(returnRental.services_amount || 0) > 0 && <div className="flex justify-between text-gray-600"><span>Услуги:</span><span className="text-gray-900">+{fmtMoney(returnRental.services_amount || 0)}</span></div>}
                {(returnRental.discount_amount || 0) > 0 && <div className="flex justify-between text-emerald-600 font-medium"><span className="flex items-center gap-1"><Ticket size={12}/> Скидка:</span><span>−{fmtMoney(returnRental.discount_amount)}</span></div>}
                {(returnRental.markup_amount || 0) > 0 && <div className="flex justify-between text-orange-600 font-medium"><span className="flex items-center gap-1"><TrendingUp size={12}/> Наценка:</span><span>+{fmtMoney(returnRental.markup_amount)}</span></div>}
                {getOverdueDetails(returnRental, now).minutes > 0 && <div className="flex justify-between text-red-600 font-medium"><span>Просрочка:</span><span>+{fmtMoney(getOverdueDetails(returnRental, now).amount)}</span></div>}
              </div>
              {getOverdueDetails(returnRental, now).minutes === 0 && <div className="text-green-600 text-sm font-medium flex items-center gap-1 pt-1"><CheckCircle2 size={14}/> Вовремя</div>}
            </div>
            <div className="mb-4"><label className="text-sm font-medium text-gray-700 mb-1 block">Сумма штрафа ({currency})</label><input type="number" step="0.01" value={manualOverdueAmount !== '' ? manualOverdueAmount : getOverdueDetails(returnRental, now).amount.toFixed(2)} onChange={e => setManualOverdueAmount(e.target.value)} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 font-bold" /></div>
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 mb-4 flex justify-between items-center gap-2"><span className="text-sm font-medium text-blue-700">Итого:</span><span className="text-base sm:text-lg font-bold text-blue-700 break-words text-right">{fmtMoney(returnRental.base_amount + (returnRental.services_amount || 0) - (returnRental.discount_amount || 0) + (returnRental.markup_amount || 0) + (manualOverdueAmount !== '' ? Number(manualOverdueAmount) : getOverdueDetails(returnRental, now).amount))}</span></div>
            <div className="flex gap-3"><button onClick={() => { setReturnRental(null); setManualOverdueAmount('') }} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button><button onClick={handleCompleteRental} className="flex-1 py-2.5 bg-green-600 rounded-lg text-white font-medium text-sm">Завершить</button></div>
          </div>
        </div>
      )}

      {/* МОДАЛКА: ПРОДЛЕНИЕ */}
      {isExtendModalOpen && extendRental && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-4 sm:p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900">Продлить аренду #{extendRental.rental_number}</h2>
              <button onClick={() => setIsExtendModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg mb-4 text-sm">
              <div className="text-gray-600">Клиент: <span className="text-gray-900 font-medium">{extendRental.customer_name}</span></div>
              <div className="text-gray-600">Текущая дата: <span className="text-gray-900 font-medium">{fmtDateTime(extendRental.end_time)}</span></div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Новая дата возврата *</label>
                <input type="datetime-local" value={newEndTime} onChange={e => setNewEndTime(e.target.value)} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setIsExtendModalOpen(false)} className="flex-1 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium text-sm">Отмена</button>
              <button onClick={handleExtendRental} className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 rounded-lg text-white font-medium text-sm">Продлить</button>
            </div>
          </div>
        </div>
      )}

      {/* PRO МОДАЛКА */}
      {isProModalOpen && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md p-5 sm:p-8 shadow-2xl text-center relative overflow-hidden max-h-[92vh] overflow-y-auto">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-400 to-yellow-500"></div>
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4"><Crown size={28} /></div>
            
            {isExpiringSoon && (
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg mb-4 text-sm text-amber-800">
                Ваш тариф истекает через <strong>{daysUntilExpiry} дн.</strong> Продлите подписку, чтобы не потерять доступ.
              </div>
            )}
            {isExpired && (
              <div className="bg-red-50 border border-red-200 p-3 rounded-lg mb-4 text-sm text-red-800">
                Ваша подписка истекла. Продлите тариф, чтобы восстановить доступ.
              </div>
            )}
            
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Ваш тариф: {planLimits.name}</h2>
            
            <div className="bg-gray-50 rounded-2xl p-4 text-left space-y-3 mb-6 border border-gray-100">
              <div>
                <div className="flex justify-between text-sm mb-1"><span className="text-gray-600">Позиции</span><span className="font-bold">{totalProductQty} / {planLimits.products}</span></div>
                <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min(100, (totalProductQty / planLimits.products) * 100)}%` }}></div></div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1"><span className="text-gray-600">Клиенты</span><span className="font-bold">{clients.length} / {planLimits.clients}</span></div>
                <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-emerald-600 h-2 rounded-full" style={{ width: `${Math.min(100, (clients.length / planLimits.clients) * 100)}%` }}></div></div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1"><span className="text-gray-600">Точки проката</span><span className="font-bold">{locations.length} / {planLimits.locations}</span></div>
                <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-purple-600 h-2 rounded-full" style={{ width: `${Math.min(100, (locations.length / planLimits.locations) * 100)}%` }}></div></div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1"><span className="text-gray-600">Сотрудники</span><span className="font-bold">{staff.length} / {planLimits.staff}</span></div>
                <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-orange-600 h-2 rounded-full" style={{ width: `${Math.min(100, (staff.length / planLimits.staff) * 100)}%` }}></div></div>
              </div>
            </div>

            <div className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6">40 {currency} <span className="text-sm font-normal text-gray-500">/ мес</span></div>
            
            <button onClick={() => alert('Свяжитесь с нами для подключения тарифа Про: romantut1988@mail.ru')} className="w-full py-3 bg-gradient-to-r from-amber-400 to-yellow-500 text-white rounded-xl font-medium shadow-lg shadow-amber-500/30 mb-3 text-sm">Подключить Про</button>
            <button onClick={() => setIsProModalOpen(false)} className="w-full py-3 bg-white border border-gray-200 text-gray-600 rounded-xl font-medium text-sm">Позже</button>
          </div>
        </div>
      )}

      {/* КАЛЕНДАРЬ */}
      <RentCalendarDrawer
        isOpen={isCalendarOpen} onClose={() => setIsCalendarOpen(false)} products={products} rentals={rentals.map(r => ({ ...r, status: getOverdueDetails(r, now).minutes > 0 ? 'overdue' : r.status })) as any} now={now}
        onCreateRental={(productId, startIso) => {
          setEditingRental(null)
          setRentalForm(prev => {
            const startMs = new Date(startIso).getTime()
            const endMs = prev.tariff_type === 'day' ? startMs + 86_400_000 : prev.tariff_type === 'minute' ? startMs + 30 * 60_000 : startMs + 3_600_000
            return {
              ...prev, type: 'products', bundle_id: '', bundle_quantity: 1,
              client_id: '', customer_name: '', customer_phone: '',
              start_time: startIso.slice(0, 16),
              end_time: new Date(endMs).toISOString().slice(0, 16),
              items: [{ product_id: productId, quantity: 1 }],
              appliedServices: [{ service_id: '', quantity: 1 }],
              discount_id: '', markup_id: '',
            }
          })
          setManualTotal('')
          setIsCalendarOpen(false); setIsRentalModalOpen(true)
        }}
        onOpenRental={(rental) => {
          const full = rentals.find(r => r.id === rental.id)
          if (full) { openEditRental(full); setIsCalendarOpen(false) }
        }}
      />

      {/* ВСПЛЫВАЮЩЕЕ ОКНО О ПРОСРОЧКАХ */}
      {showOverdueAlert && overdueRentals.length > 0 && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-[60]">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 sm:p-8 shadow-2xl text-center relative overflow-hidden max-h-[92vh] overflow-y-auto">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle size={28} /></div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Есть просроченные аренды!</h2>
            <p className="text-sm text-gray-500 mb-6">У вас {overdueRentals.length} шт. просроченных возвратов. Свяжитесь с клиентами.</p>
            <button 
              onClick={() => { setShowOverdueAlert(false); setActiveTab('orders'); setStatusFilter('overdue'); }} 
              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium shadow-lg mb-3 text-sm"
            >
              Перейти к просрочкам
            </button>
            <button onClick={() => setShowOverdueAlert(false)} className="w-full py-3 bg-white border border-gray-200 text-gray-600 rounded-xl font-medium text-sm">Позже</button>
          </div>
        </div>
      )}
    </div>
  )
}