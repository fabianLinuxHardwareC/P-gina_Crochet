using System.ComponentModel.DataAnnotations;

namespace Proyecto_Tienda_API_Final.Dtos;

// Articulo que el cliente desea comprar.
public class ArticuloPedidoDto : IValidatableObject
{
    [Range(1, int.MaxValue,
        ErrorMessage = "El producto no es valido.")]
    public int ProductoId { get; set; }

    [Range(1, int.MaxValue,
        ErrorMessage = "La cantidad debe ser mayor que cero.")]
    public int Cantidad { get; set; }

    [Range(typeof(decimal), "0.01", "99999999.99",
        ParseLimitsInInvariantCulture = true,
        ErrorMessage = "El precio no es valido.")]
    public decimal PrecioEsperado { get; set; }

    [Required(ErrorMessage = "El stock esperado es obligatorio.")]
    [Range(0, int.MaxValue,
        ErrorMessage = "El stock no puede ser negativo.")]
    public int? StockEsperado { get; set; }

    // Validar la precision del precio.
    public IEnumerable<ValidationResult> Validate(
        ValidationContext validationContext)
    {
        if (PrecioEsperado != decimal.Round(PrecioEsperado, 2))
        {
            yield return new ValidationResult(
                "El precio no puede tener mas de dos decimales.",
                new[] { nameof(PrecioEsperado) });
        }
    }
}