# Administración

CMS compartido en http://localhost:3001. Login por cookie HttpOnly, perfil,
membresías y selección de portafolio verificada por la API. Owner/editor gestionan
proyectos, categorías y archivos; viewer consulta. Solo owner publica el perfil.

La exportación solo contiene el shell de acceso. Los datos privados no se
prerenderizan ni se incluyen en el bundle. La API verifica la sesión y membresía
en cada lectura; manipular el cliente no permite acceder a otro tenant.

Ver [autenticación](../../docs/authentication.md) y [CMS, almacenamiento y pruebas](../../docs/cms.md).
