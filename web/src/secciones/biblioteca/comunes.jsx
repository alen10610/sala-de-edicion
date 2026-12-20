import React from 'react';

// Lista editable como texto: un elemento por línea.
export function ListaPorLineas({ valor, onChange, placeholder }) {
  return (
    <textarea
      value={valor.join('\n')}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value.split('\n'))}
      onBlur={(e) => onChange(e.target.value.split('\n').map((x) => x.trim()).filter(Boolean))}
    />
  );
}

export const NOMBRES_ALCANCE = {
  general: 'Todo',
  reels: 'Reels (marca personal)',
  clientes: 'Clientes',
  carruseles: 'Carruseles',
  marca: 'Una marca',
  estilo: 'Un estilo',
};

export function textoAlcance(alcance, marcas, estilos) {
  if (alcance.tipo === 'marca') return `Marca: ${marcas.find((m) => m.id === alcance.ref)?.nombre ?? alcance.ref}`;
  if (alcance.tipo === 'estilo') {
    const e = estilos.find((x) => x.id === alcance.ref);
    return `Estilo: ${e ? `${e.familia === 'clientes' ? e.id + ' · ' : ''}${e.nombre}` : alcance.ref}`;
  }
  return NOMBRES_ALCANCE[alcance.tipo];
}

// Selector de a qué aplica una regla.
export function SelectorAlcance({ valor, onChange, marcas, estilos }) {
  return (
    <div className="selector-alcance">
      <select value={valor.tipo} onChange={(e) => onChange({ tipo: e.target.value, ref: '' })}>
        {Object.entries(NOMBRES_ALCANCE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      {valor.tipo === 'marca' && (
        <select value={valor.ref || ''} onChange={(e) => onChange({ ...valor, ref: e.target.value })}>
          <option value="">Elegí la marca…</option>
          {marcas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
        </select>
      )}
      {valor.tipo === 'estilo' && (
        <select value={valor.ref || ''} onChange={(e) => onChange({ ...valor, ref: e.target.value })}>
          <option value="">Elegí el estilo…</option>
          {estilos.map((s) => (
            <option key={s.id} value={s.id}>{s.familia === 'clientes' ? `${s.id} · ` : ''}{s.nombre}</option>
          ))}
        </select>
      )}
    </div>
  );
}
