// The TT back office's Supabase project. Both values are public by design (the publishable
// key ships to every browser; access is enforced by row-level security in the database).
// Environment variables override them, e.g. to point a preview at another project.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://rwthhbbknbvtguptlego.supabase.co'
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_KRcbfoMkNPlb6e_zpeGtFA_fM_LbYwO'
