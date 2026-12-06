#!/usr/bin/env node
/* revision-semanal.js — revisa que todo lo del museo siga en pie. Lo corre solo el robot de GitHub cada lunes
   (.github/workflows/revision-semanal.yml), y deja el reporte en un «issue» del repositorio.

       node herramientas/revision-semanal.js            (también se puede correr a mano; necesita internet)

   Revisa:
     · Fotos, videos, audios y modelos que usa data.js: que el archivo exista.
     · Archivos y páginas que enlazan las páginas .html (src / href): que existan.
     · Videos de YouTube: que sigan publicados y se puedan ver dentro del museo.
     · Archivos de Google Drive: que sigan existiendo.
     · Enlaces a otros sitios (fuentes, créditos, redes): que respondan.
   Escribe el reporte en reporte-semanal.md y termina sin error aunque encuentre problemas (el robot abre el issue). */
'use strict';
const fs = require('fs');
const path = require('path');
const { RAIZ, cargarDatos, archivosDe, enlacesDe } = require('./cargar-datos');

const ESPERA_MS = 15000;
const problemas = { faltan: [], youtube: [], drive: [], enlaces: [], paginas: [] };
let revisados = { archivos: 0, youtube: 0, drive: 0, enlaces: 0 };

async function pedir(url, metodo) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ESPERA_MS);
  try {
    const r = await fetch(url, { method: metodo || 'GET', redirect: 'follow', signal: ctl.signal,
      headers: { 'user-agent': 'Mozilla/5.0 (revision semanal del Museo Digital de la Memoria Audiovisual)' } });
    return { estado: r.status, final: r.url };
  } catch (e) { return { estado: 0, error: e.name === 'AbortError' ? 'no respondió en 15 s' : (e.cause && e.cause.code) || e.message }; }
  finally { clearTimeout(t); }
}
async function enTandas(lista, n, fn) { for (let i = 0; i < lista.length; i += n) await Promise.all(lista.slice(i, i + n).map(fn)); }
const existe = ruta => fs.existsSync(path.join(RAIZ, decodeURI(ruta.replace(/[?#].*$/, ''))));

function idYouTube(u) {
  const m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/i);
  return m ? m[1] : null;
}
function idDrive(u) { const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/i); return m ? m[1] : null; }

(async function () {
  const r = cargarDatos();
  if (r.error) { escribir(['## ✗ data.js tiene un error de escritura', '', '`' + r.error + '`']); return; }
  const salas = r.museo.salas || [];

  /* 1. archivos de data.js */
  const vistos = new Set();
  archivosDe(salas).forEach(({ ruta, donde }) => {
    if (vistos.has(ruta)) return; vistos.add(ruta); revisados.archivos++;
    if (!existe(ruta)) problemas.faltan.push((donde ? donde + ': ' : '') + ruta);
  });

  /* 2. lo que enlazan las páginas .html */
  const paginas = fs.readdirSync(RAIZ).filter(f => f.endsWith('.html'));
  const externos = new Set();
  paginas.forEach(pg => {
    const html = fs.readFileSync(path.join(RAIZ, pg), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    for (const m of html.matchAll(/\b(?:src|href)=["']([^"'#][^"']*)["']/gi)) {
      const u = m[1].trim();
      if (/^(mailto:|tel:|javascript:|data:|\{|\$)/i.test(u)) continue;
      if (/^https?:\/\//i.test(u)) { externos.add(u); continue; }
      if (/^\/\//.test(u)) continue;
      revisados.archivos++;
      if (!existe(u)) problemas.paginas.push(pg + ' → ' + u);
    }
  });

  /* 3. videos y archivos en internet (de data.js) */
  const web = [...new Set(enlacesDe(salas).concat(enlacesDe({ e: r.museo.equipo, a: r.museo.apoyo })))];
  const yt = [...new Set(web.map(idYouTube).filter(Boolean))];
  const dr = [...new Set(web.map(idDrive).filter(Boolean))];
  web.filter(u => !idYouTube(u) && !idDrive(u)).forEach(u => externos.add(u));

  await enTandas(yt, 4, async id => {
    revisados.youtube++;
    const x = await pedir('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id));
    if (x.estado === 404 || x.estado === 400) problemas.youtube.push('https://youtu.be/' + id + ' — ya no existe o es privado');
    else if (x.estado === 401 || x.estado === 403) problemas.youtube.push('https://youtu.be/' + id + ' — no se permite verlo dentro de otros sitios (insertado desactivado)');
    else if (x.estado !== 200) problemas.youtube.push('https://youtu.be/' + id + ' — no se pudo revisar (' + (x.error || x.estado) + ')');
  });
  await enTandas(dr, 4, async id => {
    revisados.drive++;
    const x = await pedir('https://drive.google.com/file/d/' + id + '/view');
    if (x.estado === 404) problemas.drive.push('https://drive.google.com/file/d/' + id + ' — ya no existe');
    else if (x.final && /accounts\.google\.com|ServiceLogin/.test(x.final)) problemas.drive.push('https://drive.google.com/file/d/' + id + ' — pide iniciar sesión: compártelo como «Cualquier persona con el enlace»');
    else if (x.estado === 0 || x.estado >= 500) problemas.drive.push('https://drive.google.com/file/d/' + id + ' — no se pudo revisar (' + (x.error || x.estado) + ')');
  });

  /* 4. otros sitios */
  const otros = [...externos].filter(u => !/(googletagmanager|google-analytics|connect\.facebook|fonts\.(googleapis|gstatic)|aframe\.io|unpkg\.com|cdn\.jsdelivr|schema\.org|w3\.org)/i.test(u));
  await enTandas(otros, 5, async u => {
    revisados.enlaces++;
    let x = await pedir(u, 'HEAD');
    if (x.estado === 405 || x.estado === 403 || x.estado === 0) x = await pedir(u, 'GET');   /* hay sitios que no contestan HEAD */
    if (x.estado === 404 || x.estado === 410) problemas.enlaces.push(u + ' — la página ya no existe (' + x.estado + ')');
    else if (x.estado === 0) problemas.enlaces.push(u + ' — no respondió (' + x.error + ')');
    else if (x.estado >= 500) problemas.enlaces.push(u + ' — el sitio tiene un error (' + x.estado + ')');
  });

  const total = Object.values(problemas).reduce((n, l) => n + l.length, 0);
  const fecha = new Date().toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'long' });
  const md = [total ? '## ⚠ ' + total + ' cosa' + (total === 1 ? '' : 's') + ' por revisar' : '## ✓ Todo en orden', '',
    'Revisión del ' + fecha + ': ' + revisados.archivos + ' archivos, ' + revisados.youtube + ' videos de YouTube, ' + revisados.drive + ' archivos de Drive y ' + revisados.enlaces + ' enlaces a otros sitios.'];
  const seccion = (titulo, lista, ayuda) => { if (lista.length) md.push('', '### ' + titulo + ' (' + lista.length + ')', '', ayuda, '', ...lista.map(x => '- ' + x)); };
  seccion('Archivos que usa data.js y no existen', problemas.faltan, 'Sube el archivo con ese nombre exacto (mayúsculas cuentan) o corrige la ruta en `assets/js/data.js`.');
  seccion('Archivos que enlazan las páginas y no existen', problemas.paginas, 'Revisa el nombre del archivo o el enlace en esa página.');
  seccion('Videos de YouTube con problemas', problemas.youtube, 'En YouTube Studio: que el video sea Público u Oculto y que «Permitir insertar» esté activado; si se borró, cambia el enlace en data.js.');
  seccion('Archivos de Google Drive con problemas', problemas.drive, 'En Drive: Compartir › Acceso general › «Cualquier persona con el enlace».');
  seccion('Enlaces a otros sitios que fallan', problemas.enlaces, 'Algunos sitios fallan un rato y vuelven; si se repite la próxima semana, cambia o quita el enlace.');
  escribir(md, total);
})();

function escribir(md, total) {
  const texto = md.join('\n') + '\n';
  fs.writeFileSync(path.join(RAIZ, 'reporte-semanal.md'), texto);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, texto);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'problemas=' + (total || 0) + '\n');
  console.log(texto);
}
