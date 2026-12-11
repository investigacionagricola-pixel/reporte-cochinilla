/**
 * Base de datos de reportes de sospecha de cochinilla blanca – Ingenio Madre Tierra
 * Pegar en: Hoja de cálculo de Google → Extensiones → Apps Script.
 * Implementar → Nueva implementación → Aplicación web → Ejecutar como: Yo · Acceso: Cualquier usuario.
 * Copiar la URL que termina en /exec y enviarla para conectarla al formulario.
 */
const HOJA = 'Reportes';
const CARPETA_FOTOS = 'Reportes cochinilla – fotos';
// Aviso por correo de cada reporte nuevo: va a la cuenta dueña de esta hoja.
// Para avisar también a otras personas, agregue sus correos aquí, por ejemplo ['supervisor@empresa.com'].
const CORREOS_EXTRA = [];
// Aviso por WhatsApp (CallMeBot, gratuito, solo al número que lo activó).
// Pegue aquí la APIKEY que CallMeBot le responde por WhatsApp. Vacío = sin aviso por WhatsApp.
const CALLMEBOT_TELEFONO = '+50251235320';
const CALLMEBOT_APIKEY = '';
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

    let fotoUrl = '', blob = null;
    if (d.foto) {
      const it = DriveApp.getFoldersByName(CARPETA_FOTOS);
      const carpeta = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_FOTOS);
      blob = Utilities.newBlob(Utilities.base64Decode(d.foto), 'image/jpeg', d.archivo || (d.id + '.jpg'));
      fotoUrl = carpeta.createFile(blob).getUrl();
    }
    const mapa = (d.lat != null && d.lon != null) ? 'https://maps.google.com/?q=' + d.lat + ',' + d.lon : '';
    sh.appendRow([d.id, d.fecha, new Date(), d.nombre || '', d.finca || '',
                  d.lat != null ? d.lat : '', d.lon != null ? d.lon : '', d.acc != null ? d.acc : '',
                  mapa, fotoUrl, 'Sospecha – pendiente de confirmación']);
    try { avisar(d, mapa, fotoUrl, blob, ss.getUrl()); } catch (err) { console.error('Aviso por correo: ' + err); }
    try { avisarWhatsApp(d, mapa, fotoUrl, ss.getUrl()); } catch (err) { console.error('Aviso por WhatsApp: ' + err); }
    return json({ ok: true, foto: fotoUrl });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function avisar(d, mapa, fotoUrl, blob, hojaUrl) {
  const para = [Session.getEffectiveUser().getEmail()].concat(CORREOS_EXTRA).filter(String).join(',');
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fila = (k, v) => '<tr><td style="padding:4px 10px 4px 0;color:#555">' + k + '</td><td style="padding:4px 0"><b>' + v + '</b></td></tr>';
  const html =
    '<div style="font-family:Arial,sans-serif;max-width:560px">' +
    '<div style="background:#173f24;color:#fff;padding:12px 16px;border-radius:8px 8px 0 0"><b>Reporte de sospecha: cochinilla blanca en caña</b><br>' +
    '<i>Heliococcus summervillei</i>, pendiente de confirmación por laboratorio</div>' +
    '<table style="margin:12px 0;font-size:14px">' +
    fila('Reporta', esc(d.nombre)) + fila('Fecha y hora', esc(d.fecha)) +
    fila('Finca / lote', esc(d.finca) || '—') +
    fila('Ubicación', d.lat != null ? esc(d.lat + ', ' + d.lon) + ' (±' + esc(d.acc) + ' m)' : 'no disponible') +
    '</table>' +
    (mapa ? '<p><a href="' + mapa + '">Ver ubicación en el mapa</a></p>' : '') +
    (blob ? '<p><img src="cid:foto" style="max-width:100%;border-radius:6px"></p>' : '') +
    (fotoUrl ? '<p><a href="' + fotoUrl + '">Foto en Drive</a> · ' : '<p>') + '<a href="' + hojaUrl + '">Registro completo</a></p></div>';
  const opciones = { to: para, subject: 'Reporte cochinilla: ' + (d.nombre || 'sin nombre') + ' · ' + (d.finca ? d.finca + ' · ' : '') + d.fecha, htmlBody: html };
  if (blob) opciones.inlineImages = { foto: blob };
  MailApp.sendEmail(opciones);
}

function avisarWhatsApp(d, mapa, fotoUrl, hojaUrl) {
  if (!CALLMEBOT_APIKEY) return;
  const t = ['*Reporte de sospecha: cochinilla blanca en caña*',
             '(_Heliococcus summervillei_, pendiente de confirmación)',
             'Reporta: ' + (d.nombre || '—'),
             'Finca / lote: ' + (d.finca || '—'),
             'Fecha y hora: ' + d.fecha,
             'Ubicación: ' + (mapa || 'no disponible'),
             'Foto: ' + (fotoUrl || '—'),
             'Registro: ' + hojaUrl].join('\n');
  const url = 'https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(CALLMEBOT_TELEFONO) +
              '&text=' + encodeURIComponent(t) + '&apikey=' + encodeURIComponent(CALLMEBOT_APIKEY);
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) console.error('CallMeBot ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
}

/** Para probar el aviso por WhatsApp desde el editor: seleccione esta función y toque Ejecutar. */
function probarWhatsApp() {
  avisarWhatsApp({ nombre: 'Prueba', finca: '', fecha: new Date().toLocaleString('es-GT') }, '', '', SpreadsheetApp.getActiveSpreadsheet().getUrl());
}

function doGet() { return json({ ok: true, servicio: 'Reportes cochinilla' }); }

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
