# Bajoneras Burger — Menu Digital & Panel de Administracion

Plataforma completa de menu digital con panel de administracion y CRM, construida con Next.js 15, Supabase y Tailwind CSS.

---

## Stack tecnologico

| Capa | Tecnologia |
|------|-----------|
| Frontend | Next.js 15 (App Router) |
| Base de datos | Supabase (PostgreSQL) |
| Autenticacion | Supabase Auth |
| Estilos | Tailwind CSS |
| Animaciones | Framer Motion |
| Estado del carrito | Zustand (con persistencia) |
| Notificaciones | Sonner |

---

## Estructura del proyecto

```
bajoneras/
├── app/
│   ├── menu/                   # Menu publico
│   ├── admin/
│   │   ├── dashboard/          # KPIs y analitica
│   │   ├── productos/          # CRUD de productos
│   │   ├── pedidos/            # Gestion de pedidos
│   │   └── clientes/           # CRM de clientes
│   └── api/
│       ├── orders/             # API de pedidos
│       └── tracking/           # API de eventos de comportamiento
├── components/
│   ├── menu/                   # Componentes del menu publico
│   └── admin/                  # Componentes del panel admin
├── lib/
│   ├── types.ts                # Tipos TypeScript
│   ├── supabase.ts             # Cliente Supabase
│   ├── cart.ts                 # Motor de precios
│   └── tracking.ts             # Registro de eventos
├── store/
│   └── cart.ts                 # Store Zustand del carrito
└── supabase/
    └── schema.sql              # Schema completo de la base de datos
```

---

## Motor de precios

```
PrecioFinal = (PrecioBase + AjusteVariante + ΣExtras + PrecioBebida - DescuentoCombo) × Cantidad
```

- Las bebidas en combo aplican precio especial automaticamente si `combo_price < price`
- La calculadora de rentabilidad en el admin calcula precio sugerido: `Costo / (1 - Margen%)`
- El margen se muestra en color segun rentabilidad: verde ≥60%, amarillo ≥40%, rojo <40%

---

## Instalacion

### 1. Clonar e instalar dependencias

```bash
cd bajoneras
npm install
```

### 2. Configurar Supabase

Crear un proyecto en [supabase.com](https://supabase.com) y copiar las keys en `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://TU_PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...tu_anon_key
SUPABASE_SERVICE_ROLE_KEY=eyJ...tu_service_role_key
```

### 3. Crear la base de datos

Ir al **SQL Editor** de Supabase y ejecutar el contenido de `supabase/schema.sql`.

El schema incluye:
- Tablas: `categories`, `products`, `product_variants`, `extras`, `beverages`, `combos`, `orders`, `order_items`, `customers`, `tracking_events`
- Row Level Security (RLS) configurado
- Triggers para `updated_at`
- Datos de ejemplo (categorias, extras y bebidas)

### 4. Iniciar el servidor

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000) — redirige automaticamente a `/menu`.

---

## Rutas

| URL | Descripcion |
|-----|-------------|
| `/menu` | Menu publico para clientes |
| `/admin/dashboard` | Dashboard con ventas y analitica |
| `/admin/productos` | CRUD de productos y combos |
| `/admin/pedidos` | Gestion y seguimiento de pedidos |
| `/admin/clientes` | CRM con historial y ranking |

---

## Flujo del pedido (cliente)

1. **Hero Carousel** — productos destacados con autoplay
2. **Listado por seccion** — navegacion por categorias con scroll spy
3. **Modal de producto** — stepper de 4 pasos:
   - Seleccion de variante (Simple / Doble / Triple) con precio en tiempo real
   - Extras y toppings
   - Bebida con precio especial combo
   - Resumen y confirmacion
4. **Carrito** — drawer lateral con cantidades editables
5. **Checkout** — stepper: datos personales → metodo de pago → confirmacion
   - Efectivo: calcula el vuelto automaticamente
   - Transferencia: informa CBU al confirmar

---

## Panel de Administracion

- **Dashboard**: ventas totales, pedidos del dia, ticket promedio, grafico ultimos 7 dias, top 10 productos mas vendidos, tasa de conversion
- **Productos**: tabla con margen de rentabilidad, activar/desactivar con toggle, formulario con calculadora de precio sugerido por % de ganancia
- **Pedidos**: filtrado por estado, cambio de estado en un click, detalle expandible con items y metodo de pago
- **Clientes**: busqueda en tiempo real, ranking por gasto total, historial de pedidos

---

## Analitica de comportamiento

Cada interaccion del usuario registra un evento en `tracking_events`:

| Evento | Cuando se dispara |
|--------|------------------|
| `product_view` | Al entrar al menu |
| `modal_open` | Al abrir el modal de un producto |
| `cart_add` | Al agregar al carrito |
| `cart_abandon` | Al cerrar el modal sin agregar |
| `checkout_start` | Al iniciar el checkout |
| `order_complete` | Al confirmar el pedido |

Estos datos alimentan la seccion de analitica del dashboard.

---

## Deploy en Vercel

```bash
vercel --prod
```

Agregar las variables de entorno en el panel de Vercel antes de deployar.
