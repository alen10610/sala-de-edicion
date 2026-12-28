// Sol / luna: cambia entre modo oscuro y claro. Se recuerda en este navegador (index.html lo aplica antes de dibujar).
import React, { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function BotonTema() {
  const [claro, setClaro] = useState(document.documentElement.dataset.tema === 'claro');
  const cambiar = () => {
    const nuevo = claro ? 'oscuro' : 'claro';
    document.documentElement.dataset.tema = nuevo;
    try { localStorage.setItem('sala-edicion:tema', nuevo); } catch { /* sin almacenamiento: vale para esta visita */ }
    setClaro(!claro);
  };
  const texto = claro ? 'Pasar a modo oscuro' : 'Pasar a modo claro';
  return <button className="boton-tema" onClick={cambiar} aria-label={texto} title={texto}>{claro ? <Moon size={16} /> : <Sun size={16} />}</button>;
}
