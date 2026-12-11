/**
 * Escape a single cell for CSV output and guard against spreadsheet formula injection.
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) {
    return '""';
  }
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * Convert headers and row arrays into a UTF-8 CSV string with CRLF line endings.
 */
export function buildCsv(headers, rows) {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  return lines.join('\r\n');
}
