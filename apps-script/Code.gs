/**
 * Base de datos de reportes de sospecha de cochinilla blanca – Ingenio Madre Tierra
 * Pegar en: Hoja de cálculo de Google → Extensiones → Apps Script.
 * Implementar → Nueva implementación → Aplicación web → Ejecutar como: Yo · Acceso: Cualquier usuario.
 * Copiar la URL que termina en /exec y enviarla para conectarla al formulario.
 */
const HOJA = 'Reportes';
const CARPETA_FOTOS = 'Reportes cochinilla – fotos';
const ENCABEZADOS = ['ID', 'Fecha y hora (celular)', 'Recibido', 'Nombre', 'Finca / lote',
                     'Latitud', 'Longitud', 'Precisión (m)', 'Mapa', 'Foto', 'Estado'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(HOJA);
    if (!sh) {
      sh = ss.insertSheet(HOJA);
      sh.appendRow(ENCABEZADOS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, ENCABEZADOS.length).setFontWeight('bold').setBackground('#173f24').setFontColor('#ffffff');
    }
    // Evita duplicados si el celular reintenta el envío
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat() : [];
    if (ids.indexOf(d.id) >= 0) return json({ ok: true, duplicado: true });

    let fotoUrl = '';
    if (d.foto) {
      const it = DriveApp.getFoldersByName(CARPETA_FOTOS);
      const carpeta = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_FOTOS);
      const blob = Utilities.newBlob(Utilities.base64Decode(d.foto), 'image/jpeg', d.archivo || (d.id + '.jpg'));
      fotoUrl = carpeta.createFile(blob).getUrl();
    }
    const mapa = (d.lat != null && d.lon != null) ? 'https://maps.google.com/?q=' + d.lat + ',' + d.lon : '';
    sh.appendRow([d.id, d.fecha, new Date(), d.nombre || '', d.finca || '',
                  d.lat != null ? d.lat : '', d.lon != null ? d.lon : '', d.acc != null ? d.acc : '',
                  mapa, fotoUrl, 'Sospecha – pendiente de confirmación']);
    return json({ ok: true, foto: fotoUrl });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return json({ ok: true, servicio: 'Reportes cochinilla' }); }

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
