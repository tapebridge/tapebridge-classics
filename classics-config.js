// Tape Bridge Classics — dynamic listings config.
// The anon key is public and read-only by design (RLS allows public SELECT
// of live listings only). The owner token is NEVER stored here or anywhere
// in git.
window.CLASSICS_CONFIG = {
  supabaseUrl: "https://twakiosbprqqnkepexjp.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3YWtpb3NicHJxcW5rZXBleGpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMzM5NTgsImV4cCI6MjEwNjgwOTk1OH0.nIbXS4P6vDd3wWz2xErzqKk00fGV-O-Mn8EDjAccFBk",
  ownerEndpoint: "https://twakiosbprqqnkepexjp.supabase.co/functions/v1/classics-owner"
};
