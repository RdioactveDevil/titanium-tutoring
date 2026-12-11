import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config'
import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

export function createBrowserOfficeClient(): SupabaseClient {
  return createBrowserClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
  )
}
