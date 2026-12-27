# Conectar tus herramientas a Claude

La Sala no guarda claves ni contraseñas. Claude usa cada herramienta con **tu** cuenta, a través de sus conectores.

Dónde se agregan: en https://claude.ai → **Configuración → Conectores** (o en la app de Claude de escritorio, en el mismo lugar). Los conectores que agregues ahí también los usa Claude Code.

| Herramienta | Para qué la usa la Sala | Cómo se conecta |
|---|---|---|
| **ElevenLabs** | Voz en off | Buscá «ElevenLabs» en el directorio de conectores. Si querés también imágenes y video de ElevenLabs, agregá el conector completo como personalizado: `https://api.elevenlabs.io/v1/mcp` |
| **HeyGen** | Avatar que habla | Buscá «HeyGen» en el directorio de conectores |
| **Magnific (Freepik)** | Imágenes para los recursos de cada pieza | Buscá «Magnific» o «Freepik» en el directorio de conectores |
| **Meshy** | Imágenes y objetos 3D (respaldo de Magnific) | Conector personalizado: `https://mcp.meshy.ai/mcp` |
| **Google Drive** | Bajar stock de marcas que está en Drive | Buscá «Google Drive» en el directorio de conectores |

Todos son opcionales: usá solo los de las herramientas que tengas. En la Sala, **Conexiones** te muestra cuáles están conectados.

## Después de conectar

- Abrí Claude Code en la carpeta de la Sala y pedile **«actualizá avatares y voces»**: trae tus avatares de HeyGen y tus voces de ElevenLabs a las listas de la Sala.
- En **Marcas → Preferencias** elegí la voz y el avatar de cada marca.

## Créditos

Cada generación gasta créditos de tu cuenta. La Sala le indica a Claude que haga primero **una** pieza y la deje en «Para revisar» antes de generar el resto.
