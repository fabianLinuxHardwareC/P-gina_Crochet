using System.ComponentModel.DataAnnotations;
using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Proyecto_Tienda_API_Final.Data;
using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Services;

public class PedidoService : IPedidoService
{
    private readonly TiendaCrochetDbContext contexto;

    // Recibir el contexto.
    public PedidoService(TiendaCrochetDbContext contexto)
    {
        this.contexto = contexto;
    }

    // Registrar una compra.
    public async Task<PedidoRegistradoDto> RegistrarPedidoAsync(
        int usuarioId, RegistrarPedidoDto dto)
    {
        Validator.ValidateObject(
            dto, new ValidationContext(dto), true);

        // Preparar la tabla de articulos.
        using var tabla = new DataTable();

        tabla.Columns.Add("ProductoId", typeof(int));
        tabla.Columns.Add("Cantidad", typeof(int));
        tabla.Columns.Add("PrecioEsperado", typeof(decimal));
        tabla.Columns.Add("StockEsperado", typeof(int));

        foreach (var articulo in dto.Articulos)
        {
            Validator.ValidateObject(
                articulo, new ValidationContext(articulo), true);

            tabla.Rows.Add(
                articulo.ProductoId,
                articulo.Cantidad,
                articulo.PrecioEsperado,
                articulo.StockEsperado!.Value);
        }

        // Preparar los parametros SQL.
        var parametroUsuario = new SqlParameter(
            "@UsuarioId", SqlDbType.Int)
        {
            Value = usuarioId
        };

        var parametroSolicitud = new SqlParameter(
            "@SolicitudId", SqlDbType.UniqueIdentifier)
        {
            Value = dto.SolicitudId
        };

        var parametroArticulos = new SqlParameter(
            "@Articulos", SqlDbType.Structured)
        {
            TypeName = "dbo.ArticulosPedido",
            Value = tabla
        };

        try
        {
            var resultado = await contexto.Database
                .SqlQueryRaw<PedidoRegistradoDto>(
                    @"EXEC dbo.sp_RegistrarPedido
                        @UsuarioId,
                        @SolicitudId,
                        @Articulos",
                    parametroUsuario,
                    parametroSolicitud,
                    parametroArticulos)
                .ToListAsync();

            return resultado.Single();
        }
        catch (SqlException ex) when (ex.Number == 50005)
        {
            throw new PedidoException(
                ErrorPedido.DatosInvalidos,
                "Los datos del pedido no son validos.",
                ex);
        }
        catch (SqlException ex) when (ex.Number == 50006)
        {
            throw new PedidoException(
                ErrorPedido.UsuarioNoPermitido,
                "Solo un cliente puede registrar pedidos.",
                ex);
        }
        catch (SqlException ex) when (ex.Number == 50007)
        {
            throw new PedidoException(
                ErrorPedido.CarritoDesactualizado,
                "El producto, precio o stock cambio. Revise el carrito.",
                ex);
        }
        catch (SqlException ex) when (ex.Number == 50008)
        {
            throw new PedidoException(
                ErrorPedido.SolicitudDuplicada,
                "Esta solicitud ya fue registrada.",
                ex);
        }
    }

    // Consultar todos los pedidos.
    public async Task<List<PedidoDto>> ConsultarPedidosAsync()
    {
        return await contexto.Database
            .SqlQuery<PedidoDto>($"EXEC dbo.sp_ConsultarPedidos")
            .ToListAsync();
    }

    // Consultar un pedido con sus detalles.
    public async Task<PedidoConDetallesDto>
        ConsultarDetallePedidoAsync(int id)
    {
        var conexion = contexto.Database.GetDbConnection();

        bool abrirConexion =
            conexion.State != ConnectionState.Open;

        if (abrirConexion)
        {
            await contexto.Database.OpenConnectionAsync();
        }

        try
        {
            await using var comando = conexion.CreateCommand();

            comando.CommandText = "dbo.sp_ConsultarDetallePedido";
            comando.CommandType = CommandType.StoredProcedure;

            comando.Transaction = contexto.Database
                .CurrentTransaction?.GetDbTransaction();

            comando.Parameters.Add(
                new SqlParameter("@Id", SqlDbType.Int)
                {
                    Value = id
                });

            await using var lector =
                await comando.ExecuteReaderAsync();

            // Leer el encabezado del pedido.
            if (!await lector.ReadAsync())
            {
                throw new InvalidOperationException(
                    "No se recibio el encabezado del pedido.");
            }

            var pedido = new PedidoDto(
                lector.GetInt32(0),
                lector.GetInt32(1),
                lector.GetDateTime(2),
                lector.GetDecimal(3),
                lector.GetString(4),
                lector.GetString(5)
            );

            var detalles = new List<DetallePedidoDto>();

            // Leer los articulos del pedido.
            if (!await lector.NextResultAsync())
            {
                throw new InvalidOperationException(
                    "No se recibieron los detalles del pedido.");
            }

            while (await lector.ReadAsync())
            {
                detalles.Add(new DetallePedidoDto(
                    lector.GetInt32(0),
                    lector.GetInt32(1),
                    lector.GetInt32(2),
                    lector.GetString(3),
                    lector.GetInt32(4),
                    lector.GetDecimal(5),
                    lector.GetDecimal(6)
                ));
            }

            return new PedidoConDetallesDto(
                pedido, detalles);
        }
        catch (SqlException ex) when (ex.Number == 50004)
        {
            throw new PedidoException(
                ErrorPedido.NoEncontrado,
                "Pedido no encontrado.",
                ex);
        }
        finally
        {
            if (abrirConexion)
            {
                await contexto.Database.CloseConnectionAsync();
            }
        }
    }
}