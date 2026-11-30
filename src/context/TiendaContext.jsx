import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { leer, guardar } from '../lib/almacen'
import { MAX_CARRITO } from '../lib/datos'
import { boletasApi, categoriasApi, productosApi } from '../api/servicios'
import { intentar } from '../api/cliente'
import { productoParaApi } from '../api/adaptadores'
import { useAuth } from './AuthContext'

const K_CARRITO = 'snkrs_carrito'

const Ctx = createContext(null)
export const useTienda = () => useContext(Ctx)

const sumar = (lista, campo) => lista.reduce((s, x) => s + x[campo], 0)

export function TiendaProvider({ children }) {
  const { usuario } = useAuth()
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  // El carrito vive en el navegador: es del cliente hasta que paga.
  const [carrito, setCarrito] = useState(() => leer(K_CARRITO, []))

  useEffect(() => { guardar(K_CARRITO, carrito) }, [carrito])

  const recargarProductos = useCallback(async () => {
    try {
      setProductos(await productosApi.listar())
      setErrorCarga('')
    } catch (e) {
      setErrorCarga(e.message)
    } finally {
      setCargando(false)
    }
  }, [])

  // Se vuelve a pedir el catálogo al iniciar o cerrar sesión: el personal ve también los productos ocultos.
  useEffect(() => { recargarProductos() }, [recargarProductos, usuario?.id, usuario?.rol])
  useEffect(() => { categoriasApi.listar().then(setCategorias).catch(() => {}) }, [])

  // Líneas del carrito con su producto (se ignoran los productos ocultos o eliminados).
  const lineas = useMemo(
    () =>
      carrito
        .map((i) => ({ ...i, producto: productos.find((p) => p.id === i.productoId) }))
        .filter((l) => l.producto && l.producto.activo),
    [carrito, productos]
  )
  const unidades = sumar(lineas, 'cantidad')
  const subtotal = lineas.reduce((s, l) => s + l.cantidad * l.producto.precio, 0)

  // ---------- Carrito ----------
  const agregar = (productoId, talla) => {
    const p = productos.find((x) => x.id === productoId)
    if (!p || !p.activo) return { ok: false, error: 'Esta zapatilla ya no está disponible.' }
    if (unidades >= MAX_CARRITO) {
      return { ok: false, error: `Solo puedes llevar ${MAX_CARRITO} pares por compra.` }
    }
    const delModelo = sumar(lineas.filter((l) => l.productoId === productoId), 'cantidad')
    if (delModelo + 1 > p.stock) return { ok: false, error: 'No queda más stock de este modelo.' }
    setCarrito((c) => {
      const i = c.findIndex((x) => x.productoId === productoId && x.talla === talla)
      if (i >= 0) return c.map((x, j) => (j === i ? { ...x, cantidad: x.cantidad + 1 } : x))
      return [...c, { productoId, talla, cantidad: 1 }]
    })
    return { ok: true }
  }

  const restar = (productoId, talla) =>
    setCarrito((c) =>
      c
        .map((x) => (x.productoId === productoId && x.talla === talla ? { ...x, cantidad: x.cantidad - 1 } : x))
        .filter((x) => x.cantidad > 0)
    )

  const quitar = (productoId, talla) =>
    setCarrito((c) => c.filter((x) => !(x.productoId === productoId && x.talla === talla)))

  // ---------- Compra ----------
  // El backend crea la boleta, calcula el total y descuenta el stock; aquí solo se envía qué se compra.
  const crearPedido = async (direccion) => {
    if (lineas.length === 0) return { ok: false, error: 'Tu carrito está vacío.' }
    const r = await intentar(() => boletasApi.crear({ direccion: direccion.trim(), lineas }))
    if (!r.ok) return r
    setCarrito([])
    await recargarProductos()
    return { ok: true, pedido: r.dato }
  }

  // ---------- Administración (el backend solo lo permite al rol admin) ----------
  const guardarProducto = async (datos) => {
    const r = await intentar(() => (datos.id ? productosApi.actualizar(datos.id, datos) : productosApi.crear(datos)))
    if (r.ok) await recargarProductos()
    return r
  }

  const eliminarProducto = async (id) => {
    const r = await intentar(() => productosApi.eliminar(id))
    if (r.ok) await recargarProductos()
    return r
  }

  const alternarActivo = async (id) => {
    const p = productos.find((x) => x.id === id)
    if (!p) return { ok: false, error: 'Producto no encontrado.' }
    const r = await intentar(() => productosApi.actualizar(id, { ...productoParaApi(p), activo: !p.activo }))
    if (r.ok) await recargarProductos()
    return r
  }

  return (
    <Ctx.Provider
      value={{
        productos, categorias, cargando, errorCarga, recargarProductos,
        lineas, unidades, subtotal,
        agregar, restar, quitar, crearPedido,
        guardarProducto, eliminarProducto, alternarActivo,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
