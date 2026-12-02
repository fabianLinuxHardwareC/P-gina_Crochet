namespace Proyecto_Tienda_API_Final.Dtos;

// Datos publicos de la cuenta.
public record UsuarioDto(
    int Id,
    string Nombre,
    string Apellido,
    string Correo,
    string Rol
);