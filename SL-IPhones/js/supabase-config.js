window.SUPABASE_URL = "https://gfpyrpbxdbrjzchyfpas.supabase.co";
window.SUPABASE_KEY = "sb_publishable_0emLP15TtYlPdcxK2HpcVg_3YmgDtp0";

if (
  !window.SUPABASE_URL ||
  !window.SUPABASE_KEY ||
  window.SUPABASE_URL.includes("COLE_AQUI") ||
  window.SUPABASE_KEY.includes("COLE_AQUI")
) {
  console.warn(
    "SL IPhones: configure a Project URL e a Publishable key em js/supabase-config.js."
  );
}

if (!window.supabase?.createClient) {
  throw new Error("A biblioteca do Supabase não foi carregada.");
}

window.supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_KEY
);
