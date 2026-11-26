# Cotizador Online

Aplicación interna en Next.js 16 para administrar un catálogo de productos, crear cotizaciones, seguir su producción y exportarlas en PDF.

## Requisitos previos

- [Node.js](https://nodejs.org/) 20.9 o superior (mínimo de Next.js 16)
- [pnpm](https://pnpm.io/installation) 10.34.5 (fijado en `packageManager` de `package.json`)
- [MongoDB](https://www.mongodb.com/try/download/community)

## Instalación

1. Clona el repositorio.
2. Activa la versión de pnpm del proyecto con `corepack enable`. Si no usas Corepack, instala `pnpm@10.34.5`.
3. Ejecuta `pnpm install`. El proyecto no instala versiones publicadas hace menos de 7 días (`pnpm-workspace.yaml`).
4. Copia `.env.example` a `.env` y completa:
   - `MONGO_DB_URI`: conexión a MongoDB.
   - `AUTH_SECRET`: secreto con el que se firma la cookie de sesión.
   - `NEXT_PUBLIC_BASE_URL` y `BASE_URL`: URL base de la app, por ejemplo `http://localhost:3000`.
   - Opcional: `APP_URL`, otro origen permitido para las peticiones que modifican datos.
5. Crea un usuario con `pnpm seed`. Antes, edita `scripts/seed.js`: no lee `.env`, se conecta a `mongodb://localhost:27017/your-db` y crea un usuario de ejemplo. No commitees credenciales reales.
6. Ejecuta `pnpm dev` y abre `http://localhost:3000`.

## Scripts disponibles

```bash
pnpm dev            # Servidor de desarrollo (Turbopack)
pnpm build          # Build de producción
pnpm start          # Servidor de producción
pnpm lint           # ESLint (eslint.config.mjs)
pnpm prettier       # Formatea src/
pnpm test           # Tests con Vitest
pnpm test:watch     # Tests en modo watch
pnpm test:coverage  # Cobertura
pnpm seed           # Crea un usuario (ver paso 5)
pnpm run doctor     # Diagnóstico con React Doctor (informativo)
```

## Funcionalidades

- **Catálogo** (`/admin/products`): productos con tipos, acabados, extras y multiplicador de unidades.
- **Cotizador** (`/admin/quoter`): productos del catálogo, productos personalizados, descuento porcentual y tipo de envío (PAKET, región o evento).
- **Dashboard** (`/admin`): seguimiento por estado (`PENDIENTE` → `PAGADO` → `EN PROCESO` → `COMPLETA`), número de orden, boleta o factura, fecha de entrega y avance por producto.
- **PDF y vista** (`/view/cotizacion-<número>`): los precios incluyen IVA y el PDF muestra el desglose neto + IVA (19 %).
- **Configuración** (`/admin/settings`): costo de envío PAKET.

## Autenticación

El inicio de sesión crea una cookie propia `session` (JWT HS256 firmado con `AUTH_SECRET`, válido 24 h, `httpOnly`). `src/proxy.ts` protege `/admin` y `/view`, y cada ruta de API revisa la sesión por su cuenta. El código de NextAuth (`src/auth.ts`) existe, pero no es el flujo activo.

## Tecnologías principales

- **Next.js 16** (App Router, Turbopack) y **React 19**
- **TypeScript 5**
- **Tailwind CSS 4** y **HeroUI**, con íconos de [Heroicons](https://heroicons.com/)
- **Mongoose 8** sobre MongoDB
- **Zod** para validar las APIs
- **jose** para la sesión y **pdf-lib** para los PDF
- **Vitest** para tests
- **pnpm 10**

## Desarrollo con agentes

Las reglas de arquitectura, dominio y verificación para agentes de código están en `AGENTS.md` (raíz) y en los `AGENTS.md` de `src/`, `src/app/` y `src/components/`.

## Contribuir

Los pull requests son bienvenidos. Para cambios importantes, por favor abre un issue primero para discutir lo que te gustaría cambiar.

## Licencia

[MIT](https://choosealicense.com/licenses/mit/)
