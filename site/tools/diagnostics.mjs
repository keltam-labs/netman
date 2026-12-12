#!/usr/bin/env node
// Genera src/data/diagnostics.json con los códigos de diagnóstico de netman
// (NTxxx), su severidad y su título, desde el propio netman:
//
//   netman -explain all      la tabla de códigos y títulos;
//   netman -explain NT201    la severidad de cada uno ("NT201 (error): …").
//
// Lee las correcciones del registro de Go, compila cmd/netman una vez desde
// la raíz del repositorio y comprueba que el
// resultado coincide con la tabla del README (entre <!-- diagnostics:begin -->
// y <!-- diagnostics:end -->) y con su lista de avisos. Si no coincide,
// termina con 1 y no escribe nada.
//
// Uso: npm run diagnostics  (desde site/)

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, '..');
const repo = resolve(site, '..');
const out = join(site, 'src/data/diagnostics.json');

const env = { ...process.env, GOWORK: 'off', GOFLAGS: '' };
const tmp = mkdtempSync(join(tmpdir(), 'netman-diag-'));
const bin = join(tmp, 'netman');

function fail(msg) {
	console.error(`diagnostics: ${msg}`);
	rmSync(tmp, { recursive: true, force: true });
	process.exit(1);
}

try {
	execFileSync('go', ['build', '-o', bin, './cmd/netman'], { cwd: repo, env, stdio: 'inherit' });
} catch {
	fail('no se pudo compilar cmd/netman');
}

const run = (...args) => execFileSync(bin, args, { cwd: repo, env, encoding: 'utf8' });

/** Filas de la tabla del CLI y de la tabla del README, que incluye severidad. */
function parseTable(text, withSeverity = false) {
	const rows = [];
	for (const line of text.split('\n')) {
		const m = withSeverity
			? line.match(/^\|\s*(NT\d{3})\s*\|\s*(.+?)\s*\|\s*(error|aviso|retirado)\s*\|\s*$/)
			: line.match(/^\|\s*(NT\d{3})\s*\|\s*(.+?)\s*\|\s*$/);
		if (m) rows.push(withSeverity ? { code: m[1], title: m[2], severity: m[3] } : { code: m[1], title: m[2] });
	}
	return rows;
}

const table = parseTable(run('-explain', 'all'));
if (table.length === 0) fail('netman -explain all no devolvió ningún código');

const groups = [
	['NT0', 'Programa'],
	['NT1', 'Rutas y handlers'],
	['NT2', 'La petición (In)'],
	['NT3', 'Guards y middlewares'],
	['NT4', 'Arquitectura'],
	['NT5', 'MCP'],
	['NT9', 'Interno'],
];

const corrections = (() => {
	try {
		return JSON.parse(execFileSync('go', ['run', './site/tools/diagnostic-corrections'], {
			cwd: repo, env, encoding: 'utf8',
		}));
	} catch {
		fail('no se pudieron leer las correcciones del registro de Go');
	}
})();

const codes = table.map(({ code, title }) => {
	const line = run('-explain', code).split('\n')[0];
	const m = line.match(/^(NT\d{3}) \((error|warning|retired)\): (.*)$/);
	if (!m || m[1] !== code) fail(`salida inesperada de netman -explain ${code}: ${line}`);
	if (m[3] !== title) fail(`${code}: el título de -explain ${code} no es el de -explain all`);
	const group = groups.find(([p]) => code.startsWith(p))?.[1] ?? 'Otros';
	if (!corrections[code]) fail(`${code}: falta la corrección en el registro`);
	return { code, severity: m[2], title, group, correction: corrections[code] };
});

// Comprobación contra el README.
const readme = readFileSync(join(repo, 'README.md'), 'utf8');
const block = readme.match(/<!-- diagnostics:begin -->([\s\S]*?)<!-- diagnostics:end -->/);
if (!block) fail('el README no tiene la tabla entre <!-- diagnostics:begin --> y <!-- diagnostics:end -->');
const readmeRows = parseTable(block[1], true);
const a = JSON.stringify(readmeRows);
const b = JSON.stringify(codes.map(({ code, title, severity }) => ({
	code, title, severity: { retired: 'retirado', warning: 'aviso', error: 'error' }[severity],
})));
if (a !== b) fail('la tabla del README no coincide con netman -explain all');

const warningsLine = readme.match(/^((?:NT\d{3}, )*NT\d{3} y NT\d{3}) son avisos/m);
if (!warningsLine) fail('el README no tiene la línea "… son avisos"');
const readmeWarnings = warningsLine[1].match(/NT\d{3}/g).sort();
const warnings = codes.filter((c) => c.severity === 'warning').map((c) => c.code).sort();
if (JSON.stringify(readmeWarnings) !== JSON.stringify(warnings)) {
	fail(`los avisos del README (${readmeWarnings.join(', ')}) no son los de netman (${warnings.join(', ')})`);
}

// El módulo de instalación fija la versión que publica esta guía. El último
// tag alcanzable puede ser de otra línea de versiones.
const tutorialMod = readFileSync(join(site, 'tutorial/01-instalacion/go.mod'), 'utf8');
const version = tutorialMod.match(/^\s*(?:require )?github\.com\/keltam-labs\/netman\s+(v[^\s]+)/m)?.[1];
if (!version) fail('falta la versión de netman en el módulo del paso de instalación');

const data = {
	$comment: 'Generado por site/tools/diagnostics.mjs (npm run diagnostics): no editar a mano.',
	source: 'netman -explain',
	version,
	codes,
};
writeFileSync(out, JSON.stringify(data, null, '\t') + '\n');
rmSync(tmp, { recursive: true, force: true });
console.log(
	`diagnostics: ${codes.length} códigos (${warnings.length} avisos) en ${out.replace(site + '/', '')}; ` +
		'coinciden con el README',
);
