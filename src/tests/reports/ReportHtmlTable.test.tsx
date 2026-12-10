import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ReportHtmlTable } from '../../components/reports/atoms/ReportHtmlTable'

// Same shape the backend builds, with a hostile group name interpolated unescaped (#45).
const html =
  '<table><tr><th>Group</th><th>Revenue (EGP)</th></tr>' +
  '<tr><td>Robotics A</td><td>1,500.00</td></tr>' +
  '<tr><td><img src=x onerror="window.__xss=1">Evil<script>window.__xss=2</script></td><td>10.00</td></tr></table>'

describe('ReportHtmlTable (#45)', () => {
  it('renders cell text and no injected elements', () => {
    const { container } = render(<ReportHtmlTable html={html} />)
    expect(screen.getByText('Robotics A')).toBeInTheDocument()
    expect(screen.getByText('1,500.00')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Group' })).toBeInTheDocument()
    expect(container.querySelector('img, script')).toBeNull()
  })

  it('renders the empty-state paragraph as text', () => {
    render(<ReportHtmlTable html="<p style='x'>No revenue generated this week.</p>" />)
    expect(screen.getByText('No revenue generated this week.')).toBeInTheDocument()
  })

  it('renders nothing for an empty string', () => {
    const { container } = render(<ReportHtmlTable html="" />)
    expect(container).toBeEmptyDOMElement()
  })
})
