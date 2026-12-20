# Limpia la transcripción de un avatar (palabras vacías, voseo, números, mayúsculas) → src/anuncios/<nombre>.palabras.json
# Uso: limpiar_palabras.py <crudo.json> <salida.json>   (las inserciones van en INSERTAR, por índice)
import json, sys, re
src, out = sys.argv[1], sys.argv[2]
w = [x for x in json.load(open(src, encoding='utf8')) if x['w'].strip()]
FIJO = {'haz': 'hacé', 'Haz': 'Hacé', 'Hace': 'Hacé', 'mira': 'mirá', 'responde': 'respondé', 'meta': 'Meta', 'Meta.': 'Meta.', 'cinco': '5', 'dieciséis': '16', 'dos': 'dos'}
for i, x in enumerate(w):
    base = re.sub(r'[,.?!:]+$', '', x['w']); punt = x['w'][len(base):]
    nxt = w[i + 1]['w'].lower() if i + 1 < len(w) else ''
    if base in FIJO and base != 'dos': x['w'] = FIJO[base] + punt
    if base == 'dos' and nxt.startswith('dólar'): x['w'] = '2' + punt
    if base.lower() == 'haz' or base == 'Hace' and nxt == 'clic': x['w'] = ('Hacé' if base[0].isupper() else 'hacé') + punt
json.dump(w, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(len(w), ' '.join(x['w'] for x in w))
