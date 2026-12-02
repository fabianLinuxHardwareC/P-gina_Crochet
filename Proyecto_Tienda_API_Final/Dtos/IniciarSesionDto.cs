using System.ComponentModel.DataAnnotations;

namespace Proyecto_Tienda_API_Final.Dtos;

// Datos para iniciar sesion.
public class IniciarSesionDto
{
    [Required(ErrorMessage = "El correo es obligatorio.")]
    [EmailAddress(ErrorMessage = "El correo no es valido.")]
    [StringLength(150)]
    public string Correo { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contrasena es obligatoria.")]
    public string Contrasena { get; set; } = string.Empty;
}