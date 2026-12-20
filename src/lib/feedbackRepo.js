// Data access for the feedback table (migration 016) — the ONLY module that talks to
// Supabase for user feedback. One row per submission, owner-stamped, insert-only from
// the client (owner-only RLS). Feedback is low-stakes fire-once input, so there is no
// cache/outbox — a failed submit surfaces an error and the user retries.

import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

// Inserts a feedback row stamped with the current user. Throws on error (offline /
// table missing / not configured) so the form can show a retry message.
export async function submitFeedback(content) {
  if (!isSupabaseConfigured) throw new Error('not-configured');
  const { data } = await supabase.auth.getUser();
  const uid = data?.user?.id ?? null;
  const { error } = await supabase.from('feedback').insert({ user_id: uid, content });
  if (error) throw error;
}
