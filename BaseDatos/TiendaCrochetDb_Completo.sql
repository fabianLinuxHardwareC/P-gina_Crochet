-- CROCHET PARADISE - Proyecto academico sin fines comerciales
-- SQL Server. Ejecutar una vez en una base nueva o vacia.
-- No ejecutar si ya se crearon tablas o procedimientos.
-- Los 15 productos reservados y el administrador se agregaran despues.
-- Las pruebas revierten sus datos, pero pueden avanzar los IDENTITY.

-- 1. Crear base de datos
USE master;
GO

-- Crear la base si no existe
IF DB_ID(N'TiendaCrochetDb') IS NULL
    CREATE DATABASE TiendaCrochetDb;
GO

USE TiendaCrochetDb;
GO


-- Categorias de la tienda
CREATE TABLE dbo.Categorias
(
    Id INT IDENTITY(1,1) NOT NULL,
    Nombre NVARCHAR(100) NOT NULL,
    CONSTRAINT PK_Categorias PRIMARY KEY (Id),
    CONSTRAINT UQ_Categorias_Nombre UNIQUE (Nombre),
    CONSTRAINT CK_Categorias_Nombre CHECK (LEN(LTRIM(RTRIM(Nombre))) > 0)
);
GO

-- Productos e inventario
CREATE TABLE dbo.Productos
(
    Id INT IDENTITY(1,1) NOT NULL,
    Nombre NVARCHAR(150) NOT NULL,
    Descripcion NVARCHAR(500) NOT NULL,
    Precio DECIMAL(10,2) NOT NULL,
    Stock INT NOT NULL,
    Imagen NVARCHAR(1000) NOT NULL,
    CategoriaId INT NOT NULL,
    CONSTRAINT PK_Productos PRIMARY KEY (Id),
    CONSTRAINT CK_Productos_Nombre CHECK (LEN(LTRIM(RTRIM(Nombre))) > 0),
    CONSTRAINT CK_Productos_Descripcion CHECK (LEN(LTRIM(RTRIM(Descripcion))) > 0),
    CONSTRAINT CK_Productos_Imagen CHECK (LEN(LTRIM(RTRIM(Imagen))) > 0),
    CONSTRAINT CK_Productos_Precio CHECK (Precio > 0),
    CONSTRAINT CK_Productos_Stock CHECK (Stock >= 0),
    CONSTRAINT FK_Productos_Categorias FOREIGN KEY (CategoriaId)
        REFERENCES dbo.Categorias (Id)
);
GO

-- Clientes y administrador
CREATE TABLE dbo.Usuarios
(
    Id INT IDENTITY(1,1) NOT NULL,
    Nombre NVARCHAR(100) NOT NULL,
    Apellido NVARCHAR(100) NOT NULL,
    Correo NVARCHAR(150) NOT NULL,
    ContrasenaHash NVARCHAR(500) NOT NULL,
    Rol NVARCHAR(20) NOT NULL DEFAULT N'Cliente',
    CONSTRAINT PK_Usuarios PRIMARY KEY (Id),
    CONSTRAINT UQ_Usuarios_Correo UNIQUE (Correo),
    CONSTRAINT CK_Usuarios_Datos CHECK (
        LEN(LTRIM(RTRIM(Nombre))) > 0 AND
        LEN(LTRIM(RTRIM(Apellido))) > 0 AND
        LEN(LTRIM(RTRIM(Correo))) > 0 AND
        LEN(LTRIM(RTRIM(ContrasenaHash))) > 0),
    CONSTRAINT CK_Usuarios_Rol CHECK (Rol IN (N'Cliente', N'Administrador'))
);
GO

-- Solo se permite un administrador
CREATE UNIQUE INDEX UX_Usuarios_Administrador
ON dbo.Usuarios (Rol)
WHERE Rol = N'Administrador';
GO

-- Compras simuladas
CREATE TABLE dbo.Pedidos
(
    Id INT IDENTITY(1,1) NOT NULL,
    UsuarioId INT NOT NULL,
    Fecha DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    Total DECIMAL(12,2) NOT NULL,
    SolicitudId UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT PK_Pedidos PRIMARY KEY (Id),
    CONSTRAINT FK_Pedidos_Usuarios FOREIGN KEY (UsuarioId)
        REFERENCES dbo.Usuarios (Id),
    CONSTRAINT CK_Pedidos_Total CHECK (Total > 0),
    CONSTRAINT UQ_Pedidos_Solicitud UNIQUE (UsuarioId, SolicitudId)
);
GO

-- Articulos de cada pedido
CREATE TABLE dbo.DetallesPedido
(
    Id INT IDENTITY(1,1) NOT NULL,
    PedidoId INT NOT NULL,
    ProductoId INT NOT NULL,
    Cantidad INT NOT NULL,
    PrecioUnitario DECIMAL(10,2) NOT NULL,
    CONSTRAINT PK_DetallesPedido PRIMARY KEY (Id),
    CONSTRAINT FK_DetallesPedido_Pedidos FOREIGN KEY (PedidoId)
        REFERENCES dbo.Pedidos (Id),
    CONSTRAINT FK_DetallesPedido_Productos FOREIGN KEY (ProductoId)
        REFERENCES dbo.Productos (Id),
    CONSTRAINT CK_DetallesPedido_Cantidad CHECK (Cantidad > 0),
    CONSTRAINT CK_DetallesPedido_Precio CHECK (PrecioUnitario > 0),
    CONSTRAINT UQ_DetallesPedido_Producto UNIQUE (PedidoId, ProductoId)
);
GO

-- Indices para consultas y relaciones
CREATE INDEX IX_Productos_CategoriaId ON dbo.Productos (CategoriaId);
CREATE INDEX IX_DetallesPedido_ProductoId ON dbo.DetallesPedido (ProductoId);
GO



-- Consultar categorias
CREATE PROCEDURE dbo.sp_ConsultarCategorias
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, Nombre FROM dbo.Categorias ORDER BY Id;
END;
GO

-- Consultar todos los productos
CREATE PROCEDURE dbo.sp_ConsultarProductos
AS
BEGIN
    SET NOCOUNT ON;
    SELECT p.Id, p.Nombre, p.Descripcion, p.Precio, p.Stock,
           p.Imagen, p.CategoriaId, c.Nombre AS Categoria
    FROM dbo.Productos AS p
    INNER JOIN dbo.Categorias AS c ON p.CategoriaId = c.Id
    ORDER BY p.Id;
END;
GO

-- Consultar un producto
CREATE PROCEDURE dbo.sp_ConsultarProductoPorId
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT p.Id, p.Nombre, p.Descripcion, p.Precio, p.Stock,
           p.Imagen, p.CategoriaId, c.Nombre AS Categoria
    FROM dbo.Productos AS p
    INNER JOIN dbo.Categorias AS c ON p.CategoriaId = c.Id
    WHERE p.Id = @Id;
END;
GO

-- Registrar un producto
CREATE PROCEDURE dbo.sp_RegistrarProducto
    @Nombre NVARCHAR(150),
    @Descripcion NVARCHAR(500),
    @Precio DECIMAL(10,2),
    @Stock INT,
    @Imagen NVARCHAR(1000),
    @CategoriaId INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Productos (Nombre, Descripcion, Precio, Stock, Imagen, CategoriaId)
    VALUES (LTRIM(RTRIM(@Nombre)), @Descripcion, @Precio, @Stock, @Imagen, @CategoriaId);

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS Id;
END;
GO

-- Actualizar un producto
CREATE PROCEDURE dbo.sp_ActualizarProducto
    @Id INT,
    @Nombre NVARCHAR(150),
    @Descripcion NVARCHAR(500),
    @Precio DECIMAL(10,2),
    @Stock INT,
    @Imagen NVARCHAR(1000),
    @CategoriaId INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Productos
    SET Nombre = LTRIM(RTRIM(@Nombre)),
        Descripcion = @Descripcion,
        Precio = @Precio,
        Stock = @Stock,
        Imagen = @Imagen,
        CategoriaId = @CategoriaId
    WHERE Id = @Id;

    IF @@ROWCOUNT = 0
        THROW 50001, N'Producto no encontrado.', 1;
END;
GO

-- Eliminar solo productos sin historial
CREATE PROCEDURE dbo.sp_EliminarProducto
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM dbo.DetallesPedido WHERE ProductoId = @Id)
        THROW 50002, N'El producto tiene pedidos asociados.', 1;

    DELETE FROM dbo.Productos WHERE Id = @Id;

    IF @@ROWCOUNT = 0
        THROW 50001, N'Producto no encontrado.', 1;
END;
GO

-- Registrar solamente clientes
CREATE PROCEDURE dbo.sp_RegistrarUsuario
    @Nombre NVARCHAR(100),
    @Apellido NVARCHAR(100),
    @Correo NVARCHAR(150),
    @ContrasenaHash NVARCHAR(500)
AS
BEGIN
    SET NOCOUNT ON;
    SET @Correo = LOWER(LTRIM(RTRIM(@Correo)));

    IF EXISTS (SELECT 1 FROM dbo.Usuarios WHERE Correo = @Correo)
        THROW 50003, N'El correo ya esta registrado.', 1;

    INSERT INTO dbo.Usuarios (Nombre, Apellido, Correo, ContrasenaHash, Rol)
    VALUES (LTRIM(RTRIM(@Nombre)), LTRIM(RTRIM(@Apellido)),
            @Correo, @ContrasenaHash, N'Cliente');

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS Id;
END;
GO

-- Consulta interna para iniciar sesion
CREATE PROCEDURE dbo.sp_ConsultarUsuarioPorCorreo
    @Correo NVARCHAR(150)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, Nombre, Apellido, Correo, ContrasenaHash, Rol
    FROM dbo.Usuarios
    WHERE Correo = LOWER(LTRIM(RTRIM(@Correo)));
END;
GO

-- Consultar usuario sin devolver el hash
CREATE PROCEDURE dbo.sp_ConsultarUsuarioPorId
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, Nombre, Apellido, Correo, Rol
    FROM dbo.Usuarios WHERE Id = @Id;
END;
GO

-- Lista de articulos recibida desde C#
CREATE TYPE dbo.ArticulosPedido AS TABLE
(
    ProductoId INT NOT NULL PRIMARY KEY,
    Cantidad INT NOT NULL,
    PrecioEsperado DECIMAL(10,2) NOT NULL,
    StockEsperado INT NOT NULL
);
GO

-- Registrar el pedido completo
CREATE PROCEDURE dbo.sp_RegistrarPedido
    @UsuarioId INT,
    @SolicitudId UNIQUEIDENTIFIER,
    @Articulos dbo.ArticulosPedido READONLY
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @SolicitudId IS NULL OR NOT EXISTS (SELECT 1 FROM @Articulos)
        THROW 50005, N'El pedido no contiene datos validos.', 1;

    IF EXISTS (SELECT 1 FROM @Articulos
               WHERE Cantidad <= 0 OR PrecioEsperado <= 0 OR StockEsperado < 0)
        THROW 50005, N'Los articulos del pedido no son validos.', 1;

    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM dbo.Usuarios
                       WHERE Id = @UsuarioId AND Rol = N'Cliente')
            THROW 50006, N'Solo un cliente puede registrar pedidos.', 1;

        -- Evitar un pedido repetido
        IF EXISTS (SELECT 1 FROM dbo.Pedidos WITH (UPDLOCK, HOLDLOCK)
                   WHERE UsuarioId = @UsuarioId AND SolicitudId = @SolicitudId)
            THROW 50008, N'Esta solicitud ya fue registrada.', 1;

        DECLARE @Total DECIMAL(12,2);
        DECLARE @Coincidencias INT;
        DECLARE @PedidoId INT;

        -- Bloquear productos mientras se valida la compra
        SELECT @Total = SUM(p.Precio * a.Cantidad),
               @Coincidencias = COUNT(*)
        FROM dbo.Productos AS p WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN @Articulos AS a ON p.Id = a.ProductoId
        WHERE p.Stock >= a.Cantidad
          AND p.Precio = a.PrecioEsperado
          AND p.Stock = a.StockEsperado;

        IF @Coincidencias <> (SELECT COUNT(*) FROM @Articulos)
            THROW 50007, N'El producto, precio o stock cambio. Revise el carrito.', 1;

        -- Guardar encabezado y detalles
        INSERT INTO dbo.Pedidos (UsuarioId, Total, SolicitudId)
        VALUES (@UsuarioId, @Total, @SolicitudId);

        SET @PedidoId = CAST(SCOPE_IDENTITY() AS INT);

        INSERT INTO dbo.DetallesPedido (PedidoId, ProductoId, Cantidad, PrecioUnitario)
        SELECT @PedidoId, p.Id, a.Cantidad, p.Precio
        FROM dbo.Productos AS p
        INNER JOIN @Articulos AS a ON p.Id = a.ProductoId;

        -- Descontar las unidades compradas
        UPDATE p
        SET Stock = p.Stock - a.Cantidad
        FROM dbo.Productos AS p
        INNER JOIN @Articulos AS a ON p.Id = a.ProductoId;

        COMMIT TRANSACTION;

        SELECT @PedidoId AS Id, @Total AS Total;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- Consultar pedidos para administracion
CREATE PROCEDURE dbo.sp_ConsultarPedidos
AS
BEGIN
    SET NOCOUNT ON;
    SELECT p.Id, p.UsuarioId, p.Fecha, p.Total,
           u.Nombre + N' ' + u.Apellido AS NombreCliente, u.Correo
    FROM dbo.Pedidos AS p
    INNER JOIN dbo.Usuarios AS u ON p.UsuarioId = u.Id
    ORDER BY p.Fecha DESC, p.Id DESC;
END;
GO

-- Consultar encabezado y articulos de un pedido
CREATE PROCEDURE dbo.sp_ConsultarDetallePedido
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM dbo.Pedidos WHERE Id = @Id)
        THROW 50004, N'Pedido no encontrado.', 1;

    SELECT p.Id, p.UsuarioId, p.Fecha, p.Total,
           u.Nombre + N' ' + u.Apellido AS NombreCliente, u.Correo
    FROM dbo.Pedidos AS p
    INNER JOIN dbo.Usuarios AS u ON p.UsuarioId = u.Id
    WHERE p.Id = @Id;

    SELECT d.Id, d.PedidoId, d.ProductoId, p.Nombre AS NombreProducto,
           d.Cantidad, d.PrecioUnitario,
           d.Cantidad * d.PrecioUnitario AS Subtotal
    FROM dbo.DetallesPedido AS d
    INNER JOIN dbo.Productos AS p ON d.ProductoId = p.Id
    WHERE d.PedidoId = @Id
    ORDER BY d.Id;
END;
GO

-- Configuracion inicial del administrador (no exponer en la API)
CREATE PROCEDURE dbo.sp_CrearAdministrador
    @Nombre NVARCHAR(100),
    @Apellido NVARCHAR(100),
    @Correo NVARCHAR(150),
    @ContrasenaHash NVARCHAR(500)
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM dbo.Usuarios WHERE Rol = N'Administrador')
        THROW 50009, N'Ya existe un administrador.', 1;

    INSERT INTO dbo.Usuarios (Nombre, Apellido, Correo, ContrasenaHash, Rol)
    VALUES (LTRIM(RTRIM(@Nombre)), LTRIM(RTRIM(@Apellido)),
            LOWER(LTRIM(RTRIM(@Correo))), @ContrasenaHash, N'Administrador');

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS Id;
END;
GO



-- Ejecutar una sola vez en la base inicial
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    IF EXISTS (SELECT 1 FROM dbo.Categorias) OR EXISTS (SELECT 1 FROM dbo.Productos)
        THROW 50010, N'Los datos iniciales requieren tablas vacias.', 1;

    -- Insertar las cuatro categorias
    INSERT INTO dbo.Categorias (Nombre)
    VALUES
    (N'Productos artesanales'),
    (N'Hilos y lanas'),
    (N'Herramientas'),
    (N'Accesorios');

    -- Obtener los identificadores reales
    DECLARE @Artesanales INT = (SELECT Id FROM dbo.Categorias WHERE Nombre = N'Productos artesanales');
    DECLARE @Hilos INT = (SELECT Id FROM dbo.Categorias WHERE Nombre = N'Hilos y lanas');
    DECLARE @Herramientas INT = (SELECT Id FROM dbo.Categorias WHERE Nombre = N'Herramientas');
    DECLARE @Accesorios INT = (SELECT Id FROM dbo.Categorias WHERE Nombre = N'Accesorios');

    -- Insertar los 35 productos del JSON actual
    INSERT INTO dbo.Productos (Nombre, Descripcion, Precio, Stock, Imagen, CategoriaId)
    VALUES
    (N'Amigurumi Conejita Rosa', N'Muñeco tejido a crochet en tono pastel, ideal para regalo.', 18.50, 8, N'https://images.pexels.com/photos/4102835/pexels-photo-4102835.jpeg?auto=compress&cs=tinysrgb&w=640', @Artesanales),
    (N'Amigurumi Osito Menta', N'Osito tejido a mano con acabado suave y detalles bordados.', 19.99, 6, N'https://images.pexels.com/photos/4792086/pexels-photo-4792086.jpeg?auto=compress&cs=tinysrgb&w=640', @Artesanales),
    (N'Amigurumi Dinosaurio Lavanda', N'Figura decorativa tejida a crochet para habitación infantil.', 21.00, 5, N'https://upload.wikimedia.org/wikipedia/commons/4/4b/Amigurumi_dinosaur.jpg', @Artesanales),
    (N'Bolso Crochet Beige', N'Bolso artesanal de uso diario con asas resistentes.', 24.75, 4, N'https://images.pexels.com/photos/7262477/pexels-photo-7262477.jpeg?auto=compress&cs=tinysrgb&w=640', @Artesanales),
    (N'Bolso Crochet Rosa Pastel', N'Bolso tejido a mano con estilo juvenil y delicado.', 26.50, 3, N'https://images.pexels.com/photos/2557038/pexels-photo-2557038.jpeg?auto=compress&cs=tinysrgb&w=640', @Artesanales),
    (N'Monedero Crochet Flor', N'Pequeño monedero tejido con diseño floral.', 9.50, 10, N'https://upload.wikimedia.org/wikipedia/commons/c/c0/Crochet_coin_purse.jpg', @Artesanales),
    (N'Portavasos Crochet Set x4', N'Juego de 4 portavasos tejidos a mano.', 11.25, 7, N'https://upload.wikimedia.org/wikipedia/commons/5/51/Coasterbox.jpg', @Artesanales),
    (N'Cesta Organizadora Crochet', N'Cesta decorativa para organizar accesorios o lanas.', 15.00, 5, N'https://upload.wikimedia.org/wikipedia/commons/d/db/Plarn_basket.jpg', @Artesanales),
    (N'Top Crochet Verano', N'Prenda tejida a crochet ligera y fresca.', 28.00, 2, N'https://upload.wikimedia.org/wikipedia/commons/0/09/Crocheted_top.jpg', @Artesanales),
    (N'Diadema Crochet Tulipan', N'Diadema artesanal con motivo de tulipán.', 7.80, 9, N'https://upload.wikimedia.org/wikipedia/commons/b/bd/Crochet_Hair_Accessories.jpg', @Artesanales),
    (N'Lana Acrílica Rosa Pastel', N'Ovillo de lana acrílica suave para proyectos de crochet.', 4.20, 20, N'https://images.pexels.com/photos/4792062/pexels-photo-4792062.jpeg?auto=compress&cs=tinysrgb&w=640', @Hilos),
    (N'Lana Acrílica Menta', N'Ovillo de lana acrílica color menta.', 4.20, 18, N'https://images.pexels.com/photos/1024694/pexels-photo-1024694.jpeg?auto=compress&cs=tinysrgb&w=640', @Hilos),
    (N'Lana Acrílica Lavanda', N'Ovillo de lana acrílica color lavanda.', 4.20, 16, N'https://images.pexels.com/photos/2767653/pexels-photo-2767653.jpeg?auto=compress&cs=tinysrgb&w=640', @Hilos),
    (N'Hilo de Algodón Crudo', N'Hilo de algodón para prendas y amigurumis.', 5.10, 12, N'https://images.pexels.com/photos/15819920/pexels-photo-15819920.jpeg?auto=compress&cs=tinysrgb&w=640', @Hilos),
    (N'Hilo de Algodón Coral', N'Hilo de algodón color coral, resistente y suave.', 5.10, 10, N'https://images.pexels.com/photos/7585275/pexels-photo-7585275.jpeg?auto=compress&cs=tinysrgb&w=640', @Hilos),
    (N'Pack Lanas Pastel x5', N'Set de 5 ovillos en tonos pastel surtidos.', 19.90, 6, N'https://images.pexels.com/photos/3942923/pexels-photo-3942923.jpeg?auto=compress&cs=tinysrgb&w=640', @Hilos),
    (N'Lana Multicolor Fantasía', N'Ovillo multicolor para proyectos decorativos.', 6.30, 8, N'https://images.pexels.com/photos/35155839/pexels-photo-35155839.jpeg?auto=compress&cs=tinysrgb&w=640', @Hilos),
    (N'Trapillo Suave Beige', N'Trapillo para cestas y bolsos tejidos.', 7.40, 7, N'https://candy-yarn.com/cdn/shop/files/TR31-22389-23815-trikolino-7-9mm-s-1.jpg?v=1770284895&width=1946', @Hilos),
    (N'Ganchillo Ergonómico 3.5 mm', N'Ganchillo con mango ergonómico para mayor comodidad.', 3.90, 14, N'https://upload.wikimedia.org/wikipedia/commons/2/26/Crochet_hooks.jpg', @Herramientas),
    (N'Ganchillo Ergonómico 4.0 mm', N'Ganchillo con mango ergonómico tamaño 4.0 mm.', 3.90, 14, N'https://images.pexels.com/photos/4792085/pexels-photo-4792085.jpeg?auto=compress&cs=tinysrgb&w=640', @Herramientas),
    (N'Ganchillo Ergonómico 5.0 mm', N'Ganchillo ergonómico para lana mediana.', 4.10, 13, N'https://upload.wikimedia.org/wikipedia/commons/b/b3/Pencil_Grip_Crochet_Hook.jpg', @Herramientas),
    (N'Set de Ganchillos x9', N'Juego de agujas de crochet de varios tamaños.', 16.50, 5, N'https://upload.wikimedia.org/wikipedia/commons/3/3a/Nice_many_colors_crochet_hooks.jpg', @Herramientas),
    (N'Tijera Pequeña de Costura', N'Tijera compacta ideal para remates y costura.', 5.60, 11, N'https://upload.wikimedia.org/wikipedia/commons/e/ec/Embroidery_scissors2022.jpg', @Herramientas),
    (N'Agujas Laneras x3', N'Agujas para coser y cerrar piezas tejidas.', 2.80, 18, N'https://upload.wikimedia.org/wikipedia/commons/2/2f/Tapestry-needles.jpg', @Herramientas),
    (N'Contador de Filas Manual', N'Accesorio para llevar control de vueltas y filas.', 6.25, 9, N'https://upload.wikimedia.org/wikipedia/commons/0/06/Hand_tally_and_knitting_row_counter_007.jpg', @Herramientas),
    (N'Regla Medidora para Ganchillos', N'Regla con medidor de agujas y muestras.', 4.70, 8, N'https://upload.wikimedia.org/wikipedia/commons/a/af/Hookgauge.jpg', @Herramientas),
    (N'Estuche para Ganchillos', N'Organizador textil para agujas y herramientas.', 8.90, 7, N'https://www.katia.com/files/art/7491/articulo-katia-100-you-zipper-crochet-hook-case-7491-a-c-02-katia-n.jpg', @Herramientas),
    (N'Marcadores de Punto x20', N'Marcadores de punto plásticos para crochet.', 3.75, 15, N'https://upload.wikimedia.org/wikipedia/commons/0/06/Crochetstitchmarkers.jpg', @Accesorios),
    (N'Marcadores de Punto Corazón x20', N'Marcadores con diseño de corazón en colores surtidos.', 4.20, 12, N'https://upload.wikimedia.org/wikipedia/commons/8/84/Crochet-stitch-markers.jpg', @Accesorios),
    (N'Ojos de Seguridad x50', N'Set de ojos de seguridad para amigurumis.', 5.80, 10, N'https://img.ltwebstatic.com/v4/j/spmp/2025/11/25/d4/17640623920cd8d0097e51edc73dc54363def19851_thumbnail_900x.webp', @Accesorios),
    (N'Relleno Siliconado 250 g', N'Relleno para muñecos y cojines tejidos.', 6.90, 9, N'https://upload.wikimedia.org/wikipedia/commons/2/27/Polyfill.jpg', @Accesorios),
    (N'Botones Decorativos x12', N'Botones decorativos para prendas y accesorios.', 3.60, 14, N'https://upload.wikimedia.org/wikipedia/commons/b/b2/Vintagesewingbuttons.jpg', @Accesorios),
    (N'Etiquetas Handmade x10', N'Etiquetas decorativas para productos terminados.', 4.50, 11, N'https://images.pexels.com/photos/7966930/pexels-photo-7966930.jpeg?auto=compress&cs=tinysrgb&w=640', @Accesorios),
    (N'Base de Bolso de Madera', N'Base rígida para bolsos tejidos a crochet.', 7.95, 6, N'https://www.cliths.com/cdn/shop/files/81iirBqMhnL._SL1500.jpg?v=1755506278', @Accesorios),
    (N'Anillos de Madera x6', N'Aros decorativos y funcionales para bolsos o sonajeros.', 4.85, 8, N'https://images.pexels.com/photos/27650512/pexels-photo-27650512.jpeg?auto=compress&cs=tinysrgb&w=640', @Accesorios);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

-- Los 15 productos reservados se agregaran desde la administracion.
-- El administrador se creara desde C# con un hash seguro.


-- 1. Consultar los datos iniciales
SELECT COUNT(*) AS TotalCategorias FROM dbo.Categorias;
SELECT COUNT(*) AS TotalProductos FROM dbo.Productos;
SELECT c.Nombre AS Categoria, COUNT(p.Id) AS Cantidad
FROM dbo.Categorias AS c
LEFT JOIN dbo.Productos AS p ON c.Id = p.CategoriaId
GROUP BY c.Id, c.Nombre
ORDER BY c.Id;

EXEC dbo.sp_ConsultarCategorias;
EXEC dbo.sp_ConsultarProductos;
GO

-- 2. Probar registro, edicion y eliminacion
-- ROLLBACK evita dejar datos de prueba.
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @CategoriaId INT = (SELECT MIN(Id) FROM dbo.Categorias);
    DECLARE @Nombre NVARCHAR(150) = N'Prueba ' + CONVERT(NVARCHAR(36), NEWID());
    DECLARE @ProductoId INT;

    EXEC dbo.sp_RegistrarProducto @Nombre, N'Prueba SQL', 5.00, 10,
         N'img/prueba.jpg', @CategoriaId;

    SELECT @ProductoId = Id FROM dbo.Productos WHERE Nombre = @Nombre;

    EXEC dbo.sp_ActualizarProducto @ProductoId, @Nombre, N'Prueba editada',
         6.00, 8, N'img/prueba.jpg', @CategoriaId;
    EXEC dbo.sp_ConsultarProductoPorId @ProductoId;
    EXEC dbo.sp_EliminarProducto @ProductoId;

    IF EXISTS (SELECT 1 FROM dbo.Productos WHERE Id = @ProductoId)
        THROW 50011, N'La eliminacion de prueba no se completo.', 1;

    ROLLBACK TRANSACTION;
    SELECT N'CRUD de productos: correcto' AS Resultado;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    SELECT ERROR_NUMBER() AS Codigo, ERROR_MESSAGE() AS Error;
END CATCH;
GO

-- 3. Comprobar que un precio negativo se rechaza
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @CategoriaId INT = (SELECT MIN(Id) FROM dbo.Categorias);
    EXEC dbo.sp_RegistrarProducto N'Prueba invalida', N'Prueba SQL',
         -5.00, 1, N'img/prueba.jpg', @CategoriaId;
    ROLLBACK TRANSACTION;
    SELECT N'FALLO: se acepto un precio negativo.' AS Resultado;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    SELECT CASE WHEN ERROR_NUMBER() = 547 THEN N'Correcto: precio rechazado.'
                ELSE N'Error inesperado.' END AS Resultado,
           ERROR_NUMBER() AS Codigo, ERROR_MESSAGE() AS Mensaje;
END CATCH;
GO

-- 4. Probar una compra sin guardar los datos de prueba
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @CategoriaId INT = (SELECT MIN(Id) FROM dbo.Categorias);
    DECLARE @Nombre NVARCHAR(150) = N'Prueba pedido ' + CONVERT(NVARCHAR(36), NEWID());
    DECLARE @Correo NVARCHAR(150) = CONVERT(NVARCHAR(36), NEWID()) + N'@example.invalid';
    DECLARE @SolicitudId UNIQUEIDENTIFIER = NEWID();
    DECLARE @ProductoId INT, @UsuarioId INT, @PedidoId INT;
    DECLARE @Articulos dbo.ArticulosPedido;

    -- Hash ficticio solo para una prueba SQL que se revierte
    EXEC dbo.sp_RegistrarUsuario N'Prueba', N'SQL', @Correo, N'HASH_FICTICIO_PRUEBA_SQL';
    SELECT @UsuarioId = Id FROM dbo.Usuarios WHERE Correo = @Correo;

    EXEC dbo.sp_RegistrarProducto @Nombre, N'Prueba SQL', 5.00, 10,
         N'img/prueba.jpg', @CategoriaId;
    SELECT @ProductoId = Id FROM dbo.Productos WHERE Nombre = @Nombre;

    INSERT INTO @Articulos (ProductoId, Cantidad, PrecioEsperado, StockEsperado)
    VALUES (@ProductoId, 2, 5.00, 10);

    EXEC dbo.sp_RegistrarPedido @UsuarioId, @SolicitudId, @Articulos;
    SELECT @PedidoId = Id FROM dbo.Pedidos
    WHERE UsuarioId = @UsuarioId AND SolicitudId = @SolicitudId;

    EXEC dbo.sp_ConsultarDetallePedido @PedidoId;
    SELECT Stock AS StockRestante FROM dbo.Productos WHERE Id = @ProductoId;

    IF NOT EXISTS (SELECT 1 FROM dbo.Pedidos WHERE Id = @PedidoId AND Total = 10.00)
        THROW 50011, N'Total de prueba incorrecto.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.Productos WHERE Id = @ProductoId AND Stock = 8)
        THROW 50011, N'Stock de prueba incorrecto.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.DetallesPedido
                   WHERE PedidoId = @PedidoId AND ProductoId = @ProductoId
                   AND Cantidad = 2 AND PrecioUnitario = 5.00)
        THROW 50011, N'Detalle de prueba incorrecto.', 1;

    ROLLBACK TRANSACTION;
    SELECT N'Pedido, detalle y stock: correctos; prueba revertida.' AS Resultado;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    SELECT ERROR_NUMBER() AS Codigo, ERROR_MESSAGE() AS Error;
END CATCH;
GO

-- 5. Comprobar que no se vende mas de lo disponible
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @CategoriaId INT = (SELECT MIN(Id) FROM dbo.Categorias);
    DECLARE @Nombre NVARCHAR(150) = N'Prueba stock ' + CONVERT(NVARCHAR(36), NEWID());
    DECLARE @Correo NVARCHAR(150) = CONVERT(NVARCHAR(36), NEWID()) + N'@example.invalid';
    DECLARE @SolicitudId UNIQUEIDENTIFIER = NEWID();
    DECLARE @ProductoId INT, @UsuarioId INT;
    DECLARE @Articulos dbo.ArticulosPedido;

    EXEC dbo.sp_RegistrarUsuario N'Prueba', N'SQL', @Correo, N'HASH_FICTICIO_PRUEBA_SQL';
    SELECT @UsuarioId = Id FROM dbo.Usuarios WHERE Correo = @Correo;
    EXEC dbo.sp_RegistrarProducto @Nombre, N'Prueba SQL', 5.00, 2,
         N'img/prueba.jpg', @CategoriaId;
    SELECT @ProductoId = Id FROM dbo.Productos WHERE Nombre = @Nombre;
    INSERT INTO @Articulos VALUES (@ProductoId, 3, 5.00, 2);

    EXEC dbo.sp_RegistrarPedido @UsuarioId, @SolicitudId, @Articulos;
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    SELECT N'FALLO: se acepto stock insuficiente.' AS Resultado;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    SELECT CASE WHEN ERROR_NUMBER() = 50007 THEN N'Correcto: compra rechazada.'
                ELSE N'Error inesperado.' END AS Resultado,
           ERROR_NUMBER() AS Codigo, ERROR_MESSAGE() AS Mensaje;
END CATCH;
GO

-- 6. Comprobar que las pruebas no dejaron registros
SELECT COUNT(*) AS TotalCategorias FROM dbo.Categorias;
SELECT COUNT(*) AS TotalProductos FROM dbo.Productos;
SELECT COUNT(*) AS TotalUsuarios FROM dbo.Usuarios;
SELECT COUNT(*) AS TotalPedidos FROM dbo.Pedidos;
SELECT COUNT(*) AS TotalDetalles FROM dbo.DetallesPedido;
GO
