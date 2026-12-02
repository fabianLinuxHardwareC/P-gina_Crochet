using System.ComponentModel.DataAnnotations;

namespace Proyecto_Tienda_API_Final.Dtos;

// Datos para registrar una compra.
public class RegistrarPedidoDto : IValidatableObject
{
    public Guid SolicitudId { get; set; }

    [Required(ErrorMessage = "Los articulos son obligatorios.")]
    [MinLength(1,
        ErrorMessage = "El pedido debe contener al menos un articulo.")]
    public List<ArticuloPedidoDto> Articulos { get; set; } = new();

    // Validar la solicitud y los articulos.
    public IEnumerable<ValidationResult> Validate(
        ValidationContext validationContext)
    {
        if (SolicitudId == Guid.Empty)
        {
            yield return new ValidationResult(
                "La solicitud del pedido no es valida.",
                new[] { nameof(SolicitudId) });
        }

        if (Articulos == null)
        {
            yield break;
        }

        var productos = new HashSet<int>();

        foreach (var articulo in Articulos)
        {
            if (articulo == null)
            {
                yield return new ValidationResult(
                    "El pedido contiene un articulo no valido.",
                    new[] { nameof(Articulos) });

                continue;
            }

            if (!productos.Add(articulo.ProductoId))
            {
                yield return new ValidationResult(
                    "No se permiten productos repetidos en el pedido.",
                    new[] { nameof(Articulos) });
            }
        }
    }
}