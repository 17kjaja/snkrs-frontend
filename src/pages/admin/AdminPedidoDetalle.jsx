import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTienda } from '../../context/TiendaContext'
import { useToast } from '../../context/ToastContext'
import { boletasApi } from '../../api/servicios'
import { intentar } from '../../api/cliente'
import useCarga from '../../hooks/useCarga'
import { ESTADOS, formatoFecha, formatoPrecio } from '../../lib/datos'
import { claseEstado } from './ui'

export default function AdminPedidoDetalle() {
  const { id } = useParams()
  const { puede } = useAuth()
  const { recargarProductos } = useTienda()
  const { avisar } = useToast()
  const { datos: p, cargando, error, recargar } = useCarga(() => boletasApi.obtener(id), [id])

  const cambiar = async (estado) => {
    const r = await intentar(() => boletasApi.cambiarEstado(id, estado))
    if (!r.ok) return avisar(r.error, 'error')
    avisar(`${p.codigo} ahora está ${estado.toLowerCase()}.`)
    await recargar()
    if (estado === 'Cancelado') recargarProductos()
  }

  return (
    <>
      <Link to="/admin/pedidos" className="enlace volver">Volver a pedidos</Link>
      {cargando ? (
        <div className="vacio"><p>Cargando pedido…</p></div>
      ) : error || !p ? (
        <div className="vacio"><p role="alert">{error || 'No se encontró el pedido.'}</p></div>
      ) : (
        <>
          <h1 className="titulo-pagina">Pedido {p.codigo}</h1>
          <div className="panel">
            <dl className="ficha">
              <div><dt>Cliente</dt><dd>{p.usuarioNombre}{p.usuarioEmail && <small className="bloque">{p.usuarioEmail}</small>}</dd></div>
              <div><dt>Fecha</dt><dd>{formatoFecha(p.fecha)}</dd></div>
              <div><dt>Envío a</dt><dd>{p.direccion}</dd></div>
              <div>
                <dt>Estado</dt>
                <dd>
                  {puede('pedidos:editar') && p.estado !== 'Cancelado' ? (
                    <select className="select-estado" value={p.estado} onChange={(e) => cambiar(e.target.value)} aria-label="Estado del pedido">
                      {ESTADOS.map((e) => <option key={e}>{e}</option>)}
                    </select>
                  ) : (
                    <span className={`pastilla ${claseEstado(p.estado)}`}>{p.estado}</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
          <div className="tabla-scroll">
            <table className="tabla">
              <thead><tr><th>Producto</th><th>Talla (US)</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr></thead>
              <tbody>
                {p.items.map((i, k) => (
                  <tr key={k}>
                    <td><strong>{i.nombre}</strong>{i.marca && <small className="bloque">{i.marca}</small>}</td>
                    <td>{i.talla}</td><td>{i.cantidad}</td>
                    <td>{formatoPrecio(i.precio)}</td><td>{formatoPrecio(i.precio * i.cantidad)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan="4"><strong>Total</strong></td><td><strong>{formatoPrecio(p.total)}</strong></td></tr></tfoot>
            </table>
          </div>
        </>
      )}
    </>
  )
}
