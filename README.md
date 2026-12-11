# Reporte de sospecha de cochinilla blanca

Formulario móvil para el personal de campo de Ingenio Madre Tierra: toma una foto con la cámara del celular, registra la ubicación GPS y el nombre de quien reporta, marca la foto con esos datos, la con un solo botón GUARDAR la registra en Google Sheets + Drive, y la hoja envía un aviso inmediato por correo (con foto, datos y mapa) al Departamento de Investigación.

- Página: `index.html` (un solo archivo, sin dependencias). Publicada con GitHub Pages.
- Número de WhatsApp: constante `WHATSAPP` dentro de `index.html`.
- Registro: constante `SHEETS_URL` (URL `/exec` de la aplicación web de Apps Script). Vacía = no guarda registro.
- Si no hay señal, el reporte queda en el celular y se guarda solo la próxima vez que se abra la página con señal.

## Instalar el registro (Google Sheets)

1. Cree una hoja de cálculo nueva en Google Sheets (por ejemplo "Registro reportes cochinilla").
2. Menú **Extensiones → Apps Script**. Borre lo que aparece y pegue el contenido de `apps-script/Code.gs`. Guarde.
3. **Implementar → Nueva implementación**. Tipo: **Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**. Implementar.
4. Autorice el acceso (si Google avisa "app no verificada": Configuración avanzada → Ir a … → Permitir; es su propio script).
5. Copie la URL de la aplicación web (termina en `/exec`) y póngala en `SHEETS_URL` de `index.html`.

Cada reporte crea una fila en la hoja "Reportes" (ID, fecha, nombre, finca/lote, coordenadas, enlace al mapa, enlace a la foto, estado) y guarda la foto en la carpeta de Drive "Reportes cochinilla – fotos".

## Actualizar el código de la hoja

Pegue el nuevo `apps-script/Code.gs`, guarde y vaya a **Implementar → Gestionar implementaciones → ✏️ Editar → Versión: Nueva versión → Implementar**. La URL `/exec` no cambia. Si pide permisos nuevos (enviar correo), autorícelos.

## Aviso por WhatsApp (CallMeBot)

1. Desde el celular con el WhatsApp de la empresa, guarde el contacto **+34 644 45 70 57** y envíele: `I allow callmebot to send me messages`. Responde con su APIKEY (si no llega en 2 minutos, pruebe con +34 621 34 34 03 o espere 24 h).
2. En `Code.gs`, pegue la clave en `CALLMEBOT_APIKEY`, guarde, ejecute `probarWhatsApp` y publique una **Nueva versión**.

Servicio gratuito para uso personal: solo envía texto al número que lo activó (la foto va como enlace a Drive).
