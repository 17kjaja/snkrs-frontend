import { leer, guardar } from './almacen'

// La sesión se guarda como { token, usuario } para que sobreviva a las recargas de página.
export const K_SESION = 'snkrs_sesion'

export const leerSesionGuardada = () => leer(K_SESION, null)
export const guardarSesionEnAlmacen = (sesion) => guardar(K_SESION, sesion)
export const leerTokenGuardado = () => leerSesionGuardada()?.token || null
