namespace Proyecto_Tienda_API_Final.Dtos;

// Datos internos para verificar las credenciales.
internal sealed record UsuarioCredencialesDto(
    int Id,
    string Nombre,
    string Apellido,
    string Correo,
    string ContrasenaHash,
    string Rol
);