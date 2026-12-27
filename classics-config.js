// Tape Bridge Classics — dynamic listings config.
// The publishable key is public and read-only by design (RLS allows public
// SELECT of live listings only). The owner token is NEVER stored here or
// anywhere in git.
window.CLASSICS_CONFIG = {
  supabaseUrl: "https://qvxiowflmqxelzjnoffb.supabase.co",
  supabaseAnonKey: "sb_publishable_wJNYrtcMYKGj9sNdPZyz7Q_GJJoxq7j",
  ownerEndpoint: "https://qvxiowflmqxelzjnoffb.supabase.co/functions/v1/classics-owner"
};
