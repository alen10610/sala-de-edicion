// Cola de pedidos para Claude: datos/cola.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import { enDatos } from './ajustes.js';
const COLA = enDatos('cola.json');

export const alAgregar = []; // funciones que se enteran de cada pedido nuevo (trabajo.js)

export function leerCola() {
  if (!fs.existsSync(COLA)) return [];
  return JSON.parse(fs.readFileSync(COLA, 'utf8'));
}

export function guardarCola(cola) {
  fs.writeFileSync(COLA, JSON.stringify(cola, null, 2), 'utf8');
}

export function agregarPedido(pedido) {
  const cola = leerCola();
  // Si la misma pieza ya está pendiente, se reemplaza por el pedido nuevo
  // (solo pedidos sobre una pieza existente; los pedidos de crear nunca se pisan).
  const resto = cola.filter(
    (p) => !(pedido.pieza && p.estado === 'pendiente' && p.proyecto === pedido.proyecto && p.pieza === pedido.pieza),
  );
  const nuevo = { id: crypto.randomUUID(), estado: 'pendiente', fecha: new Date().toISOString(), ...pedido };
  resto.push(nuevo);
  fs.writeFileSync(COLA, JSON.stringify(resto, null, 2), 'utf8');
  for (const avisar of alAgregar) avisar(nuevo);
  return nuevo;
}

// Cancelar un pedido que todavía no se empezó.
export function cancelarPedido(id) {
  const cola = leerCola();
  const pedido = cola.find((p) => p.id === id);
  if (!pedido) throw new Error('Pedido no encontrado');
  if (pedido.estado !== 'pendiente') throw new Error('Ese pedido ya se está procesando');
  fs.writeFileSync(COLA, JSON.stringify(cola.filter((p) => p.id !== id), null, 2), 'utf8');
  return { ok: true };
}
