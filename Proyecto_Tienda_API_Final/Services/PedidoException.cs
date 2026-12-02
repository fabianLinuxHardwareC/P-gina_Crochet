namespace Proyecto_Tienda_API_Final.Services;

// Errores de negocio de pedidos.
public enum ErrorPedido
{
    NoEncontrado,
    DatosInvalidos,
    UsuarioNoPermitido,
    CarritoDesactualizado,
    SolicitudDuplicada
}

// Excepcion personalizada de pedidos.
public class PedidoException : Exception
{
    public ErrorPedido Codigo { get; }

    public PedidoException(
        ErrorPedido codigo,
        string mensaje,
        Exception excepcionOriginal)
        : base(mensaje, excepcionOriginal)
    {
        Codigo = codigo;
    }
}