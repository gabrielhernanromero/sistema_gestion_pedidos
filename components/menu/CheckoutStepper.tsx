'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, MapPin, User, CreditCard, CheckCircle, ChevronRight, ChevronLeft, Banknote, Smartphone } from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { formatPrice, calculateChange } from '@/lib/cart'
import type { CheckoutData } from '@/lib/types'
import { toast } from 'sonner'
import { track } from '@/lib/tracking'

type Step = 'datos' | 'pago' | 'confirm' | 'success'

const STEPS: Step[] = ['datos', 'pago', 'confirm', 'success']

export default function CheckoutStepper() {
  const { closeCheckout, clearCart, items, totals, checkoutData, setCheckoutData } = useCartStore()
  const [step, setStep] = useState<Step>('datos')
  const [direction, setDirection] = useState(1)
  const [loading, setLoading] = useState(false)
  const { total } = totals()

  const data = checkoutData as Partial<CheckoutData>
  const stepIndex = STEPS.indexOf(step)

  const navigate = (s: Step, dir: number) => {
    setDirection(dir)
    setStep(s)
  }

  const canGoNext = () => {
    if (step === 'datos')
      return !!(data.customer_name?.trim() && data.address?.trim())
    if (step === 'pago')
      return !!(data.payment_method && (data.payment_method === 'transferencia' || (data.cash_amount && data.cash_amount >= total)))
    return true
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, checkoutData: data, total, subtotal: totals().subtotal, discount_total: totals().discount_total }),
      })
      if (!res.ok) throw new Error('Error al crear el pedido')
      track('order_complete', undefined, { total })
      navigate('success', 1)
    } catch {
      toast.error('No pudimos procesar tu pedido. Intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const slideVariants = {
    enter: (d: number) => ({ x: d > 0 ? '100%' : '-100%', opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d < 0 ? '100%' : '-100%', opacity: 0 }),
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={step !== 'success' ? closeCheckout : undefined}
      />

      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 350 }}
        className="relative w-full sm:max-w-md bg-[#111] sm:rounded-3xl rounded-t-3xl overflow-hidden flex flex-col h-[85vh] max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#2a2a2a]">
          <h2 className="text-white font-bold text-lg">
            {step === 'success' ? 'Pedido enviado' : 'Finalizar pedido'}
          </h2>
          {step !== 'success' && (
            <button onClick={closeCheckout} className="text-gray-400 hover:text-white">
              <X size={22} />
            </button>
          )}
        </div>

        {/* Step indicator */}
        {step !== 'success' && (
          <div className="flex gap-1.5 px-5 pt-4">
            {(['datos', 'pago', 'confirm'] as Step[]).map((s, i) => (
              <div
                key={s}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  i <= (['datos', 'pago', 'confirm'] as Step[]).indexOf(step) ? 'bg-amber-400' : 'bg-[#2a2a2a]'
                }`}
              />
            ))}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence custom={direction} mode="wait">
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="absolute inset-0 overflow-y-auto px-5 py-4 space-y-4"
            >
              {/* STEP: DATOS */}
              {step === 'datos' && (
                <>
                  <div className="flex items-center gap-2 mb-2">
                    <User size={18} className="text-amber-400" />
                    <h3 className="text-white font-bold">Tus datos</h3>
                  </div>

                  <Input
                    label="Nombre y apellido *"
                    value={data.customer_name ?? ''}
                    onChange={(v) => setCheckoutData({ customer_name: v })}
                    placeholder="Juan Perez"
                  />
                  <Input
                    label="Telefono"
                    value={data.phone ?? ''}
                    onChange={(v) => setCheckoutData({ phone: v })}
                    placeholder="11-1234-5678"
                    type="tel"
                  />

                  <div className="flex items-center gap-2 mt-4 mb-2">
                    <MapPin size={18} className="text-amber-400" />
                    <h3 className="text-white font-bold">Direccion de entrega</h3>
                  </div>

                  <Input
                    label="Calle y numero *"
                    value={data.address ?? ''}
                    onChange={(v) => setCheckoutData({ address: v })}
                    placeholder="Av. Corrientes 1234"
                  />
                  <Input
                    label="Entre calles"
                    value={data.between_streets ?? ''}
                    onChange={(v) => setCheckoutData({ between_streets: v })}
                    placeholder="Entre Callao y Uruguay"
                  />
                  <Input
                    label="Edificio / Piso / Depto"
                    value={data.building ?? ''}
                    onChange={(v) => setCheckoutData({ building: v })}
                    placeholder="Torre A, Piso 3, Depto 4B"
                  />
                  <Input
                    label="Notas adicionales"
                    value={data.notes ?? ''}
                    onChange={(v) => setCheckoutData({ notes: v })}
                    placeholder="Sin cebolla, timbre roto..."
                  />
                </>
              )}

              {/* STEP: PAGO */}
              {step === 'pago' && (
                <>
                  <div className="flex items-center gap-2 mb-2">
                    <CreditCard size={18} className="text-amber-400" />
                    <h3 className="text-white font-bold">Metodo de pago</h3>
                  </div>

                  <div className="space-y-3">
                    {/* Efectivo */}
                    <button
                      onClick={() => setCheckoutData({ payment_method: 'efectivo' })}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
                        data.payment_method === 'efectivo'
                          ? 'border-amber-400 bg-amber-400/10'
                          : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                      }`}
                    >
                      <Banknote size={24} className={data.payment_method === 'efectivo' ? 'text-amber-400' : 'text-gray-400'} />
                      <div className="text-left">
                        <p className={`font-bold ${data.payment_method === 'efectivo' ? 'text-amber-400' : 'text-white'}`}>
                          Efectivo
                        </p>
                        <p className="text-gray-500 text-xs">El delivery cobra en tu puerta</p>
                      </div>
                    </button>

                    {/* Campo "con cuanto pagas" */}
                    {data.payment_method === 'efectivo' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 space-y-2"
                      >
                        <p className="text-gray-400 text-sm">
                          Total a pagar: <strong className="text-amber-400">{formatPrice(total)}</strong>
                        </p>
                        <Input
                          label="Con cuanto pagas (para el vuelto)"
                          value={data.cash_amount?.toString() ?? ''}
                          onChange={(v) => setCheckoutData({ cash_amount: parseFloat(v) || null })}
                          placeholder={total.toString()}
                          type="number"
                        />
                        {data.cash_amount && data.cash_amount >= total && (
                          <p className="text-green-400 text-sm font-medium">
                            Vuelto: {formatPrice(calculateChange(total, data.cash_amount))}
                          </p>
                        )}
                        {data.cash_amount && data.cash_amount < total && (
                          <p className="text-red-400 text-sm">El monto es menor al total</p>
                        )}
                      </motion.div>
                    )}

                    {/* Transferencia */}
                    <button
                      onClick={() => setCheckoutData({ payment_method: 'transferencia', cash_amount: null })}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
                        data.payment_method === 'transferencia'
                          ? 'border-amber-400 bg-amber-400/10'
                          : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                      }`}
                    >
                      <Smartphone size={24} className={data.payment_method === 'transferencia' ? 'text-amber-400' : 'text-gray-400'} />
                      <div className="text-left">
                        <p className={`font-bold ${data.payment_method === 'transferencia' ? 'text-amber-400' : 'text-white'}`}>
                          Transferencia / MercadoPago
                        </p>
                        <p className="text-gray-500 text-xs">Te enviamos el CBU/alias al confirmar</p>
                      </div>
                    </button>
                  </div>
                </>
              )}

              {/* STEP: CONFIRM */}
              {step === 'confirm' && (
                <>
                  <h3 className="text-white font-bold mb-3">Confirma tu pedido</h3>

                  {/* Resumen items */}
                  <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 space-y-2">
                    {items.map((item) => (
                      <div key={item.cart_item_id} className="flex justify-between text-sm">
                        <span className="text-gray-300">
                          {item.quantity}x {item.product_name}
                          {item.variant_name && <span className="text-gray-500"> ({item.variant_name})</span>}
                        </span>
                        <span className="text-white font-medium">
                          {formatPrice(
                            (item.base_price + item.variant_price_adjustment +
                              item.extras.reduce((s, e) => s + e.price, 0) +
                              (item.beverage?.price ?? 0)) * item.quantity
                          )}
                        </span>
                      </div>
                    ))}
                    <div className="border-t border-[#2a2a2a] pt-2 flex justify-between font-black">
                      <span className="text-white">Total</span>
                      <span className="text-amber-400">{formatPrice(total)}</span>
                    </div>
                  </div>

                  {/* Datos entrega */}
                  <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 space-y-1.5 text-sm">
                    <p className="text-gray-400">
                      <span className="text-gray-600">Nombre:</span> {data.customer_name}
                    </p>
                    <p className="text-gray-400">
                      <span className="text-gray-600">Direccion:</span> {data.address}
                    </p>
                    {data.between_streets && (
                      <p className="text-gray-400">
                        <span className="text-gray-600">Entre calles:</span> {data.between_streets}
                      </p>
                    )}
                    {data.building && (
                      <p className="text-gray-400">
                        <span className="text-gray-600">Edificio:</span> {data.building}
                      </p>
                    )}
                    <p className="text-gray-400">
                      <span className="text-gray-600">Pago:</span>{' '}
                      {data.payment_method === 'efectivo'
                        ? `Efectivo (paga con ${formatPrice(data.cash_amount ?? 0)})`
                        : 'Transferencia'}
                    </p>
                  </div>
                </>
              )}

              {/* STEP: SUCCESS */}
              {step === 'success' && (
                <div className="flex flex-col items-center justify-center min-h-60 text-center py-8">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', damping: 15, stiffness: 300, delay: 0.1 }}
                  >
                    <CheckCircle size={64} className="text-green-400 mx-auto" />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <h3 className="text-white font-black text-2xl mt-4">Pedido confirmado!</h3>
                    <p className="text-gray-400 mt-2">
                      Tu pedido esta en camino. Pronto un delivery se comunicara contigo.
                    </p>
                    {data.payment_method === 'transferencia' && (
                      <div className="mt-4 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
                        <p className="text-amber-400 font-semibold text-sm">
                          Transferencia: Te enviamos el CBU al {data.phone ?? 'tu numero'}
                        </p>
                      </div>
                    )}
                    <button
                      onClick={() => { clearCart(); closeCheckout() }}
                      className="mt-6 bg-amber-400 hover:bg-amber-300 text-black font-black px-8 py-3 rounded-full transition-colors"
                    >
                      Volver al menu
                    </button>
                  </motion.div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer nav */}
        {step !== 'success' && (
          <div className="p-5 border-t border-[#2a2a2a]">
            <div className="flex gap-2">
              {stepIndex > 0 && (
                <button
                  onClick={() => navigate(STEPS[stepIndex - 1], -1)}
                  className="w-10 h-12 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-gray-400 hover:text-white transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
              )}

              {step !== 'confirm' ? (
                <button
                  onClick={() => navigate(STEPS[stepIndex + 1], 1)}
                  disabled={!canGoNext()}
                  className="flex-1 h-12 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-700 disabled:cursor-not-allowed text-black font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
                >
                  Continuar <ChevronRight size={18} />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 h-12 bg-green-500 hover:bg-green-400 disabled:bg-gray-600 text-white font-black rounded-xl flex items-center justify-center gap-2 transition-colors"
                >
                  {loading ? 'Enviando...' : `Confirmar pedido • ${formatPrice(total)}`}
                </button>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <div>
      <label className="block text-gray-400 text-xs font-medium mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[#1a1a1a] border border-[#2a2a2a] focus:border-amber-400 rounded-xl px-4 py-3 text-white text-sm outline-none transition-colors placeholder:text-gray-600"
      />
    </div>
  )
}
