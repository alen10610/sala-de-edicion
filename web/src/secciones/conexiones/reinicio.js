// La Sala se está reiniciando (cambio de versión): espera a que vuelva y recarga la página.
export async function esperarReinicio() {
  await new Promise((r) => setTimeout(r, 2500));
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch('/api/config', { cache: 'no-store' })).ok) break; } catch { /* todavía no volvió */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  location.reload();
}
