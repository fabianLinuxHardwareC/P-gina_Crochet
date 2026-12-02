using System.ComponentModel.DataAnnotations;

namespace Proyecto_Tienda_API_Final.Dtos;

// Datos para registrar un cliente.
public class RegistrarUsuarioDto
{
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(100)]
    public string Nombre { get; set; } = string.Empty;

    [Required(ErrorMessage = "El apellido es obligatorio.")]
    [StringLength(100)]
    public string Apellido { get; set; } = string.Empty;

    [Required(ErrorMessage = "El correo es obligatorio.")]
    [EmailAddress(ErrorMessage = "El correo no es valido.")]
    [StringLength(150)]
    public string Correo { get; set; } = string.Empty;

    [Required(ErrorMessage = "La contrasena es obligatoria.")]
    public string Contrasena { get; set; } = string.Empty;

    [Required(ErrorMessage = "Debe confirmar la contrasena.")]
    [Compare(nameof(Contrasena),
        ErrorMessage = "Las contrasenas no coinciden.")]
    public string ConfirmarContrasena { get; set; } = string.Empty;
}