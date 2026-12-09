import { requireSupabaseClient } from '@/lib/supabase/client'
import type { Database, Json } from '@/types/database'
import type { LibraryLayout } from '@/types/library'
import { mapLayoutRows } from './mappers'

/**
 * Loads the active single-floor 3D library layout, racks, shelves, obstacles, and navigation graph.
 */
export async function fetchActiveLibraryLayout(): Promise<LibraryLayout | null> {
  const supabase = requireSupabaseClient()
  const { data: layoutRow, error: layoutErr } = await supabase
    .from('library_layouts')
    .select('*')
    .eq('is_active', true)
    .maybeSingle()

  if (layoutErr) throw new Error(layoutErr.message)
  if (!layoutRow) return null

  const active = layoutRow as Database['public']['Tables']['library_layouts']['Row']

  const [floorsRes, sectionsRes, racksRes, obstaclesRes, nodesRes, edgesRes] = await Promise.all([
    supabase.from('library_floors').select('*').eq('layout_id', active.id),
    supabase.from('library_sections').select('*').eq('layout_id', active.id),
    supabase.from('racks').select('*').eq('layout_id', active.id).order('rack_code'),
    supabase.from('library_obstacles').select('*').eq('layout_id', active.id),
    supabase.from('navigation_nodes').select('*').eq('layout_id', active.id),
    supabase.from('navigation_edges').select('*').eq('layout_id', active.id),
  ])

  for (const res of [floorsRes, sectionsRes, racksRes, obstaclesRes, nodesRes, edgesRes]) {
    if (res.error) throw new Error(res.error.message)
  }

  const typedRacks = (racksRes.data ?? []) as Database['public']['Tables']['racks']['Row'][]
  const rackIds = typedRacks.map((r) => r.id)
  const { data: shelvesData, error: shelvesErr } = rackIds.length
    ? await supabase.from('shelves').select('*').in('rack_id', rackIds)
    : { data: [], error: null }

  if (shelvesErr) throw new Error(shelvesErr.message)

  return mapLayoutRows({
    name: active.name,
    version: active.version,
    floors: (floorsRes.data ?? []) as Database['public']['Tables']['library_floors']['Row'][],
    sections: (sectionsRes.data ?? []) as Database['public']['Tables']['library_sections']['Row'][],
    racks: typedRacks,
    shelves: (shelvesData ?? []) as Database['public']['Tables']['shelves']['Row'][],
    obstacles: (obstaclesRes.data ??
      []) as Database['public']['Tables']['library_obstacles']['Row'][],
    nodes: (nodesRes.data ?? []) as Database['public']['Tables']['navigation_nodes']['Row'][],
    edges: (edgesRes.data ?? []) as Database['public']['Tables']['navigation_edges']['Row'][],
  })
}

/**
 * Atomically saves the edited 2D/3D library layout, racks, shelves, obstacles, and A* graph
 * via Librarian-authorized RPC (`save_active_library_layout`).
 */
export async function saveActiveLibraryLayoutToDb(
  layout: LibraryLayout,
): Promise<{ layoutId: string; version: number }> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.rpc('save_active_library_layout', {
    p_payload: layout as unknown as Json,
  })
  if (error) throw new Error(error.message)
  const result = data as { layout_id: string; version: number }
  return { layoutId: result.layout_id, version: result.version }
}
