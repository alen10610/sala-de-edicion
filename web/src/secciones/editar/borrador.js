// Borrador de Editar: lo que se va cargando en la pantalla queda guardado en el navegador,
// así no se pierde al ir a otra sección (Marcas, Estilos…) o al cerrar la app. Se vacía al mandar a edición.
import { useEffect, useState } from 'react';

const PREFIJO = 'sala-edicion:editar:';

export function useBorrador(clave, inicial) {
  const [valor, setValor] = useState(() => {
    try {
      const guardado = localStorage.getItem(PREFIJO + clave);
      return guardado === null ? inicial : JSON.parse(guardado);
    } catch { return inicial; }
  });
  useEffect(() => {
    try { localStorage.setItem(PREFIJO + clave, JSON.stringify(valor)); } catch { /* sin espacio: sigue en memoria */ }
  }, [clave, valor]);
  return [valor, setValor];
}

// Borra todo el borrador (incluye el chat de indicaciones).
export function borrarBorrador() {
  Object.keys(localStorage).filter((k) => (k.startsWith(PREFIJO) && k !== `${PREFIJO}estiloNuevo`) || k === 'sala-edicion:indicaciones').forEach((k) => localStorage.removeItem(k));
}
