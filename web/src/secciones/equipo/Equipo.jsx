// Modo equipo: iniciar sesión, crear o elegir el equipo, unir esta Sala e invitar gente.
// Los datos compartidos viajan por Supabase (servidor: modulos/equipo.js).
import React, { useEffect, useState } from 'react';
import { RefreshCw, UserPlus, X, LogOut } from 'lucide-react';
import { equipo as api } from '../../api.js';
import '../arranque/arranque.css';

const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');

export default function Equipo() {
  const [estado, setEstado] = useState(null);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargar = () => api.estado().then(setEstado).catch((e) => setError(e.message));
  useEffect(() => { cargar(); const t = setInterval(cargar, 5000); return () => clearInterval(t); }, []);

  const hacer = async (fn) => {
    setError(''); setOcupado(true);
    try { const r = await fn(); await cargar(); return r; }
    catch (e) { setError(e.message); }
    finally { setOcupado(false); }
  };

  if (!estado) return <div className="arranque"><p className="arranque-sub">Cargando…</p></div>;

  return (
    <div className="arranque">
      <h1>Equipo</h1>
      <p className="arranque-sub">
        Con el modo equipo, las Salas de varias personas comparten marcas, cola, guiones, reglas y estilos.
        Los videos y crudos van en una carpeta compartida de Google Drive. Cada uno edita con su propio Claude.
      </p>
      {error && <p className="arranque-error">{error}</p>}
      {!estado.supabase.listo
        ? <ConectarSupabase hacer={hacer} ocupado={ocupado} />
        : !estado.sesion
        ? <Ingreso hacer={hacer} ocupado={ocupado} />
        : !estado.activo
          ? <ElegirEquipo estado={estado} hacer={hacer} ocupado={ocupado} />
          : <EquipoActivo estado={estado} hacer={hacer} ocupado={ocupado} />}
    </div>
  );
}

function ConectarSupabase({ hacer, ocupado }) {
  const [url, setUrl] = useState('');
  const [clave, setClave] = useState('');
  const conectar = (e) => { e.preventDefault(); hacer(() => api.conectarSupabase(url, clave)); };
  return (
    <form onSubmit={conectar}>
      <h2>1. Conectar el Supabase del equipo</h2>
      <p className="arranque-nota">
        Los datos del equipo se guardan en un proyecto gratis de Supabase. Lo crea una sola persona (el dueño del equipo)
        siguiendo la guía docs/equipo.md, y les pasa a los demás la URL y la clave publicable.
      </p>
      <label>URL del proyecto<input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxxx.supabase.co" required /></label>
      <label>Clave publicable<input value={clave} onChange={(e) => setClave(e.target.value)} placeholder="sb_publishable_…" required /></label>
      <button className="boton-guardar" type="submit" disabled={ocupado}>Conectar</button>
    </form>
  );
}

function Ingreso({ hacer, ocupado }) {
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [aviso, setAviso] = useState('');
  const entrar = (e) => { e.preventDefault(); hacer(() => api.entrar(email, contrasena)); };
  const crear = async () => {
    const r = await hacer(() => api.crearCuenta(email, contrasena));
    if (r?.confirmar) setAviso('Te mandamos un mail para confirmar la cuenta. Abrilo, confirmá y después tocá «Entrar».');
  };
  return (
    <form onSubmit={entrar}>
      <h2>2. Tu cuenta</h2>
      <p className="arranque-nota">Si te invitaron, usá el mismo correo con el que te invitaron. Si sos el dueño, tocá «Crear cuenta» la primera vez.</p>
      <label>Correo<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
      <label>Contraseña<input type="password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} required minLength={6} autoComplete="current-password" /></label>
      {aviso && <p className="arranque-nota">{aviso}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="boton-guardar" type="submit" disabled={ocupado}>Entrar</button>
        <button className="arranque-revisar" type="button" disabled={ocupado || !email || contrasena.length < 6} onClick={crear}>Crear cuenta</button>
      </div>
    </form>
  );
}

function ElegirEquipo({ estado, hacer, ocupado }) {
  const [equipoId, setEquipoId] = useState(estado.equipos[0]?.id || '');
  const [raiz, setRaiz] = useState('');
  const [nombre, setNombre] = useState('');
  const [miNombre, setMiNombre] = useState('');
  useEffect(() => { if (!equipoId && estado.equipos[0]) setEquipoId(estado.equipos[0].id); }, [estado.equipos]);

  const crear = (e) => { e.preventDefault(); hacer(() => api.crear(nombre, miNombre)); };
  const unirse = (e) => { e.preventDefault(); hacer(() => api.unirse(equipoId, raiz)); };

  return (
    <>
      <section>
        <div className="arranque-titulo">
          <h2>Conectado como {estado.sesion.email}</h2>
          <button className="arranque-revisar" onClick={() => hacer(api.salir)}><LogOut size={14} /> Salir</button>
        </div>
      </section>

      {estado.equipos.length > 0 && (
        <form onSubmit={unirse}>
          <h2>3. Unir esta Sala a un equipo</h2>
          <label>Equipo
            <select value={equipoId} onChange={(e) => setEquipoId(e.target.value)}>
              {estado.equipos.map((e) => <option key={e.id} value={e.id}>{e.nombre} ({e.rol === 'dueno' ? 'dueño' : 'editor'})</option>)}
            </select>
          </label>
          <label>Carpeta del equipo en esta PC (Google Drive)
            <input value={raiz} onChange={(e) => setRaiz(e.target.value)} placeholder="G:/Mi unidad/SALA EQUIPO" required />
          </label>
          <p className="arranque-nota">
            Es la carpeta compartida de Google Drive donde van los clientes del equipo, tal como se ve en esta PC.
            Si en tu Sala ya hay datos, se reemplazan por los del equipo (los tuyos quedan en datos/respaldos/conflictos).
            Si el equipo está vacío, tus datos pasan a ser los del equipo.
          </p>
          <button className="boton-guardar" type="submit" disabled={ocupado || !equipoId}>Unir esta Sala</button>
        </form>
      )}

      <form onSubmit={crear}>
        <h2>{estado.equipos.length ? 'O crear otro equipo' : '3. Crear el equipo'}</h2>
        <p className="arranque-nota">Si te invitaron, no hace falta: el equipo aparece arriba después de entrar.</p>
        <label>Nombre del equipo<input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="El nombre de tu agencia" required /></label>
        <label>Tu nombre (así te ven los demás)<input value={miNombre} onChange={(e) => setMiNombre(e.target.value)} required /></label>
        <button className="boton-guardar" type="submit" disabled={ocupado}>Crear equipo</button>
      </form>
    </>
  );
}

function EquipoActivo({ estado, hacer, ocupado }) {
  const [gente, setGente] = useState({ miembros: [], invitaciones: [] });
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const esDueno = estado.equipo?.rol === 'dueno';
  const cargarGente = () => api.miembros().then(setGente).catch(() => {});
  useEffect(() => { cargarGente(); }, [estado.equipoId]);

  const invitar = async (e) => {
    e.preventDefault();
    const r = await hacer(() => api.invitar(email, nombre));
    if (r) { setGente(r); setEmail(''); setNombre(''); }
  };

  return (
    <>
      <section>
        <div className="arranque-titulo">
          <h2>{estado.equipo?.nombre || 'Equipo'}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="arranque-revisar" disabled={ocupado} onClick={() => hacer(api.sincronizar)}><RefreshCw size={14} /> Sincronizar ahora</button>
            <button className="arranque-revisar" onClick={() => hacer(api.salir)}><LogOut size={14} /> Salir</button>
          </div>
        </div>
        <p className="arranque-sub">
          {estado.sesion.email} · {estado.error ? <span style={{ color: 'var(--mal)' }}>Sin conexión: {estado.error}</span> : <>última sincronización {hora(estado.ultimaSync)}</>}
        </p>
        {estado.raices.map((r) => <p key={r.token} className="arranque-nota">Carpeta del equipo en esta PC: {r.ruta}</p>)}
      </section>

      {estado.avisos.length > 0 && (
        <section>
          <h2>Cambios que chocaron</h2>
          <p className="arranque-nota">Cuando dos personas cambian lo mismo a la vez, queda la versión del equipo y la otra se guarda en respaldos.</p>
          <ul className="arranque-lista">
            {estado.avisos.map((a, i) => <li key={i}><div><strong>{a.clave}</strong> <span className="arranque-detalle">{hora(a.cuando)} · {a.motivo}</span><p className="arranque-ayuda arranque-detalle">{a.respaldo}</p></div></li>)}
          </ul>
        </section>
      )}

      <section>
        <h2>Personas</h2>
        <ul className="arranque-lista">
          {gente.miembros.map((m) => <li key={m.user_id}><div><strong>{m.nombre}</strong> <span className="arranque-detalle">{m.rol === 'dueno' ? 'dueño' : 'editor'}</span></div></li>)}
          {gente.invitaciones.map((i) => (
            <li key={i.email}>
              <div style={{ flex: 1 }}><strong>{i.nombre}</strong> <span className="arranque-detalle">{i.email} · invitación pendiente</span></div>
              {esDueno && <button className="arranque-revisar" title="Quitar invitación" onClick={() => hacer(async () => setGente(await api.quitarInvitacion(i.email)))}><X size={14} /></button>}
            </li>
          ))}
        </ul>
        {esDueno && (
          <form onSubmit={invitar} style={{ padding: 0, border: 0, marginTop: 8 }}>
            <label>Correo de la persona<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label>Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} required /></label>
            <p className="arranque-nota">
              La Sala no manda mails: avisale vos y pasale estos datos para el paso 1 de su Sala.
              Cuando entre con ese correo, queda dentro del equipo.
            </p>
            <p className="arranque-nota"><strong>URL:</strong> {estado.supabase.url}<br /><strong>Clave publicable:</strong> {estado.supabase.clave}</p>
            <button className="boton-guardar" type="submit" disabled={ocupado}><UserPlus size={14} /> Invitar</button>
          </form>
        )}
      </section>
    </>
  );
}
