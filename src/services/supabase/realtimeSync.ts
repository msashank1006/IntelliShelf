import type { RealtimeChannel } from '@supabase/supabase-js'
import { getSupabaseClient } from '@/lib/supabase/client'

export interface RealtimeSyncCallbacks {
  onInventoryChange: () => void
  onCirculationChange: () => void
  onNotificationChange: () => void
  onLayoutChange: () => void
}

/**
 * Subscribes to live PostgreSQL changes via Supabase Realtime publication
 * across physical copies, reservations, loans, user notifications, and 3D library layouts.
 */
export function subscribeToLibraryRealtime(callbacks: RealtimeSyncCallbacks): () => void {
  const supabase = getSupabaseClient()
  if (!supabase) return () => {}

  const channel: RealtimeChannel = supabase
    .channel('intellishelf-live-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'book_copies' }, () =>
      callbacks.onInventoryChange(),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations' }, () =>
      callbacks.onCirculationChange(),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'loans' }, () =>
      callbacks.onCirculationChange(),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'renewal_requests' }, () =>
      callbacks.onCirculationChange(),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'student_profiles' }, () =>
      callbacks.onCirculationChange(),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () =>
      callbacks.onNotificationChange(),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'loan_reminders' }, () =>
      callbacks.onNotificationChange(),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'library_layouts' }, () =>
      callbacks.onLayoutChange(),
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
