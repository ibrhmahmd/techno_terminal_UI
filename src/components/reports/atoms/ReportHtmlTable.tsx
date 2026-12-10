// The report API returns ready-made HTML tables with unescaped names inside (#45).
// Parse them in an inert document (DOMParser runs no scripts and loads nothing)
// and render only the cell text, so a hostile group/course/instructor name stays text.
export function ReportHtmlTable({ html }: { html: string | null | undefined }) {
  if (!html) return null
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const rows = Array.from(doc.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.querySelectorAll('th, td')).map((cell) => ({
      header: cell.tagName === 'TH',
      text: cell.textContent ?? '',
    }))
  )

  if (rows.length === 0) {
    return <p className="text-xs text-slate-500">{doc.body.textContent}</p>
  }

  return (
    <table className="w-full text-xs border-collapse">
      <tbody>
        {rows.map((cells, i) => (
          <tr key={i}>
            {cells.map((cell, j) =>
              cell.header ? (
                <th key={j} className={`px-2 py-1 bg-slate-50 ${j === 0 ? 'text-start' : 'text-end'}`}>
                  {cell.text}
                </th>
              ) : (
                <td key={j} className={`px-2 py-1 border-b border-slate-200 ${j === 0 ? 'text-start' : 'text-end'}`}>
                  {cell.text}
                </td>
              )
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
