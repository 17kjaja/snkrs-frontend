// Backend simulado. Responde igual que el contrato de docs/CONTRATO_API.md (mismas rutas, roles, códigos
// de estado y JWT), para poder desarrollar y probar el frontend mientras el backend real no está listo.
// Se usa solo cuando USAR_MOCK es true (ver src/api/config.js). Los datos viven en localStorage.
import { leer, guardar } from '../lib/almacen'
import { hashClave } from '../lib/seguridad'
import { construirJwtDemo, decodificarJwt, jwtExpirado } from '../lib/jwt'
import { ESTADOS, MAX_CARRITO, productosIniciales } from '../lib/datos'

const K_BD = 'snkrs_mock_bd'
const DURACION_TOKEN_S = 30 * 60
const LATENCIA_MS = 60

export const CUENTAS_DEMO = [
  { nombre: 'Administrador', email: 'admin@snkrs.cl', clave: 'Admin123', rol: 'ADMIN' },
  { nombre: 'Vendedor', email: 'vendedor@snkrs.cl', clave: 'Vendedor123', rol: 'VENDEDOR' },
]

async function cargarBd() {
  const existente = leer(K_BD, null)
  if (existente) return existente

  const marcas = [...new Set(productosIniciales.map((p) => p.marca))]
  const categorias = marcas.map((nombre, i) => ({ id: i + 1, nombre }))
  const productos = productosIniciales.map((p, i) => {
    const { marca, id, ...resto } = p
    return { ...resto, id: i + 1, categoriaId: categorias.find((c) => c.nombre === marca).id }
  })
  const usuarios = []
  for (const [i, c] of CUENTAS_DEMO.entries()) {
    usuarios.push({
      id: i + 1, nombre: c.nombre, email: c.email, clave: await hashClave(c.email, c.clave),
      rol: c.rol, creado: new Date().toISOString(),
    })
  }
  const bd = { categorias, productos, usuarios, boletas: [], sig: { producto: productos.length + 1, usuario: usuarios.length + 1, boleta: 1001 } }
  guardar(K_BD, bd)
  return bd
}

const emitirToken = (u) => {
  const ahora = Math.floor(Date.now() / 1000)
  return construirJwtDemo({ sub: u.email, uid: u.id, nombre: u.nombre, rol: u.rol, iat: ahora, exp: ahora + DURACION_TOKEN_S })
}

const publico = (u) => ({ id: u.id, nombre: u.nombre, email: u.email, rol: u.rol, creado: u.creado })

export async function manejarMock(metodo, ruta, cuerpo, token) {
  await new Promise((r) => setTimeout(r, LATENCIA_MS))
  const bd = await cargarBd()
  const [recurso, id, sub] = ruta.split('?')[0].split('/').filter(Boolean)
  const res = (status, datos = null) => ({ status, datos })
  const error = (status, mensaje) => res(status, { mensaje })
  const persistir = () => guardar(K_BD, bd)

  // Valida el token como lo haría Spring Security: firma (aquí simulada), vencimiento y usuario existente.
  const payload = token && !jwtExpirado(token) ? decodificarJwt(token) : null
  const actual = payload ? bd.usuarios.find((u) => u.id === payload.uid) : null
  const exigir = (...roles) => {
    if (!actual) return error(401, 'Debes iniciar sesión.')
    if (roles.length && !roles.includes(actual.rol)) return error(403, 'No tienes permiso para realizar esta acción.')
    return null
  }
  const esStaff = actual && ['ADMIN', 'VENDEDOR'].includes(actual.rol)

  const verProducto = (p) => ({ ...p, categoria: bd.categorias.find((c) => c.id === p.categoriaId) || null })
  const verBoleta = (b) => ({ ...b })

  // ---------- Autenticación ----------
  if (recurso === 'auth') {
    if (id === 'login' && metodo === 'POST') {
      const u = bd.usuarios.find((x) => x.email === String(cuerpo?.email || '').trim().toLowerCase())
      if (!u || u.clave !== (await hashClave(u.email, cuerpo?.password || ''))) return error(401, 'Credenciales inválidas.')
      return res(200, { token: emitirToken(u), tipo: 'Bearer', usuario: publico(u) })
    }
    if (id === 'register' && metodo === 'POST') {
      const email = String(cuerpo?.email || '').trim().toLowerCase()
      if (String(cuerpo?.nombre || '').trim().length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || String(cuerpo?.password || '').length < 6) {
        return error(400, 'Revisa nombre, correo y contraseña (mínimo 6 caracteres).')
      }
      if (bd.usuarios.some((u) => u.email === email)) return error(409, 'Ya existe una cuenta con ese correo.')
      const u = {
        id: bd.sig.usuario++, nombre: cuerpo.nombre.trim(), email, clave: await hashClave(email, cuerpo.password),
        rol: 'CLIENTE', creado: new Date().toISOString(),
      }
      bd.usuarios.push(u)
      persistir()
      return res(201, { token: emitirToken(u), tipo: 'Bearer', usuario: publico(u) })
    }
    if (id === 'refresh' && metodo === 'POST') {
      return exigir() || res(200, { token: emitirToken(actual), tipo: 'Bearer', usuario: publico(actual) })
    }
  }

  // ---------- Catálogo ----------
  if (recurso === 'categorias' && metodo === 'GET') return res(200, bd.categorias)

  if (recurso === 'productos') {
    if (!id && metodo === 'GET') {
      return res(200, bd.productos.filter((p) => esStaff || p.activo).map(verProducto))
    }
    if (id && metodo === 'GET') {
      const p = bd.productos.find((x) => String(x.id) === id)
      return p && (p.activo || esStaff) ? res(200, verProducto(p)) : error(404, 'Producto no encontrado.')
    }
    const prohibido = exigir('ADMIN')
    if (prohibido) return prohibido
    const valido = () =>
      String(cuerpo?.nombre || '').trim().length >= 3 && Number(cuerpo?.precio) > 0 &&
      Number.isInteger(Number(cuerpo?.stock)) && Number(cuerpo?.stock) >= 0 &&
      bd.categorias.some((c) => c.id === Number(cuerpo?.categoriaId))
    if (!id && metodo === 'POST') {
      if (!valido()) return error(400, 'Datos del producto inválidos (nombre, precio, stock y categoría).')
      const p = { ...cuerpo, id: bd.sig.producto++, categoriaId: Number(cuerpo.categoriaId) }
      bd.productos.push(p)
      persistir()
      return res(201, verProducto(p))
    }
    const i = bd.productos.findIndex((x) => String(x.id) === id)
    if (id && metodo === 'PUT') {
      if (i < 0) return error(404, 'Producto no encontrado.')
      if (!valido()) return error(400, 'Datos del producto inválidos (nombre, precio, stock y categoría).')
      bd.productos[i] = { ...bd.productos[i], ...cuerpo, id: bd.productos[i].id, categoriaId: Number(cuerpo.categoriaId) }
      persistir()
      return res(200, verProducto(bd.productos[i]))
    }
    if (id && metodo === 'DELETE') {
      if (i < 0) return error(404, 'Producto no encontrado.')
      if (bd.boletas.some((b) => b.detalles.some((d) => d.productoId === bd.productos[i].id))) {
        return error(409, 'No se puede eliminar: el producto ya tiene ventas. Ocúltalo de la tienda en su lugar.')
      }
      bd.productos.splice(i, 1)
      persistir()
      return res(204)
    }
  }

  // ---------- Boletas (pedidos) ----------
  if (recurso === 'boletas') {
    if (!id && metodo === 'GET') return exigir('ADMIN', 'VENDEDOR') || res(200, bd.boletas.map(verBoleta))
    if (id === 'mias' && metodo === 'GET') {
      return exigir() || res(200, bd.boletas.filter((b) => b.usuario.id === actual.id).map(verBoleta))
    }
    if (id && !sub && metodo === 'GET') {
      const b = bd.boletas.find((x) => String(x.id) === id)
      const bloqueo = exigir()
      if (bloqueo) return bloqueo
      if (!b) return error(404, 'Boleta no encontrada.')
      return esStaff || b.usuario.id === actual.id ? res(200, verBoleta(b)) : error(403, 'No tienes permiso para ver esta boleta.')
    }
    if (!id && metodo === 'POST') {
      const bloqueo = exigir('ADMIN', 'CLIENTE')
      if (bloqueo) return bloqueo
      const detalles = Array.isArray(cuerpo?.detalles) ? cuerpo.detalles : []
      if (String(cuerpo?.direccion || '').trim().length < 5) return error(400, 'Escribe una dirección de envío válida.')
      if (detalles.length === 0) return error(400, 'La compra no tiene productos.')
      const pares = detalles.reduce((s, d) => s + Number(d.cantidad || 0), 0)
      if (pares < 1 || pares > MAX_CARRITO) return error(400, `Puedes comprar entre 1 y ${MAX_CARRITO} pares por boleta.`)
      const lineas = []
      for (const d of detalles) {
        const p = bd.productos.find((x) => x.id === Number(d.productoId))
        if (!p || !p.activo) return error(400, 'Uno de los productos ya no está disponible.')
        if (!Number.isInteger(Number(d.cantidad)) || Number(d.cantidad) < 1) return error(400, 'Cantidad inválida.')
        lineas.push({ p, d })
      }
      for (const p of new Set(lineas.map((l) => l.p))) {
        const pedido = lineas.filter((l) => l.p === p).reduce((s, l) => s + Number(l.d.cantidad), 0)
        if (pedido > p.stock) return error(409, `No hay stock suficiente de ${p.nombre}.`)
      }
      const boleta = {
        id: bd.sig.boleta++,
        usuario: { id: actual.id, nombre: actual.nombre, email: actual.email },
        direccion: cuerpo.direccion.trim(),
        estado: 'Pagado',
        fecha: new Date().toISOString(),
        detalles: lineas.map(({ p, d }, k) => ({
          id: k + 1, productoId: p.id, nombreProducto: p.nombre,
          categoria: bd.categorias.find((c) => c.id === p.categoriaId)?.nombre || '',
          talla: d.talla, cantidad: Number(d.cantidad), precioUnitario: p.precio,
        })),
      }
      boleta.total = boleta.detalles.reduce((s, d) => s + d.cantidad * d.precioUnitario, 0)
      lineas.forEach(({ p, d }) => { p.stock -= Number(d.cantidad) })
      bd.boletas.unshift(boleta)
      persistir()
      return res(201, verBoleta(boleta))
    }
    if (id && sub === 'estado' && metodo === 'PATCH') {
      const bloqueo = exigir('ADMIN')
      if (bloqueo) return bloqueo
      const b = bd.boletas.find((x) => String(x.id) === id)
      if (!b) return error(404, 'Boleta no encontrada.')
      if (!ESTADOS.includes(cuerpo?.estado)) return error(400, 'Estado inválido.')
      if (b.estado === 'Cancelado') return error(409, 'Una boleta cancelada no se puede modificar.')
      if (cuerpo.estado === 'Cancelado') {
        b.detalles.forEach((d) => {
          const p = bd.productos.find((x) => x.id === d.productoId)
          if (p) p.stock += d.cantidad
        })
      }
      b.estado = cuerpo.estado
      persistir()
      return res(200, verBoleta(b))
    }
  }

  // ---------- Usuarios (solo administrador) ----------
  if (recurso === 'usuarios') {
    const bloqueo = exigir('ADMIN')
    if (bloqueo) return bloqueo
    if (!id && metodo === 'GET') return res(200, bd.usuarios.map(publico))
    const u = bd.usuarios.find((x) => String(x.id) === id)
    if (id && !u) return error(404, 'Usuario no encontrado.')
    const admins = bd.usuarios.filter((x) => x.rol === 'ADMIN').length
    if (id && sub === 'rol' && metodo === 'PATCH') {
      const nuevo = String(cuerpo?.rol || '').toUpperCase()
      if (!['ADMIN', 'VENDEDOR', 'CLIENTE'].includes(nuevo)) return error(400, 'Rol inválido.')
      if (u.rol === 'ADMIN' && nuevo !== 'ADMIN' && admins <= 1) return error(409, 'Debe quedar al menos un administrador.')
      u.rol = nuevo
      persistir()
      return res(200, publico(u))
    }
    if (id && !sub && metodo === 'DELETE') {
      if (u.id === actual.id) return error(409, 'No puedes eliminar tu propia cuenta.')
      if (u.rol === 'ADMIN' && admins <= 1) return error(409, 'Debe quedar al menos un administrador.')
      bd.usuarios.splice(bd.usuarios.indexOf(u), 1)
      persistir()
      return res(204)
    }
  }

  return error(404, 'Ruta no encontrada.')
}
