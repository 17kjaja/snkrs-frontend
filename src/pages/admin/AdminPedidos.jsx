import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTienda } from '../../context/TiendaContext'
import { useToast } from '../../context/ToastContext'
import { boletasApi } from '../../api/servicios'
import { intentar } from '../../api/cliente'
import useCarga from '../../hooks/useCarga'
import { ESTADOS, formatoFecha, formatoPrecio } from '../../lib/datos'
import { claseEstado } from './ui'

export default function AdminPedidos() {
  const { puede } = useAuth()
  const { recargarProductos } = useTienda()
  const { avisar } = useToast()
  const { datos, cargando, error, recargar } = useCarga(() => boletasApi.listar(), [])
  const pedidos = datos || []
  const editable = puede('pedidos:editar')

  const cambiar = async (p, estado) => {
    const r = await intentar(() => boletasApi.cambiarEstado(p.id, estado))
    if (!r.ok) return avisar(r.error, 'error')
    avisar(estado === 'Cancelado' ? `${p.codigo} cancelado. El stock volvió a la tienda.` : `${p.codigo} ahora está ${estado.toLowerCase()}.`)
    await recargar()
    if (estado === 'Cancelado') recargarProductos()
  }

  return (
    <>
      <h1 className="titulo-pagina">Pedidos</h1>
      {cargando ? (
        <div className="vacio"><p>Cargando pedidos…</p></div>
      ) : error ? (
        <div className="vacio">
          <p role="alert">{error}</p>
          <button type="button" className="boton boton-oscuro" onClick={recargar}>Reintentar</button>
        </div>
      ) : pedidos.length === 0 ? (
        <div className="vacio"><p>Aún no hay pedidos. Aparecerán aquí cuando un cliente compre.</p></div>
      ) : (
        <div className="tabla-scroll">
          <table className="tabla">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Detalle</th><th>Total</th><th>Estado</th></tr></thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id}>
                  <td><Link className="enlace" to={`/admin/pedidos/${p.id}`}><strong>{p.codigo}</strong></Link><small className="bloque">{formatoFecha(p.fecha)}</small></td>
                  <td>{p.usuarioNombre}<small className="bloque">{p.direccion}</small></td>
                  <td>{p.items.map((i) => `${i.nombre} (${i.talla}) x${i.cantidad}`).join(', ')}</td>
                  <td>{formatoPrecio(p.total)}</td>
                  <td>
                    {!editable || p.estado === 'Cancelado' ? (
                      <span className={`pastilla ${claseEstado(p.estado)}`}>{p.estado}</span>
                    ) : (
                      <select className="select-estado" value={p.estado} onChange={(e) => cambiar(p, e.target.value)} aria-label={`Estado de ${p.codigo}`}>
                        {ESTADOS.map((e) => <option key={e}>{e}</option>)}
                      </select>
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
