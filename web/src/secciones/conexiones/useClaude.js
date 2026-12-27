import { useEffect, useState } from 'react';
import { conexiones } from '../../api.js';

// Estado de la conexión con Claude + la acción de conectar. Mientras falta iniciar sesión, consulta cada 4 s.
export function useClaude() {
  const [claude, setClaude] = useState(null);
  const [esperando, setEsperando] = useState(false);
  const [error, setError] = useState('');
  const leer = () => conexiones.claude().then(setClaude).catch((e) => setError(e.message));
  useEffect(() => {
    leer();
    window.addEventListener('sala:claude', leer); // otra parte de la pantalla se conectó
    return () => window.removeEventListener('sala:claude', leer);
  }, []);
  useEffect(() => {
    if (!esperando) return undefined;
    const t = setInterval(() => conexiones.claude().then((c) => { setClaude(c); if (c.sesion) { setEsperando(false); window.dispatchEvent(new Event('sala:claude')); } }).catch(() => {}), 4000);
    return () => clearInterval(t);
  }, [esperando]);
  const conectar = async () => {
    setError('');
    try { const c = await conexiones.conectarClaude(); setClaude(c); setEsperando(!!c.esperandoSesion); if (!c.esperandoSesion) window.dispatchEvent(new Event('sala:claude')); } catch (e) { setError(e.message); }
  };
  return { claude, esperando, error, conectar };
}
