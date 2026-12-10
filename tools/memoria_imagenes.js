#!/usr/bin/env node
/**
 * Memoria de imágenes por nivel.   (npm run memoria)
 * El peso del archivo NO es lo que gasta el celular al jugar: cada imagen se DECODIFICA en memoria como ancho × alto × 4 bytes
 * (un fondo de 2172×724 son 6,3 MB aunque el archivo pese 150 KB). Si la suma pasa de lo que aguanta el equipo, el juego se
 * traba o la pestaña se cierra sola. Este informe calcula esa memoria con las medidas del banco de arte (assets/banco-arte.json).
 *
 * Mide: cada nivel (lo de precache.json → niveles), cada juego de cuadros de héroe, y las imágenes más grandes.
 * Falla si un nivel pasa su límite de tools/presupuesto.json → "memoria_nivel_mb" (súbelo a propósito si el nivel crece de verdad).
 * Antes de este arreglo, al abrir index.html se decodificaban los DOS héroes (Sakura + Antarez ≈ 100 MB) aunque solo se usa uno.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { crear } = require('../engine/core/banco-arte.js');

const RAIZ = path.resolve(__dirname, '..');
const lim = JSON.parse(fs.readFileSync(path.join(__dirname, 'presupuesto.json'), 'utf8'));
const pre = JSON.parse(fs.readFileSync(path.join(RAIZ, 'precache.json'), 'utf8'));
const banco = crear(JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/banco-arte.json'), 'utf8')));

const base = u => u.replace(/\.(png|webp|jpe?g|gif|svg)$/i, '');
const dim = new Map();                       // ruta sin extensión → [w, h]
for (const e of banco.items) for (const u of banco.urls(e)) dim.set(base(u), [e.w, e.h]);
const mbDe = u => { const d = dim.get(base(u)); return d ? d[0] * d[1] * 4 / 1048576 : 0; };
const esImg = u => /\.(png|webp|jpe?g|gif)$/i.test(u);
const unicas = L => { const v = new Set(); return L.filter(u => esImg(u) && !v.has(base(u)) && v.add(base(u))); };

const HEROES = {
  'Sakura para JUGAR (mitad de tamaño, frames_juego)': 'assets/characters/sakura_assets/sakura/frames_juego/',
  'Sakura para menú e intro (tamaño completo, frames)': 'assets/characters/sakura_assets/sakura/frames/',
  'Antarez (cuadros del nivel 1)': 'assets/characters/antarez/',
  'Antarez (cuadros procesados)': 'assets/characters/antarez_sprites_procesados/',
  'Sakura del nivel 3 (runner)': 'assets/nivel3/heroe/sakura/',
};
const filas = []; let fallos = 0;
const fmt = n => n.toFixed(1).padStart(7) + ' MB';

console.log('\nMEMORIA DE IMÁGENES YA DECODIFICADAS (ancho × alto × 4 bytes)\n');
console.log('Por nivel (solo lo listado en precache.json; el héroe se suma aparte):');
for (const [n, L] of Object.entries(pre.niveles || {})) {
  const us = unicas(L), t = us.reduce((s, u) => s + mbDe(u), 0);
  const tope = (lim.memoria_nivel_mb || {})[n];
  const ok = tope === undefined || t <= tope; if (!ok) fallos++;
  console.log(`${ok ? '✓' : '✗'} ${n.padEnd(8)} ${String(us.length).padStart(4)} imágenes ${fmt(t)}${tope !== undefined ? `   (límite ${tope} MB)` : ''}`);
  const top = us.map(u => [mbDe(u), u]).sort((a, b) => b[0] - a[0]).slice(0, 3);
  for (const [m, u] of top) console.log(`           · ${m.toFixed(1).padStart(5)} MB  ${u}`);
}
console.log('\nHéroes (lo que se suma cuando ese héroe está en juego):');
const todas = unicas(pre.activos || []);
for (const [nombre, pref] of Object.entries(HEROES)) {
  const us = todas.filter(u => u.startsWith(pref));
  if (us.length) console.log(`  ${nombre.padEnd(48)} ${String(us.length).padStart(4)} cuadros ${fmt(us.reduce((s, u) => s + mbDe(u), 0))}`);
}
const mayores = todas.map(u => [mbDe(u), u]).sort((a, b) => b[0] - a[0]).slice(0, 8);
console.log('\nLas 8 imágenes que más memoria ocupan:');
for (const [m, u] of mayores) console.log(`  ${m.toFixed(1).padStart(5)} MB  ${(dim.get(base(u)) || []).join('×').padEnd(10)} ${u}`);

if (fallos) { console.error(`\n✗ ${fallos} nivel(es) pasan su límite de memoria (tools/presupuesto.json → memoria_nivel_mb).`); process.exit(1); }
console.log('\n✓ Dentro del límite de memoria');
