'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { Box } from 'lucide-react'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

function PrintContent() {
  const searchParams = useSearchParams()
  const rentalId = searchParams.get('id')
  const type = searchParams.get('type')
  const isReceipt = type === 'receipt'

  const [rental, setRental] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!rentalId) return

    const fetchData = async () => {
      const { data: rData } = await supabase
        .from('rentals')
        .select('*, rental_items(*, product:products(*)), rental_services(*, service:services(*))')
        .eq('id', rentalId)
        .single()
      
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: pData } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        setProfile(pData)
      }

      if (rData) setRental(rData)
      setLoading(false)
    }

    fetchData()
  }, [rentalId])

  useEffect(() => {
    if (!loading && rental) {
      setTimeout(() => {
        window.print()
      }, 500)
    }
  }, [loading, rental])

  if (loading) return <div className="p-10 text-center">Загрузка документа...</div>
  if (!rental) return <div className="p-10 text-center">Документ не найден.</div>

  const fmtMoney = (n: number) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: profile?.currency || 'BYN' }).format(n || 0)
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('ru-RU')
  const fmtTime = (d: string) => new Date(d).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="min-h-screen bg-gray-100 print:bg-white flex justify-center py-10 print:py-0">
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page { margin: 15mm; }
          body { background: white; }
          .no-print { display: none !important; }
          .print-container { box-shadow: none !important; border: none !important; margin: 0 !important; width: 100% !important; max-width: 100% !important; }
        }
      `}} />

      <div className="bg-white w-full max-w-[210mm] min-h-[297mm] p-10 print-container shadow-xl relative text-black">
        
        <div className="flex justify-between items-start mb-12 border-b-2 border-black pb-4">
          <div className="flex items-center gap-3">
            <Box size={40} />
            <div>
              <h1 className="text-2xl font-bold uppercase tracking-wider">ПрокатPRO</h1>
              <p className="text-xs text-gray-600">{isReceipt ? 'Чек об аренде' : 'Акт приема-передачи имущества'}</p>
            </div>
          </div>
          <div className="text-right text-sm">
            <p>Заказ <span className="font-bold">#{rental.rental_number}</span></p>
            <p>от {fmtDate(rental.created_at)}</p>
          </div>
        </div>

        {!isReceipt && (
          <div className="mb-8">
            <div className="text-xs uppercase font-bold mb-2">Арендодатель (Исполнитель):</div>
            <div className="text-sm space-y-1">
              <p>Компания: <span className="font-medium">{profile?.company_name || profile?.full_name || 'ПрокатPRO'}</span></p>
              {profile?.unp && <p>УНП / ИНН: {profile.unp}</p>}
              {profile?.legal_address && <p>Адрес: {profile.legal_address}</p>}
              {profile?.phone && <p>Телефон: {profile.phone}</p>}
              {profile?.email && <p>Email: {profile.email}</p>}
              {profile?.bank_account && <p>Р/с: {profile.bank_account} {profile.bank_name && `в ${profile.bank_name}`}</p>}
            </div>
          </div>
        )}

        <div className="mb-8">
          <div className="text-xs uppercase font-bold mb-2">Арендатор (Клиент):</div>
          <div className="text-sm">
            <p>ФИО: <span className="font-medium border-b border-dashed border-gray-400 inline-block min-w-[200px]">{rental.customer_name}</span></p>
            <p className="mt-2">Телефон: <span className="font-medium border-b border-dashed border-gray-400 inline-block min-w-[150px]">{rental.customer_phone || '—'}</span></p>
          </div>
        </div>

        <div className="mb-8">
          <div className="text-xs uppercase font-bold mb-2">Имущество, переданное во временное пользование:</div>
          <table className="w-full text-sm border-collapse border border-black">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-black p-2 text-left w-12 text-center">№</th>
                <th className="border border-black p-2 text-left">Наименование</th>
                <th className="border border-black p-2 text-center w-20">Кол-во</th>
                <th className="border border-black p-2 text-right w-32">Стоимость</th>
              </tr>
            </thead>
            <tbody>
              {rental.rental_items?.map((item: any, idx: number) => {
                let rate = item.applied_rate;
                if (rate === 0 && item.product?.tariff) {
                  if (rental.tariff_type === 'hour') rate = item.product.tariff.price_per_hour || 0;
                  else if (rental.tariff_type === 'day') rate = item.product.tariff.price_per_day || 0;
                  else rate = item.product.tariff.price_per_minute || 0;
                }
                
                let duration = 1;
                if (rental.tariff_type === 'hour') duration = Math.ceil((new Date(rental.end_time).getTime() - new Date(rental.start_time).getTime()) / 3600000);
                else if (rental.tariff_type === 'day') duration = Math.ceil((new Date(rental.end_time).getTime() - new Date(rental.start_time).getTime()) / 86400000);

                const itemTotal = rate * duration * item.quantity;

                return (
                  <tr key={item.id}>
                    <td className="border border-black p-2 text-center">{idx + 1}</td>
                    <td className="border border-black p-2">
                      {item.product?.name || 'Удаленный товар'}
                      {item.product?.sku && <span className="text-gray-500 text-xs ml-2">(SN: {item.product.sku})</span>}
                    </td>
                    <td className="border border-black p-2 text-center">{item.quantity} шт.</td>
                    <td className="border border-black p-2 text-right">{fmtMoney(itemTotal)}</td>
                  </tr>
                )
              })}
              {rental.rental_services?.map((srv: any, idx: number) => (
                <tr key={srv.id}>
                  <td className="border border-black p-2 text-center">{rental.rental_items?.length + idx + 1}</td>
                  <td className="border border-black p-2">Услуга: {srv.service?.name || 'Услуга'}</td>
                  <td className="border border-black p-2 text-center">{srv.quantity} шт.</td>
                  <td className="border border-black p-2 text-right">{fmtMoney(srv.price * srv.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mb-8 bg-gray-50 border border-gray-300 p-4 text-sm print:bg-white print:border-black">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 uppercase">Дата и время выдачи:</p>
              <p className="font-medium text-base">{fmtDate(rental.start_time)} в {fmtTime(rental.start_time)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase">Планируемая дата возврата:</p>
              <p className="font-medium text-base">{fmtDate(rental.end_time)} до {fmtTime(rental.end_time)}</p>
            </div>
          </div>
        </div>

        <div className="mb-12">
          <div className="flex justify-between items-end border-b border-gray-300 pb-2 mb-2">
            <span className="font-bold text-sm uppercase">Итого к оплате за аренду:</span>
            <span className="font-bold text-xl">{fmtMoney(rental.total_amount)}</span>
          </div>
          
          {(rental.discount_amount > 0 || rental.markup_amount > 0) && (
            <div className="text-xs text-gray-500 text-right mt-1">
              {rental.discount_amount > 0 && <p>Скидка: −{fmtMoney(rental.discount_amount)}</p>}
              {rental.markup_amount > 0 && <p>Наценка: +{fmtMoney(rental.markup_amount)}</p>}
            </div>
          )}
          
          <div className="mt-4 text-sm">
            <p className="font-bold">Залоговая сумма (справочно):</p>
            <p className="font-medium text-base mt-1">{rental.deposit_note || '—'}</p>
            <div className="border-b border-dashed border-gray-400 w-64 h-6 mt-1"></div>
          </div>
        </div>

        {!isReceipt && (
          <div className="mt-20 pt-10 border-t border-gray-300 print:border-black">
            <div className="grid grid-cols-2 gap-12">
              <div>
                <p className="text-sm font-bold mb-6">Арендодатель:</p>
                <div className="border-b border-black w-full mb-1"></div>
                <p className="text-xs text-gray-500">Подпись / ФИО</p>
              </div>
              <div>
                <p className="text-sm font-bold mb-6">Арендатор (Клиент):</p>
                <div className="border-b border-black w-full mb-1"></div>
                <p className="text-xs text-gray-500">Подпись / Расшифровка</p>
              </div>
            </div>
          </div>
        )}

        <div className="absolute bottom-4 left-0 w-full text-center text-[10px] text-gray-400 print:text-gray-600">
          Сформировано в CRM ПрокатPRO
        </div>
      </div>
      
      <button 
        onClick={() => window.print()} 
        className="no-print fixed bottom-6 right-6 bg-blue-600 text-white px-6 py-3 rounded-full shadow-2xl hover:bg-blue-700 font-medium flex items-center gap-2"
      >
        Печать / Сохранить в PDF
      </button>
    </div>
  )
}

export default function PrintContractPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Загрузка...</div>}>
      <PrintContent />
    </Suspense>
  )
}