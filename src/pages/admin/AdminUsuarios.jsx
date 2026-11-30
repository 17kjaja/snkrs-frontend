import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { usuariosApi } from '../../api/servicios'
import { intentar } from '../../api/cliente'
import useCarga from '../../hooks/useCarga'
import { formatoFecha } from '../../lib/datos'

export default function AdminUsuarios() {
  const { usuario } = useAuth()
  const { avisar } = useToast()
  const { datos, cargando, error, recargar } = useCarga(() => usuariosApi.listar(), [])
  const usuarios = datos || []
  const [confirmando, setConfirmando] = useState(null)

  const rol = async (u, nuevo) => {
    const r = await intentar(() => usuariosApi.cambiarRol(u.id, nuevo))
    avisar(r.ok ? `${u.nombre} ahora es ${nuevo}.` : r.error, r.ok ? 'ok' : 'error')
    recargar()
  }

  const borrar = async (u) => {
    const r = await intentar(() => usuariosApi.eliminar(u.id))
    setConfirmando(null)
    avisar(r.ok ? `Se eliminó la cuenta de ${u.nombre}.` : r.error, r.ok ? 'ok' : 'error')
    if (r.ok) recargar()
  }

  return (
    <>
      <h1 className="titulo-pagina">Usuarios</h1>
      {cargando ? (
        <div className="vacio"><p>Cargando usuarios…</p></div>
      ) : error ? (
        <div className="vacio">
          <p role="alert">{error}</p>
          <button type="button" className="boton boton-oscuro" onClick={recargar}>Reintentar</button>
        </div>
      ) : (
        <div className="tabla-scroll">
          <table className="tabla">
            <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Registro</th><th><span className="solo-lectores">Acciones</span></th></tr></thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.nombre}</strong>{u.id === usuario.id && <small className="bloque">Tú</small>}</td>
                  <td>{u.email}</td>
                  <td>
                    <select className="select-estado" value={u.rol} onChange={(e) => rol(u, e.target.value)} aria-label={`Rol de ${u.nombre}`}>
                      <option value="cliente">cliente</option>
                      <option value="vendedor">vendedor</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>{u.creado ? formatoFecha(u.creado) : '-'}</td>
                  <td className="acciones">
                    {u.id === usuario.id ? null : confirmando === u.id ? (
                      <>
                        <span>¿Eliminar?</span>
                        <button type="button" className="enlace-peligro" onClick={() => borrar(u)}>Sí, eliminar</button>
                        <button type="button" className="enlace" onClick={() => setConfirmando(null)}>No</button>
                      </>
                    ) : (
                      <button type="button" className="enlace-peligro" onClick={() => setConfirmando(u.id)}>Eliminar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
