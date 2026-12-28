# Trabajar en equipo con la Sala de Edición

Con el modo equipo, varias personas trabajan sobre los mismos clientes. Cada una tiene la Sala en su PC y edita con su propio Claude Code, pero todos ven el mismo panel: marcas, cola, guiones, reglas, estilos y revisiones.

## Cómo funciona

- **Datos de la Sala** (marcas, cola, guiones, reglas, estilos, voces, avatares y espacios): se guardan en un proyecto gratis de **Supabase** del equipo. Cada Sala se sincroniza cada 4 segundos.
- **Videos, crudos y entregas:** van en una **carpeta compartida de Google Drive**, que cada PC ve con Google Drive para escritorio.
- **Rutas:** lo que está dentro de la carpeta del equipo se guarda como `{EQUIPO}/...` y cada PC lo arma con su propia ruta. No importa que en una PC sea `G:/Mi unidad/SALA EQUIPO` y en otra `H:/Mi unidad/SALA EQUIPO`.
- **Si dos personas cambian lo mismo a la vez:** queda el cambio que llegó primero. El otro se guarda en `datos/respaldos/conflictos/` y la sección Equipo muestra el aviso.
- **Lo que no se comparte:** las carpetas de trabajo y música de cada PC, los programas, la sesión y las miniaturas.
- **Cuentas de IA:** cada uno conecta en su Claude las cuentas que use (ElevenLabs, HeyGen, Magnific, Higgsfield). Pueden ser las mismas del dueño o las de cada uno.

## Dueño del equipo (una sola vez)

1. **Crear el proyecto de Supabase.** Entrá a supabase.com, creá una cuenta gratis y un proyecto nuevo (cualquier nombre y región).
2. **Crear las tablas.** En el proyecto: **SQL Editor → New query**, pegá todo el archivo [supabase-equipo.sql](supabase-equipo.sql) y tocá **Run**.
3. **Copiar los datos de conexión.** En **Project Settings → API Keys**: la URL del proyecto (`https://xxxx.supabase.co`) y la clave **publishable** (`sb_publishable_...`). Esa clave es pública por diseño: los permisos los ponen las tablas.
4. **Crear la carpeta compartida.** En Google Drive, una carpeta (por ejemplo `SALA EQUIPO`) para el material de los clientes que trabajan juntos.
5. En la Sala → **Equipo**:
   1. Pegá la URL y la clave → **Conectar**.
   2. **Crear cuenta** con tu correo y contraseña (llega un mail para confirmarla) y después **Entrar**.
   3. **Crear el equipo** con tu nombre.
   4. **Unir esta Sala**, con la carpeta del equipo tal como se ve en tu PC (por ejemplo `G:/Mi unidad/SALA EQUIPO`). Como el equipo está vacío, tus datos pasan a ser los del equipo.
6. **Invitar:** en la misma sección, el correo y el nombre de cada colaborador. La Sala te muestra la URL y la clave para pasárselas.
7. **Compartir la carpeta de Drive** con el correo de cada colaborador, como **Editor**.

## Colaborador

1. Instalar la Sala y sus programas siguiendo [instalacion.md](instalacion.md).
2. Instalar **Google Drive para escritorio** y entrar con el correo invitado. En drive.google.com → **Compartidos conmigo** → la carpeta del equipo → clic derecho → **Organizar → Agregar acceso directo** → **Mi unidad**.
3. En la bienvenida de la Sala, como carpeta de trabajo, elegí la carpeta del equipo (por ejemplo `G:/Mi unidad/SALA EQUIPO`).
4. Sala → **Equipo**:
   1. Pegá la URL y la clave que te pasó el dueño → **Conectar**.
   2. **Crear cuenta** con el correo invitado, confirmá el mail y después **Entrar**.
   3. **Unir esta Sala** al equipo que aparece, con la carpeta del equipo de tu PC. Si tu Sala ya tenía datos, se reemplazan por los del equipo (los tuyos quedan en `datos/respaldos/conflictos`).
5. Conectá en tu Claude las cuentas de IA ([conectores.md](conectores.md)).

## Para no pisarse

- Un pedido de la cola lo toma una sola persona: el que lo procesa lo pasa a «en proceso» y los demás lo ven al instante. Antes de tocar «Procesar cola», fijate que nadie más lo esté haciendo.
- Los estilos nuevos que arme alguien aparecen en la Sala de todos.
