import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/servicios'
import { configurarCliente } from '../api/cliente'
import { jwtExpirado, expiracionJwt } from '../lib/jwt'
import { puede as rolPuede } from '../lib/permisos'
import { K_SESION, guardarSesionEnAlmacen, leerSesionGuardada } from '../lib/sesion'
import { useToast } from './ToastContext'

const MARGEN_RENOVACION_MS = 60 * 1000
const MAX_TIMEOUT = 2 ** 31 - 1
const MSJ_EXPIRADA = 'Tu sesión expiró. Inicia sesión de nuevo.'

// Recupera la sesión guardada (así sigue activa al recargar la página). Si el token ya venció, se descarta.
function recuperarSesion() {
  const s = leerSesionGuardada()
  if (!s?.token || !s?.usuario || jwtExpirado(s.token)) {
    if (s) guardarSesionEnAlmacen(null)
    return null
  }
  return s
}

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const { avisar } = useToast()
  const [sesion, setSesion] = useState(recuperarSesion)
  const usuario = sesion?.usuario ?? null
  const rol = usuario?.rol ?? null

  const abrir = useCallback((s) => {
    guardarSesionEnAlmacen(s)
    setSesion(s)
  }, [])

  const cerrar = useCallback((mensaje) => {
    guardarSesionEnAlmacen(null)
    setSesion(null)
    if (mensaje) avisar(mensaje, 'error')
  }, [avisar])

  // Si el backend responde 401 (token vencido o inválido), se cierra la sesión.
  useEffect(() => { configurarCliente({ noAutorizado: () => cerrar(MSJ_EXPIRADA) }) }, [cerrar])

  // Mantiene sincronizadas varias pestañas: si en una se cierra la sesión, en las demás también.
  useEffect(() => {
    const alCambiar = (e) => { if (e.key === K_SESION) setSesion(recuperarSesion()) }
    window.addEventListener('storage', alCambiar)
    return () => window.removeEventListener('storage', alCambiar)
  }, [])

  // Renueva el token poco antes de que venza y cierra la sesión si llega a vencer.
  useEffect(() => {
    if (!sesion) return undefined
    const exp = expiracionJwt(sesion.token)
    if (!exp) return undefined
    const restante = exp - Date.now()
    if (restante <= 0) {
      cerrar(MSJ_EXPIRADA)
      return undefined
    }
    const renovar = setTimeout(async () => {
      try {
        abrir({ ...sesion, token: await authApi.renovar() })
      } catch {
        /* sin renovación disponible, la sesión termina cuando vence el token */
      }
    }, Math.min(Math.max(restante - MARGEN_RENOVACION_MS, 0), MAX_TIMEOUT))
    const vencer = setTimeout(() => { if (jwtExpirado(sesion.token)) cerrar(MSJ_EXPIRADA) }, Math.min(restante, MAX_TIMEOUT))
    return () => { clearTimeout(renovar); clearTimeout(vencer) }
  }, [sesion?.token]) // eslint-disable-line react-hooks/exhaustive-deps

  const ingresar = async (email, clave) => {
    try {
      const s = await authApi.login(email.trim().toLowerCase(), clave)
      abrir(s)
      return { ok: true, usuario: s.usuario }
    } catch (e) {
      return { ok: false, error: e.message }
    }
  }

  const registrar = async ({ nombre, email, clave }) => {
    try {
      const s = await authApi.registrar({ nombre: nombre.trim(), email: email.trim().toLowerCase(), clave })
      abrir(s)
      return { ok: true, usuario: s.usuario }
    } catch (e) {
      return { ok: false, error: e.message }
    }
  }

  const valor = useMemo(() => ({
    usuario,
    rol,
    esAdmin: rol === 'admin',
    esVendedor: rol === 'vendedor',
    esStaff: rol === 'admin' || rol === 'vendedor',
    listo: true,
    puede: (permiso) => rolPuede(rol, permiso),
    ingresar,
    registrar,
    salir: () => cerrar(),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [usuario, rol, cerrar])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
