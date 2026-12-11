/**
 * Registri paket bawaan yang sedang dimuat.
 * Metadata seluruh paket tersedia terpisah di packages.json.
 */
const EXTRA_BUILTIN_PACKAGES = [];

function getBuiltinPackages() {
  const list = [];
  if (typeof DEFAULT_PACKAGE !== 'undefined' && DEFAULT_PACKAGE) list.push(DEFAULT_PACKAGE);
  return [...list, ...EXTRA_BUILTIN_PACKAGES];
}
