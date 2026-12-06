#!/usr/bin/env node
/* revisar-datos.js — revisa assets/js/data.js antes de publicar.

       node herramientas/revisar-datos.js

   · Si data.js está MAL ESCRITO (falta una coma, una comilla, una llave…), termina con error y dice la línea:
     el robot de GitHub NO publica, así el museo en internet nunca se rompe.
   · Si falta una foto, un video o un audio, o data.js avisa algo (lugar repetido, sección sin nombre…), lo
     anota como aviso, pero sí publica (la sala muestra un marco vacío en lugar de la foto). */
'use strict';
const fs = require('fs');
const path = require('path');
const { RAIZ, cargarDatos, archivosDe } = require('./cargar-datos');

const EN_GITHUB = !!process.env.GITHUB_ACTIONS;
const resumen = [];
const anotar = (tipo, txt) => {
  console.log((tipo === 'error' ? '✗ ' : '⚠ ') + txt);
  if (EN_GITHUB) console.log('::' + (tipo === 'error' ? 'error' : 'warning') + ' file=assets/js/data.js::' + txt.replace(/\n/g, ' '));
};

const r = cargarDatos();
if (r.error) {
  anotar('error', 'data.js tiene un error de escritura: ' + r.error + '. Revisa comas, comillas y llaves cerca de esa línea.');
  resumen.push('## ✗ data.js tiene un error', '', '`' + r.error + '`', '', 'No se publicó nada: el museo en internet sigue como estaba.');
  escribirResumen();
  process.exit(1);
}

const museo = r.museo;
const salas = (museo && museo.salas) || [];
if (!salas.length) { anotar('error', 'data.js no tiene salas.'); process.exit(1); }

/* archivos que faltan */
const faltan = [];
const vistos = new Set();
archivosDe(salas).forEach(({ ruta, donde }) => {
  if (vistos.has(ruta)) return; vistos.add(ruta);
  if (!fs.existsSync(path.join(RAIZ, decodeURI(ruta)))) faltan.push((donde ? donde + ': ' : '') + ruta);
});
faltan.forEach(f => anotar('aviso', 'No existe el archivo ' + f));
(r.avisos || []).forEach(a => anotar('aviso', a));

const obras = salas.reduce((n, s) => n + ((s.elementos && s.elementos.length) || 0), 0);
console.log('✓ data.js se lee bien: ' + salas.length + ' salas, ' + obras + ' obras, ' + vistos.size + ' archivos revisados.');
resumen.push('## ✓ data.js se lee bien', '', salas.length + ' salas · ' + obras + ' obras · ' + vistos.size + ' archivos revisados.');
if (faltan.length) resumen.push('', '### Archivos que no existen (' + faltan.length + ')', '', ...faltan.map(f => '- `' + f + '`'));
if ((r.avisos || []).length) resumen.push('', '### Avisos de data.js', '', ...r.avisos.map(a => '- ' + a));
escribirResumen();

function escribirResumen() {
  if (process.env.GITHUB_STEP_SUMMARY && !process.argv.includes('--silencioso')) {
    try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumen.join('\n') + '\n\n'); } catch (e) {}
  }
}
