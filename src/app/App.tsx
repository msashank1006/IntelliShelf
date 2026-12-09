import { AppProviders } from '@/app/providers'
import { AppRouter } from '@/app/router'

/**
 * Root IntelliShelf application component.
 */
export function App() {
  return (
    <AppProviders>
      <AppRouter />
    </AppProviders>
  )
}
