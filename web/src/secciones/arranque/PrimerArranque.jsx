// Primer arranque de una instalación nueva: revisa los programas de la PC y pide la carpeta de trabajo.
import React, { useEffect, useState } from 'react';
import { Check, X, RefreshCw, FolderOpen } from 'lucide-react';
import { api } from '../../api.js';
import './arranque.css';

// Qué hacer si falta cada programa (el instructivo completo va en docs/instalacion.md).
const AYUDA = {
  claude: 'Instalá Claude Code (claude.ai/code) e iniciá sesión con tu cuenta. Es el que edita los videos.',
  ffmpeg: 'Instalá FFmpeg y agregalo al PATH (o indicá la ruta en config.json → programas.ffmpeg). Sirve para miniaturas, recortes y mezcla.',
  python: 'Instalá Python 3.11 o más nuevo y después «pip install faster-whisper» para transcribir audios y videos.',
  node: '',
};

// Campo de carpeta: un clic abre la ventana de Windows. Si no se puede abrir, deja escribir la ruta.
function CampoCarpeta({ titulo, ayuda, valor, onCambio, opcional }) {
  const [abierta, setAbierta] = useState(false);
  const [aMano, setAMano] = useState(false);
  const [error, setError] = useState('');
  const elegir = async () => {
    setAbierta(true); setError('');
    try { const { ruta } = await api.elegirCarpeta(titulo, valor); if (ruta) onCambio(ruta); }
    catch (e) { setError(e.message); setAMano(true); }
    setAbierta(false);
  };
  return (
    <div className="arranque-campo">
      <span>{titulo}{opcional && ' (opcional)'}</span>
      <button type="button" className={`arranque-carpeta${valor ? ' elegida' : ''}`} onClick={elegir} disabled={abierta} aria-label={valor ? `${titulo}: ${valor}. Cambiar` : `Elegir ${titulo.toLowerCase()}`}>
        <FolderOpen size={18} />
        <span className="arranque-ruta">{abierta ? 'Elegila en la ventana que se abrió' : valor || 'Elegir carpeta'}</span>
        {valor && !abierta && <span className="arranque-cambiar">Cambiar</span>}
      </button>
      {valor && opcional && !abierta && <button type="button" className="arranque-quitar" onClick={() => onCambio('')}>Quitar</button>}
      <p className="arranque-nota">{ayuda}</p>
      {error && <p className="arranque-error" role="alert">{error}</p>}
      {aMano && <input aria-label={`Ruta de ${titulo.toLowerCase()}`} value={valor} onChange={(e) => onCambio(e.target.value)} placeholder="Por ejemplo D:/Edicion" />}
    </div>
  );
}

export default function PrimerArranque({ onListo }) {
  const [estado, setEstado] = useState(null);
  const [trabajo, setTrabajo] = useState('');
  const [musica, setMusica] = useState('');
  const [nombre, setNombre] = useState('Mis marcas');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const revisar = () => { setEstado(null); api.arranque().then(setEstado).catch((e) => setError(e.message)); };
  useEffect(revisar, []);

  const guardar = async (e) => {
    e.preventDefault();
    setError(''); setGuardando(true);
    try { await api.completarArranque({ trabajo, musica, nombreEspacio: nombre }); onListo(); }
    catch (err) { setError(err.message); setGuardando(false); }
  };

  return (
    <div className="arranque">
      <h1>Bienvenido a la Sala de Edición</h1>
      <p className="arranque-sub">Antes de empezar, revisamos lo que necesita la Sala en esta PC y elegís dónde va a trabajar.</p>

      <section>
        <div className="arranque-titulo">
          <h2>1. Programas</h2>
          <button type="button" className="arranque-revisar" onClick={revisar}><RefreshCw size={14} /> Revisar de nuevo</button>
        </div>
        {!estado ? <p className="arranque-sub">Revisando…</p> : (
          <ul className="arranque-lista">
            {estado.chequeos.map((c) => (
              <li key={c.id} className={c.ok ? 'ok' : 'falta'}>
                <span className="arranque-icono">{c.ok ? <Check size={16} /> : <X size={16} />}</span>
                <div>
                  <strong>{c.nombre}</strong> <span className="arranque-detalle">{c.detalle}</span>
                  {!c.ok && AYUDA[c.ayuda] && <p className="arranque-ayuda">{AYUDA[c.ayuda]}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="arranque-nota">ElevenLabs, HeyGen, Magnific y Higgsfield se conectan dentro de tu Claude (Configuración → Conectores), con tus cuentas. La Sala no guarda claves.</p>
      </section>

      <form onSubmit={guardar}>
        <h2>2. Carpeta de trabajo</h2>
        <p className="arranque-sub">Ahí van a vivir tus marcas, los crudos y las entregas. Adentro se crean CLIENTES y MUSICA.</p>
        <CampoCarpeta titulo="Carpeta de trabajo" valor={trabajo} onCambio={setTrabajo}
          ayuda="Si todavía no tenés una, creala ahí mismo con «Nueva carpeta». Conviene un disco con espacio: los videos pesan." />
        <CampoCarpeta titulo="Carpeta de música" valor={musica} onCambio={setMusica} opcional
          ayuda="Elegila solo si ya tenés música con licencia guardada en otra carpeta." />
        <label>Nombre de tu espacio
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <span className="arranque-nota">Es solo un nombre para agrupar tus marcas, por ejemplo el de tu agencia.</span>
        </label>
        {error && <p className="arranque-error">{error}</p>}
        <button type="submit" className="boton-guardar" disabled={guardando || !trabajo.trim()}>{guardando ? 'Guardando…' : 'Empezar'}</button>
      </form>
    </div>
  );
}
