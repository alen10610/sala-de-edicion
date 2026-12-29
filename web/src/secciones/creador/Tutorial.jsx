// Tutorial del Creador de estilos. Las imágenes salen de las muestras de los estilos del paquete (web/public/tutorial).
import React from 'react';
import { Check, WandSparkles, X } from 'lucide-react';

const ANATOMIA = [
  [16, 17, 'Imágenes que flotan', 'Aparecen cuando se nombran y quedan detrás de la persona.'],
  [24, 74, 'Persona', 'De la cintura para arriba, centrada y con acercamiento lento.'],
  [74, 61, 'Subtítulo', 'Dos tamaños: el conector fino y la palabra clave en negrita.'],
  [82, 80, 'Zona libre', 'Abajo no va texto: ahí Instagram tapa con sus botones.'],
];
const PREGUNTAS = [
  ['Persona', '¿Hay alguien hablando? ¿Cerca o lejos? ¿Se acerca la cámara?'],
  ['Subtítulos', '¿Cuántas palabras a la vez? ¿Qué letra? ¿Se resalta alguna?'],
  ['Gráficos', '¿Placas, fotos, íconos, números? ¿Cómo entran y cómo salen?'],
  ['Ritmo', '¿Cada cuántos segundos cambia algo?'],
  ['Color', '¿Qué color se repite? ¿El fondo es claro u oscuro?'],
  ['Sonido', '¿Hay música? ¿Suena algo cuando entra un texto?'],
];
const PROBLEMAS = [
  ['La muestra se parece poco a la referencia', 'Sumá otro video del mismo estilo y pedí un cambio nombrando lo que falta: «en la referencia el texto entra desde abajo; acá aparece de golpe».'],
  ['Copió el contenido y no la forma', 'Aclará qué es del estilo y qué es de ese video: «el fondo de cuadrícula sí; los íconos de comida no, eran del tema».'],
  ['Claude no pudo abrir un link', 'Instagram suele pedir sesión. Descargá el video y sumalo como archivo de tu PC.'],
  ['Quedó esperando', 'Mirá si te dejó una pregunta en «Cola del editor», abajo a la izquierda.'],
  ['Un cambio lo empeoró', 'Volvé a un punto anterior desde Versiones.'],
];
const Fotos = ({ nombres, alt }) => <div className="tutorial-fotos">{nombres.map((n) => <img key={n} src={`/tutorial/${n}.jpg`} alt={alt} loading="lazy" />)}</div>;

function Paso({ n, titulo, children }) {
  return <section className="card tutorial-paso"><h2><span className="paso-numero">{n}</span> {titulo}</h2>{children}</section>;
}

export default function Tutorial({ onCrear, onMios, onConexiones }) {
  return (
    <div className="tutorial">
      <section className="card tutorial-intro">
        <h2>Un estilo es la forma de editar, no el video</h2>
        <p>Define cómo entran los textos, el ritmo, los gráficos y el sonido. Después lo usás con cualquier guion y con cualquier marca.</p>
        <p>Lo pedís acá y lo arma tu Claude de fondo, sin abrir nada. El avance, la muestra y las correcciones se ven en esta pantalla. Antes de empezar, revisá que tu Claude esté conectado en <button className="enlace" onClick={onConexiones}>Conexiones</button>.</p>
      </section>

      <Paso n={1} titulo="Juntá de 2 a 5 videos del mismo estilo">
        <p>Es lo que más influye en el resultado. Buscá videos del mismo creador o de la misma serie, donde se repita la forma de editar.</p>
        <div className="tutorial-comparar">
          <figure><Fotos nombres={['mismo-1', 'mismo-2', 'mismo-3']} alt="Cuadro de un mismo estilo" /><figcaption><Check size={16} className="bien" /> <span><strong>Sirve.</strong> En los tres se repiten el encuadre, la letra y la forma de mostrar las ideas.</span></figcaption></figure>
          <figure><Fotos nombres={['mezcla-1', 'mezcla-2', 'mezcla-3']} alt="Cuadro de estilos distintos" /><figcaption><X size={16} className="mal" /> <span><strong>Confunde.</strong> Son tres estilos distintos: Claude no sabe cuál seguir.</span></figcaption></figure>
        </div>
        <ul>
          <li>Mejor el archivo descargado que el link: muchas redes no dejan ver el video sin iniciar sesión.</li>
          <li>Alcanza con videos de 15 a 60 segundos, en buena calidad.</li>
          <li>Tomá la forma de editar como inspiración. No uses la marca, la cara ni la música de otros.</li>
        </ul>
      </Paso>

      <Paso n={2} titulo="Mirá qué lo hace distinto">
        <p>Pausá el video y anotá lo que se repite. En este ejemplo hay cuatro cosas para describir:</p>
        <div className="tutorial-anatomia">
          <div className="anatomia-foto">
            <img src="/tutorial/anatomia.jpg" alt="Persona hablando a cámara, con tres fotos flotando detrás y un subtítulo a la altura del pecho" />
            {ANATOMIA.map(([x, y, t], i) => <span key={t} className="anatomia-punto" style={{ left: `${x}%`, top: `${y}%` }}>{i + 1}</span>)}
          </div>
          <ol>{ANATOMIA.map(([, , t, d]) => <li key={t}><strong>{t}.</strong> {d}</li>)}</ol>
        </div>
        <h3>Preguntas que te ayudan a mirar</h3>
        <dl className="tutorial-preguntas">{PREGUNTAS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
      </Paso>

      <Paso n={3} titulo="Contalo con detalles que se puedan ver">
        <div className="tutorial-comparar textos">
          <blockquote><X size={16} className="mal" /><p>«Quiero algo moderno, dinámico y llamativo.»</p><footer>Cada persona se imagina otra cosa.</footer></blockquote>
          <blockquote><Check size={16} className="bien" /><p>«Persona a cámara. Subtítulo de una o dos palabras a la altura del pecho, con la palabra clave en negrita. Cuando nombra algo, aparece una foto chica detrás de la cabeza. Cambia algo cada 4 segundos. Fondo oscuro.»</p><footer>Dice qué se ve, dónde y cada cuánto.</footer></blockquote>
        </div>
        <p>El formulario te va preguntando cada parte. Contá también qué <strong>no</strong> querés que copie.</p>
      </Paso>

      <Paso n={4} titulo="Pedilo y dejá que Claude trabaje">
        <ol>
          <li>Completá <button className="enlace" onClick={onCrear}>Crear un estilo</button> y tocá «Crear con mi Claude».</li>
          <li>Claude empieza solo. En «Mis estilos» ves qué está haciendo; podés seguir usando la Sala. Dejá la PC prendida.</li>
          <li>Claude mira las referencias cuadro por cuadro, escribe la ficha del estilo, lo programa y arma un video de muestra.</li>
          <li>Si tiene una duda, te la deja en «Cola del editor» y la contestás ahí.</li>
        </ol>
        <p className="sub">Crear un estilo es de lo que más usa tu plan de Claude, porque analiza videos y arma otro. Si imágenes o voces gastan créditos de otra herramienta, sale de tu cuenta.</p>
      </Paso>

      <Paso n={5} titulo="Mirá la muestra y pedí cambios">
        <p>La muestra aparece en <button className="enlace" onClick={onMios}>Mis estilos</button>. Lo normal es que haga falta más de una vuelta. Revisá:</p>
        <ul className="tutorial-chequeo">
          {['Se entiende sin sonido', 'Ningún texto tapa la cara ni pisa a otro', 'Los textos se llegan a leer', 'Los acercamientos son suaves', 'La voz se escucha por encima de la música', 'Se parece a tus referencias'].map((t) => <li key={t}><Check size={15} className="bien" /> {t}</li>)}
        </ul>
        <p>Para pedir un cambio, decí <strong>en qué segundo, qué pasa y cómo lo querés</strong>: «En el segundo 8 la foto entra de golpe; quiero que suba despacio desde abajo».</p>
      </Paso>

      <Paso n={6} titulo="Probalo con un guion real">
        <p>En Editar, elegí tu estilo con un guion tuyo y una marca. Ahí se ve si funciona con otro contenido. Hacé dos o tres videos antes de usarlo con un cliente.</p>
      </Paso>

      <section className="card tutorial-paso">
        <h2>También podés partir de uno que ya existe</h2>
        <p>Si un estilo te gusta pero le cambiarías algo, entrá a Estilos, abrilo y tocá <strong>Duplicar estilo</strong>. Agregale, sacale o cambiale lo que quieras a tu copia: el de partida queda igual.</p>
      </section>

      <section className="card tutorial-paso">
        <h2>Si algo no sale bien</h2>
        <dl className="tutorial-problemas">{PROBLEMAS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        <h3>¿Preferís conversarlo?</h3>
        <p>También podés crearlo hablando en la app de escritorio de Claude: abrí la pestaña de código, sumá tus videos y escribí «quiero crear un estilo para la Sala como estos videos». El resultado aparece acá igual.</p>
      </section>

      <button className="btn tutorial-empezar" onClick={onCrear}><WandSparkles size={16} /> Crear mi primer estilo</button>
    </div>
  );
}
