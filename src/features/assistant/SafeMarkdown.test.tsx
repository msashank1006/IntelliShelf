import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SafeMarkdown } from './SafeMarkdown'

describe('SafeMarkdown', () => {
  it('renders headings, lists, and bold spans without executing injected HTML tags', () => {
    const content = [
      '### Recommended Books',
      '- **Operating System Concepts** (`Rack B1`)',
      '<img src=x onerror="alert(1)" />',
    ].join('\n')

    const { container } = render(<SafeMarkdown content={content} />)
    expect(screen.getByRole('heading', { name: 'Recommended Books' })).toBeInTheDocument()
    expect(screen.getByText('Operating System Concepts')).toBeInTheDocument()
    expect(screen.getByText('Rack B1')).toBeInTheDocument()
    // HTML tags are rendered safely as inert text nodes rather than DOM elements
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('<img src=x onerror="alert(1)" />')).toBeInTheDocument()
  })
})
