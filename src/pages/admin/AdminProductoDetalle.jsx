import { Link, useParams } from 'react-router-dom'
import { useTienda } from '../../context/TiendaContext'
import ImagenProducto from '../../components/ImagenProducto'
import { formatoPrecio } from '../../lib/datos'

// Vista de solo lectura del producto (la usa el vendedor; el admin edita desde la lista).
export default function AdminProductoDetalle() {
  const { id } = useParams()
  const { productos, cargando } = useTienda()
  const p = productos.find((x) => String(x.id) === id)

  return (
    <>
      <Link to="/admin/productos" className="enlace volver">Volver a productos</Link>
      {cargando ? (
        <div className="vacio"><p>Cargando producto…</p></div>
      ) : !p ? (
        <div className="vacio"><p>No se encontró el producto.</p></div>
      ) : (
        <>
          <h1 className="titulo-pagina">{p.nombre}</h1>
          <div className="panel detalle-admin">
            <div className="vista-previa"><ImagenProducto producto={p} /></div>
            <dl className="ficha">
              <div><dt>Categoría</dt><dd>{p.marca}</dd></div>
              <div><dt>Precio</dt><dd>{formatoPrecio(p.precio)}</dd></div>
              <div><dt>Stock</dt><dd>{p.stock} pares</dd></div>
              <div><dt>Estado</dt><dd>{p.activo ? 'Visible en la tienda' : 'Oculto'}</dd></div>
              <div><dt>Tallas (US)</dt><dd>{p.tallas.join(', ')}</dd></div>
              <div><dt>Descripción</dt><dd>{p.descripcion || 'Sin descripción.'}</dd></div>
            </dl>
          </div>
        </>
      )}
    </>
  )
}
