namespace Proyecto_Tienda_API_Final.Services;

// Tipos de errores de productos.
public enum ErrorProducto
{
    NoEncontrado,
    CategoriaInexistente,
    ConPedidos
}

// Excepcion de negocio de productos.
public class ProductoException : Exception
{
    public ErrorProducto Codigo { get; }

    public ProductoException(
        ErrorProducto codigo,
        string mensaje,
        Exception excepcionOriginal)
        : base(mensaje, excepcionOriginal)
    {
        Codigo = codigo;
    }
}