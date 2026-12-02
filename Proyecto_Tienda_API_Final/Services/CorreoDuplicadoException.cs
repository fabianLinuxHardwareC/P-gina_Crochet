namespace Proyecto_Tienda_API_Final.Services;

// Excepcion para correos registrados.
public class CorreoDuplicadoException : Exception
{
    public CorreoDuplicadoException(Exception excepcionOriginal)
        : base("El correo ya esta registrado.", excepcionOriginal)
    {
    }
}