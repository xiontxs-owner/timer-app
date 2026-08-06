# PulseTimers

Aplicación web de **timers personalizados** con usuarios, pasos, repeticiones y ejecución a pantalla completa.

## Características

- Registro e inicio de sesión con correo y contraseña
- Cada usuario solo ve y gestiona **sus propios** timers
- Crear / editar / eliminar timers con:
  - Nombre
  - Pasos (nombre + minutos/segundos)
  - Número de repeticiones (rondas)
- Pantalla de ejecución con:
  - Nombre del paso actual
  - Cuenta regresiva grande
  - Indicador de ronda
  - Iniciar, Pausar, Reiniciar y Siguiente paso
  - Avance automático al terminar un paso o una ronda
  - Mensaje final «¡Timer completado!»
- Guardado permanente en SQLite con Prisma
- Diseño moderno, limpio y responsive

## Stack

- **Next.js 16** (App Router) + TypeScript
- **Tailwind CSS 4**
- **Prisma 6** + SQLite
- **JWT** en cookie httpOnly (`jose`) + **bcryptjs**

## Requisitos

- Node.js 18+ (recomendado 20 o 22)

## Instalación

```bash
cd timer-app
npm install
cp .env.example .env
# Edita AUTH_SECRET en .env si lo deseas
npx prisma migrate dev
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Scripts

| Comando | Descripción |
|--------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm start` | Servidor de producción |
| `npx prisma studio` | Explorar la base de datos |
| `npx prisma migrate dev` | Aplicar migraciones |

## Páginas

| Ruta | Descripción |
|------|-------------|
| `/register` | Registro |
| `/login` | Inicio de sesión |
| `/timers` | Lista «Mis Timers» |
| `/timers/new` | Crear timer |
| `/timers/[id]` | Editar timer |
| `/timers/[id]/run` | Ejecutar timer |

## Seguridad

- Las contraseñas se guardan con hash bcrypt
- La sesión usa JWT firmado en cookie `httpOnly`
- Las consultas de timers siempre filtran por `userId` del usuario autenticado
- El middleware protege rutas privadas

## Base de datos

Por defecto se usa SQLite en `prisma/dev.db` (según `DATABASE_URL` en `.env`). Los datos persisten entre reinicios del servidor.
