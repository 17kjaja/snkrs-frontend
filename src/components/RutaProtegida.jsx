import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { destinoInicial } from '../lib/permisos'

// Restringe una pantalla según la sesión y el rol.
// - sin props: basta con haber iniciado sesión
// - soloAdmin: solo el rol administrador
// - permiso: cualquier rol que tenga ese permiso (ver src/lib/permisos.js)
export default function RutaProtegida({ children, soloAdmin = false, permiso }) {
  const { usuario, rol, esAdmin, puede, listo } = useAuth()
  const ubicacion = useLocation()

  if (!listo) return <div className="contenedor vacio">Cargando…</div>
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  if ((soloAdmin && !esAdmin) || (permiso && !puede(permiso))) {
    return (
      <div className="contenedor vacio">
        <h1>Sin acceso</h1>
        <p>{soloAdmin ? 'Esta sección es solo para administradores.' : 'Tu rol no tiene permiso para ver esta sección.'}</p>
        <Link className="boton boton-oscuro" to={destinoInicial(rol)}>Volver al inicio</Link>
      </div>
    )
  }
  return children
}
