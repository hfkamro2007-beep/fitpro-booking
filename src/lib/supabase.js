// Connection to the shared Supabase database.
// The two values come from the ".env" file locally, or from Vercel's
// Environment Variables when deployed (see README).
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && key)
export const supabase = isConfigured ? createClient(url, key) : null
