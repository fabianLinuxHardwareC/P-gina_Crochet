using System.ComponentModel.DataAnnotations;

namespace Proyecto_Tienda_API_Final.Dtos;

public class ActualizarProductoDto
{
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(150)]
    public string Nombre { get; set; } = string.Empty;

    [Required(ErrorMessage = "La descripcion es obligatoria.")]
    [StringLength(500)]
    public string Descripcion { get; set; } = string.Empty;
     
    [Range(typeof(decimal), "0.01", "99999999.99",
        ParseLimitsInInvariantCulture = true,
        ErrorMessage = "El precio debe ser positivo y estar dentro del rango permitido.")]
    public decimal Precio { get; set; }

    [Required(ErrorMessage = "El stock es obligatorio.")]
    [Range(0, int.MaxValue,
        ErrorMessage = "El stock no puede ser negativo.")]
    public int? Stock { get; set; }

    [Required(ErrorMessage = "La imagen es obligatoria.")]
    [StringLength(1000)]
    public string Imagen { get; set; } = string.Empty;

    [Range(1, int.MaxValue,
        ErrorMessage = "Debe seleccionar una categoria valida.")]
    public int CategoriaId { get; set; }
}