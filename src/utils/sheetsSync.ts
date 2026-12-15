import { type AplicacaoRecord, INSUMO_CONFIGS } from '../types';
import { fmtDateBR } from './calculations';

/**
 * Sends a single record to a user-configured Google Apps Script Web App URL,
 * which appends the row directly into the exact sheet tab in Google Sheets.
 */
export async function sendRecordToSheetsWebhook(
  webhookUrl: string,
  record: AplicacaoRecord
): Promise<{ ok: boolean; error?: string }> {
  if (!webhookUrl) return { ok: false, error: 'URL do Apps Script não configurada.' };

  const cfg = INSUMO_CONFIGS[record.insumo];
  const payload = {
    sheetName: cfg.sheetName,
    setor: record.setor,
    ha: record.ha,
    peso: record.peso,
    regua: record.regua,
    programado: record.programado,
    data: fmtDateBR(record.data),
    observacao: record.observacao || '',
  };

  try {
    // Google Apps Script Web Apps work reliably with text/plain + no-cors or standard POST
    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Erro ao conectar com a planilha.',
    };
  }
}

export const APPS_SCRIPT_CODE = `function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(data.sheetName);
  if (!sheet) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Aba não encontrada' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Encontra a primeira linha vazia a partir da linha 6 (coluna A = SETOR)
  var colA = sheet.getRange('A6:A200').getValues();
  var targetRow = 6;
  for (var i = 0; i < colA.length; i++) {
    if (!colA[i][0]) {
      targetRow = 6 + i;
      break;
    }
  }

  // Preenche apenas as colunas de entrada (mantém as fórmulas em E e G intactas!)
  sheet.getRange(targetRow, 1).setValue(data.setor);       // A: SETOR
  sheet.getRange(targetRow, 2).setValue(data.ha);          // B: HÁ
  sheet.getRange(targetRow, 3).setValue(data.peso);        // C: PESO
  sheet.getRange(targetRow, 4).setValue(data.regua);       // D: RÉGUA
  sheet.getRange(targetRow, 6).setValue(data.programado);  // F: PROGRAMADO
  sheet.getRange(targetRow, 8).setValue(data.data);        // H: DATA
  sheet.getRange(targetRow, 9).setValue(data.observacao);  // I: OBSERVAÇÃO

  return ContentService.createTextOutput(JSON.stringify({ ok: true, row: targetRow }))
    .setMimeType(ContentService.MimeType.JSON);
}`;
