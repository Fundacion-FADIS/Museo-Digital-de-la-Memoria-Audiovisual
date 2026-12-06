/* cargar-datos.js — abre assets/js/data.js fuera del navegador (con Node) para revisarlo.
   Lo usan revisar-datos.js y revision-semanal.js. No hace falta correrlo solo. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.resolve(__dirname, '..');
const DATA = path.join(RAIZ, 'assets', 'js', 'data.js');

/* Devuelve { museo, avisos, error }. Si data.js está mal escrito, «error» dice dónde. */
function cargarDatos() {
  const codigo = fs.readFileSync(DATA, 'utf8');
  const avisosConsola = [];
  const contexto = {
    console: {
      log() {}, info() {},
      warn(...a) { avisosConsola.push(a.join(' ')); },
      error(...a) { avisosConsola.push(a.join(' ')); }
    }
  };
  vm.createContext(contexto);
  try {
    new vm.Script(codigo + '\n;this.__museo = museoData;', { filename: 'data.js' }).runInContext(contexto, { timeout: 10000 });
  } catch (e) {
    /* la línea exacta del error (de la pila de Node) */
    const m = String(e.stack || '').match(/data\.js:(\d+)/);
    return { museo: null, avisos: [], error: (e.message || String(e)) + (m ? ' (línea ' + m[1] + ')' : '') };
  }
  const museo = contexto.__museo;
  return { museo, avisos: (museo && museo.avisos) || [], error: null, avisosConsola };
}

/* Todas las cadenas de texto de los datos que parecen archivos del sitio (assets/…) */
function archivosDe(obj, salida, donde) {
  salida = salida || []; donde = donde || '';
  if (typeof obj === 'string') {
    const t = obj.trim();
    if (/^assets\//.test(t) && /\.[a-z0-9]{2,5}(\?.*)?$/i.test(t)) salida.push({ ruta: t.replace(/[?#].*$/, ''), donde });
  } else if (Array.isArray(obj)) {
    obj.forEach((v, i) => archivosDe(v, salida, donde));
  } else if (obj && typeof obj === 'object') {
    Object.keys(obj).forEach(k => { if (typeof obj[k] !== 'function') archivosDe(obj[k], salida, donde || (obj.id != null && obj.secciones ? 'Sala ' + obj.id : '')); });
  }
  return salida;
}

/* Todos los enlaces web (http…) de los datos: videos de YouTube, Google Drive, fuentes… */
function enlacesDe(obj, salida) {
  salida = salida || [];
  if (typeof obj === 'string') { const t = obj.trim(); if (/^https?:\/\//i.test(t)) salida.push(t); }
  else if (Array.isArray(obj)) obj.forEach(v => enlacesDe(v, salida));
  else if (obj && typeof obj === 'object') Object.keys(obj).forEach(k => { if (typeof obj[k] !== 'function') enlacesDe(obj[k], salida); });
  return salida;
}

module.exports = { RAIZ, DATA, cargarDatos, archivosDe, enlacesDe };
