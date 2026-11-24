import { createClient } from '@supabase/supabase-js';

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const url =
  env.VITE_SUPABASE_URL ||
  'https://iubqzndnthptcoevqabh.supabase.co';

const anonKey =
  env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1YnF6bmRudGhwdGNvZXZxYWJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM0OTQ1NzMsImV4cCI6MjA4OTA3MDU3M30.9l7mpDdlE57r_yFShBahWzj2PUKoBfelBibmyYkFieU';

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
