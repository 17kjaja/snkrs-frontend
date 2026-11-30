# Snkrs React - Tienda de Sneakers

Proyecto actualizado a React
Evaluacion Parcial 2
##
Docente: Byron Andres Aros Araya

## Integrantes
- Benjamin Saavedra
- Diego Santibañez
- Victor Espionoza

## Tecnologias
- React 18
- React Router DOM
- Vite
- Bootstrap 5 (solo como base; el diseño es CSS propio en `estilos.css`)
- Jasmine + Karma (pruebas unitarias), con webpack + Babel para poder probar componentes JSX
- Testing Library (renderiza los componentes en las pruebas)

## Como ejecutar

```bash
npm install
npm run dev
```

Abrir http://localhost:5173

## Conexión con el backend (Evaluación Parcial 3)

El frontend consume la API REST del backend Spring Boot con `fetch`, usando JWT y roles
(**admin**, **vendedor**, **cliente**). El contrato que debe cumplir el backend está en
[`docs/CONTRATO_API.md`](docs/CONTRATO_API.md).

1. Copia `.env.example` como `.env` y pon la URL del backend en `VITE_API_URL`.
2. `npm run dev`.

Si no existe `VITE_API_URL`, la app usa un **backend simulado** (`src/api/mock.js`) con las mismas
rutas, roles y códigos de error, así se puede desarrollar y probar sin servidor. Cuentas de ese modo:

- Administrador: `admin@snkrs.cl` / `Admin123`
- Vendedor: `vendedor@snkrs.cl` / `Vendedor123`
- Quien se registra queda como `cliente`; un admin puede cambiar roles en **Panel admin > Usuarios**.

### Sesión y permisos

- Al iniciar sesión el backend entrega un JWT. La sesión (`token` + usuario) se guarda en `localStorage`
  y se recupera al recargar la página; si el token venció, se descarta. Se intenta renovar el token
  (`/auth/refresh`) poco antes de que venza, y cualquier respuesta `401` cierra la sesión.
  Además se sincroniza entre pestañas.
- `localStorage` es accesible desde JavaScript, por lo que una falla XSS podría leer el token.
  La alternativa más segura es una cookie `HttpOnly` entregada por el backend.
- `src/lib/permisos.js` define qué puede hacer cada rol. `RutaProtegida` bloquea las pantallas y el menú
  solo muestra lo permitido. Esto es solo interfaz: el backend es quien debe responder `403`.
- Vendedor: solo ve la lista y el detalle de productos y de pedidos, sin botones de edición, y no ve la tienda.
- Cliente: solo la tienda y sus pedidos. Admin: acceso total.

## Pruebas unitarias

```bash
npm test
```

Usa Karma + Jasmine y necesita Google Chrome instalado. Ejecuta 44 pruebas:
10 de logica (carrito y validaciones), 3 por cada componente de `src/components` (24) y 10 de sesion, roles y backend simulado (`src/tests/sesion.spec.jsx`).
La configuracion esta en `karma.conf.cjs` (es `.cjs` porque `package.json` tiene `"type": "module"`).

## Estructura

```
src/
  api/
    config.js           - URL del backend y modo simulado (.env)
    cliente.js          - fetch con token JWT y manejo de errores (401, 403, red)
    servicios.js        - Endpoints: auth, productos, categorias, boletas, usuarios
    adaptadores.js      - Traduce datos del backend a los de la interfaz
    mock.js             - Backend simulado (mismas reglas que el contrato)
  context/
    AuthContext.jsx     - Sesion JWT (persistencia, renovacion, expiracion) y roles
    TiendaContext.jsx   - Catalogo (desde la API), carrito y compra
    ToastContext.jsx    - Avisos en pantalla (reemplazan a alert)
  hooks/useCarga.js     - Carga de datos con estados cargando / error
  lib/
    datos.js, validaciones.js, almacen.js
    jwt.js              - Lectura del JWT (rol y vencimiento)
    permisos.js         - Permisos por rol
    sesion.js           - Clave y acceso a la sesion guardada
  components/
    Navbar.jsx, Footer.jsx
    TarjetaProducto.jsx, ImagenProducto.jsx, Zapatilla.jsx
    TablaCarrito.jsx, FormularioPago.jsx, RutaProtegida.jsx
  pages/
    Home.jsx, Tienda.jsx, DetalleProducto.jsx, Carrito.jsx, Checkout.jsx
    Login.jsx, Registro.jsx, Perfil.jsx
    admin/              - Resumen, Productos (+detalle), Pedidos (+detalle), Usuarios
  tests/
    carrito.spec.js, formulario.spec.js, sesion.spec.jsx
    componentes/        - 3 pruebas por componente (*.spec.jsx)
  App.jsx               - Providers + rutas
  main.jsx
  estilos.css
docs/CONTRATO_API.md    - Contrato de la API para el backend
```

## Funcionalidades
- Catalogo con busqueda, filtro por marca y orden por precio
- Detalle de producto con seleccion de talla
- Carrito con limite de 4 pares por compra y control de stock
- Registro e inicio de sesion; el pago exige estar con sesion iniciada
- Formulario de pago con validacion (tarjeta, vencimiento, CVV, direccion)
- Historial de pedidos del cliente
- Panel de administracion (solo rol admin): resumen de ventas, CRUD de
  productos (con stock, visibilidad y destacados), pedidos con cambio de estado
  y gestion de usuarios y roles
- Las rutas antiguas `/jordan`, `/mk` y `/karl` redirigen a la tienda filtrada
- Diseño responsivo
- Pruebas unitarias de logica de carrito y validaciones, y de cada componente
