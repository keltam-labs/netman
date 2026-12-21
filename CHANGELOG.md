# Registro de cambios

Lo que cambia en netman para quien lo usa, por versión. El formato es el de
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), y las versiones
siguen el [versionado semántico](https://semver.org/lang/es/). La política
de compatibilidad y los pasos para actualizar están en
[Versiones](README.md#versiones).

## [Sin publicar]

## [0.1.0] - 2026-12-21

Primera versión publicada como `github.com/keltam-labs/netman`.

### Agregado

- Generación de APIs REST en Go a partir de directivas sobre handlers, con
  inyección de dependencias de newman y validación de tagman.
- Binding tipado de parámetros y cuerpos JSON, respuestas Problem Details,
  guards y middlewares.
- Generación de OpenAPI 3.1 y de un cliente tipado para probar las rutas
  en memoria.
- `netman init` para crear proyectos, y `netman new` para crear features
  y piezas dentro de sus capas.
- `netman dev` con recarga al cambiar el código.
- Modo `-check` para CI, inspección del programa y diagnósticos en texto
  y JSON.
- Exposición de rutas como herramientas MCP y generación de comandos MCP
  propios con hooks de autenticación y autorización.
- Los diagnósticos enlazan a la guía pública y los errores internos remiten
  a la página de soporte.

### Cambiado

- Licencia nueva: netman es gratis, también para uso comercial dentro de tus
  productos, y su repositorio es público. No permite modificarlo ni ofrecerlo
  como un producto que en lo sustancial sea el mismo netman.

- **Incompatible**: el módulo pasa a `github.com/keltam-labs/netman` y la guía pública a
  `https://docs.keltam.com/netman/`.

- La guía pública tiene una portada para desarrollo con agentes, un inicio
  rápido y documentación bajo `/docs/`, con redirecciones y versiones Markdown.
  Los diagnósticos y los mensajes de soporte enlazan a las rutas nuevas.

- NT009 describe por su contenido el formato OpenAPI sin marca que netman reconoce.

### Arreglado

- `readonly`, `destructive`, `idempotent` y `openworld` en `//netman:tool` llegan
  a las anotaciones de la herramienta. Antes se ignoraban y el cliente recibía
  siempre los valores por defecto. Vuelve a generar con `go generate ./...`.
