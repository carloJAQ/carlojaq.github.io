// Proyecto de Supabase (el mismo de AgroClima). La clave "publishable" es pública por diseño:
// la protección la dan las reglas (RLS) de schema.sql. NUNCA poner aquí la clave secreta / service_role.
window.INVERNADERO_CONFIG = {
  supabaseUrl: 'https://gdrnstimuliiyxsmvujq.supabase.co',
  supabaseKey: 'sb_publishable_3Ox4PASAN0vgxZdWrUWz9Q_Yt0akP5X'
};
// Librería 3D incluida en la app (three.js r128, licencia MIT en vendor/THREE-LICENSE.txt)
window.INVERNADERO_V3 = { three: 'vendor/three.min.js', orbit: 'vendor/OrbitControls.js', pdf: 'vendor/jspdf.umd.min.js' };
