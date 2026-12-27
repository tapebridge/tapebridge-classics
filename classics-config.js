// Tape Bridge Classics — dynamic listings config.
// Separate Classics-only Supabase project (not the TapeBridge recruiting
// backend). The publishable key is public and read-only by design (RLS
// allows public SELECT of live listings only). The owner token is NEVER
// stored here or anywhere in git.
window.CLASSICS_CONFIG = {
  supabaseUrl: "https://qbfdyctdysnuhmhkxopy.supabase.co",
  supabaseAnonKey: "sb_publishable_VfEfdt0jMYK9WgJQTzi72Q_Iim92m0Z",
  ownerEndpoint: "https://qbfdyctdysnuhmhkxopy.supabase.co/functions/v1/classics-owner"
};
