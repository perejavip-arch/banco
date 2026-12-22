# Nubo (demo, fase 1)
1. Crea un proyecto en Supabase y ejecuta `supabase/schema.sql` en el editor SQL.
2. En Authentication activa la confirmación de correo y pon tu URL en Site URL y Redirect URLs.
3. Copia `.env.example` a `.env` y rellénalo. Requiere Node 20.6 o superior.
4. `npm install` y `npm run dev`.
5. Regístrate con ADMIN_EMAIL, confirma el correo y ejecuta `npm run admin`. El panel está en `/admin`.
6. Netlify: importa el repositorio y define solo las dos variables `VITE_`.

## Pruebas manuales
- Con dos clientes: ninguno ve datos del otro.
- Cliente en `/admin`: acceso denegado.
- Transferir más que el saldo: rechazado.
- Usuario bloqueado: no puede transferir.

## Pendiente
Espacios y ahorro, tarjetas demo, presupuestos, gráficos, notificaciones, perfil, sesiones, exportación CSV/PDF, ficha de cliente, ajustes globales, soporte, tema oscuro, datos de ejemplo, adaptadores de proveedores y registro de accesos fallidos.

## Pantalla de inicio
Ejecuta después `supabase/002_inicio.sql`.
