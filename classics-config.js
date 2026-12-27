// Tape Bridge Classics — dynamic listings config.
// Filled in at go-live (see OWNER-POSTING.md). The anon key is a public,
// read-only key by design (RLS allows public SELECT of live listings only).
// The owner token is NEVER stored here or anywhere in git.
window.CLASSICS_CONFIG = {
  supabaseUrl: "",        // e.g. "https://<project-ref>.supabase.co"
  supabaseAnonKey: "",    // public anon key (read-only via RLS)
  ownerEndpoint: ""       // e.g. "https://<project-ref>.supabase.co/functions/v1/classics-owner"
};
