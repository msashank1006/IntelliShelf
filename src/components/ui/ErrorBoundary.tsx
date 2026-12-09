import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/StateViews'

interface ErrorBoundaryProps {
  children: ReactNode
  fallbackTitle?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

/**
 * Catches unexpected rendering errors in subtrees (such as WebGL/3D canvas mounts).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('IntelliShelf ErrorBoundary caught:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          title={this.props.fallbackTitle ?? 'Module encountered a display error'}
          description={
            this.state.message || 'An unexpected rendering issue occurred. Please retry.'
          }
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Retry
            </Button>
          }
        />
      )
    }

    return this.props.children
  }
}
