function DataTable({
  columns,
  rows,
  renderRow,
  loading = false,
  loadingMessage = 'Loading...',
  emptyMessage = 'No records found.',
  rowKey,
  wrapperClassName,
  tableClassName,
  emptyClassName,
  loadingClassName,
}) {
  return (
    <div className={wrapperClassName}>
      <table className={tableClassName}>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.key || column.header || index}
                className={column.headerClassName || column.className}
                scope="col"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td className={loadingClassName || emptyClassName} colSpan={columns.length}>
                {loadingMessage}
              </td>
            </tr>
          ) : rows.length ? (
            rows.map((row, index) => (
              <tr key={rowKey ? rowKey(row, index) : row.id ?? index}>{renderRow(row, index)}</tr>
            ))
          ) : (
            <tr>
              <td className={emptyClassName} colSpan={columns.length}>
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;