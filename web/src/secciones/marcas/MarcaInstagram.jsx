// Marca desde Instagram: el Claude de la persona mira los últimos 30 posteos y reels y arma el manual.
import React, { useState } from 'react';
import { ArrowLeft, Sparkles, Upload } from 'lucide-react';
import { biblioteca } from '../../api.js';
import { EXTENSIONES, NombreYEspacio, espacioInicial, leerImagen } from './ComoAgregar.jsx';

export default function MarcaInstagram({ config, onCancelar, onCreada }) {
  const [instagram, setInstagram] = useState('');
  const [nombre, setNombre] = useState('');
  const [espacio, setEspacio] = useState(espacioInicial(config));
  const [capturas, setCapturas] = useState([]);
  const [error, setError] = useState('');
  const [paso, setPaso] = useState('');

  const crear = async () => {
    setError(''); setPaso('Creando la marca…');
    let marca = null;
    try {
      marca = await biblioteca.crearMarca({ metodo: 'instagram', nombre, espacio, instagram });
      for (const [i, c] of capturas.entries()) {
        setPaso(`Subiendo captura ${i + 1} de ${capturas.length}…`);
        marca = await biblioteca.subirImagenMarca(marca.id, { tipo: 'captura', ...(await leerImagen(c)) });
      }
      onCreada(marca);
    } catch (e) {
      // La marca ya existe: se abre igual, así no se crea dos veces.
      if (marca) { window.alert(`La marca se creó, pero una captura no se pudo subir: ${e.message}`); onCreada(marca); return; }
      setError(e.message); setPaso('');
    }
  };

  return (
    <div className="nueva-marca entrada">
      <button className="btn-ghost chico volver-marcas" onClick={onCancelar}><ArrowLeft size={15} /> Cambiar de método</button>
      <div className="pagina-subtitulo">
        <h2>Manual de marca desde Instagram</h2>
        <p>Tu Claude mira los últimos 30 posteos y reels del perfil y arma el manual: colores, letras, tono y estilo de las imágenes.</p>
      </div>
      <section className="card bloque-marca">
        <label>Instagram<input type="text" autoFocus value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@tumarca o el link del perfil" /></label>
        <NombreYEspacio config={config} nombre={nombre} onNombre={setNombre} espacio={espacio} onEspacio={setEspacio} />
        <h4>Capturas del perfil <span className="sub">(opcional, recomendado)</span></h4>
        <p className="sub">Instagram a veces no deja ver un perfil sin iniciar sesión. Si subís capturas de la grilla y de algunos posteos y reels, el manual se arma con eso y sale más parejo.</p>
        <label className="btn-ghost chico subir-imagen"><Upload size={14} /> {capturas.length ? `${capturas.length} ${capturas.length === 1 ? 'captura elegida' : 'capturas elegidas'}` : 'Elegir capturas'}
          <input type="file" multiple accept={EXTENSIONES} onChange={(e) => setCapturas([...e.target.files].slice(0, 40))} />
        </label>
        <div className="pie-bloque">
          {error && <span className="aviso" role="alert">{error}</span>}
          {paso && <span className="sub" role="status">{paso}</span>}
          <button className="btn" disabled={!instagram.trim() || !nombre.trim() || Boolean(paso)} onClick={crear}><Sparkles size={16} /> Crear marca y pedir el manual</button>
        </div>
      </section>
    </div>
  );
}
