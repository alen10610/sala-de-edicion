import { Lightbulb, ThumbsDown, ThumbsUp, TriangleAlert } from 'lucide-react';

export const TIPOS = [
  { id: 'idea', texto: 'Tengo una idea', icono: Lightbulb, corto: 'Idea', guia: '¿Qué te gustaría que la Sala pueda hacer? Contá para qué lo usarías.' },
  { id: 'me-gusto', texto: 'Algo me gustó', icono: ThumbsUp, corto: 'Me gustó', guia: '¿Qué te gustó y cómo te ayudó?' },
  { id: 'no-me-gusto', texto: 'Algo no me gustó', icono: ThumbsDown, corto: 'No me gustó', guia: '¿Qué no te gustó? Contá cómo te gustaría que sea.' },
  { id: 'falla', texto: 'Algo no funciona', icono: TriangleAlert, corto: 'Falla', guia: '¿Qué estabas haciendo y qué pasó? Si apareció un mensaje, copialo acá.' },
];
