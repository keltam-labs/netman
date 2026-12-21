import { readFile, writeFile, access } from 'node:fs/promises';
import { parse } from 'parse5';

const sections = [
	['docs/quickstart', 'Inicio rápido', 'Inicializa el proyecto, conecta el MCP, crea una feature y verifica un diagnóstico.'],
	['docs/directivas', 'Directivas', 'Sintaxis, ubicación y efecto de las directivas de netman.'],
	['docs/conceptos/reglas', 'Reglas ejecutables', 'Requisitos y prohibiciones que netman comprueba al generar.'],
	['docs/reglas/diagnosticos', 'Diagnósticos', 'Consulta códigos NT, causas y correcciones.'],
	['docs/cli', 'CLI', 'Comandos, flags y códigos de salida.'],
	['docs/mcp/desarrollo', 'MCP de desarrollo', 'Configuración stdio y contratos de las herramientas del agente.'],
	['docs/mcp', 'MCP de la aplicación', 'Expón operaciones HTTP y extensiones por MCP.'],
];

const children = (node) => node.childNodes ?? [];
const attr = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
const hasClass = (node, name) => attr(node, 'class')?.split(/\s+/).includes(name);
const plain = (node) => node.value ?? children(node).map(plain).join('');

function find(node, predicate) {
	if (predicate(node)) return node;
	for (const child of children(node)) {
		const match = find(child, predicate);
		if (match) return match;
	}
}

function fenced(code, language = '') {
	const fence = '`'.repeat(Math.max(2, ...[...code.matchAll(/`+/g)].map(([run]) => run.length)) + 1);
	return `\n\n${fence}${language}\n${code.trimEnd()}\n${fence}\n\n`;
}

function render(node, pageURL) {
	const tag = node.tagName;
	if (node.nodeName === '#text') return node.value.includes('\n') && !node.value.trim() ? '' : node.value.replace(/\s+/g, ' ');
	if (['script', 'style', 'svg', 'button', 'input', 'select', 'noscript'].includes(tag) ||
		attr(node, 'aria-hidden') === 'true' || attr(node, 'role') === 'tablist' ||
		['sr-only', 'nd-controls', 'nd-empty', 'nm-visually-hidden', 'nm-pg-list', 'nm-pg-placeholder',
			'nm-pg-actions', 'nm-progress', 'sl-anchor-link', 'nd-group-label'].some((name) => hasClass(node, name))) return '';

	const inner = () => children(node).map((child) => render(child, pageURL)).join('').trim();
	if (tag === 'li' && hasClass(node, 'nd-item')) {
		return children(node).map((child) => render(child, pageURL).trim()).filter(Boolean).join(' · ');
	}
	if (/^h[1-6]$/.test(tag)) return `\n\n${'#'.repeat(Number(tag[1]))} ${inner()}\n\n`;
	switch (tag) {
		case 'p': return `\n\n${inner()}\n\n`;
		case 'br': return '  \n';
		case 'strong': case 'b': return `**${inner()}**`;
		case 'em': case 'i': return `*${inner()}*`;
		case 'code': {
			const content = plain(node);
			const delimiter = content.includes('`') ? '`` ' : '`';
			return delimiter + content + [...delimiter].reverse().join('');
		}
		case 'pre': {
			const code = find(node, (child) => child.tagName === 'code') ?? node;
			const lines = children(code).filter((child) => hasClass(child, 'ec-line'));
			const content = lines.length
				? lines.map((line) => plain(find(line, (child) => hasClass(child, 'code')) ?? line)).join('\n')
				: plain(code);
			return fenced(content, attr(node, 'data-language') ?? '');
		}
		case 'a': {
			const label = inner();
			const href = attr(node, 'href');
			if (!label || !href || label === 'Ver como Markdown') return '';
			return `[${label}](${new URL(href, pageURL).href})`;
		}
		case 'ul': case 'ol': {
			const items = children(node).filter((child) => child.tagName === 'li');
			return '\n\n' + items.map((item, index) => {
				const marker = tag === 'ul' ? '- ' : `${index + 1}. `;
				return marker + render(item, pageURL).trim().replaceAll('\n', '\n' + ' '.repeat(marker.length));
			}).join('\n') + '\n\n';
		}
		case 'table': {
			const rows = children(node).flatMap((group) => children(group)).filter((row) => row.tagName === 'tr');
			const cells = rows.map((row) => children(row).filter((cell) => ['td', 'th'].includes(cell.tagName))
				.map((cell) => render(cell, pageURL).trim().replaceAll('|', '\\|').replace(/\s*\n\s*/g, ' ')));
			if (!cells.length) return '';
			cells.splice(1, 0, cells[0].map(() => '---'));
			return '\n\n' + cells.map((row) => '| ' + row.join(' | ') + ' |').join('\n') + '\n\n';
		}
		case 'blockquote': return '\n\n' + inner().split('\n').map((line) => '> ' + line).join('\n') + '\n\n';
		case 'summary': case 'figcaption': case 'dt': {
			const label = inner();
			return label ? `\n\n**${label}**\n\n` : '';
		}
		case 'label': return `\n- ${inner()}\n`;
		case 'span': return hasClass(node, 'nd-correction') ? '\n\n' + inner() : children(node).map((child) => render(child, pageURL)).join('');
		case 'section': case 'article': case 'header': case 'figure': case 'details': case 'div':
			return '\n' + children(node).map((child) => render(child, pageURL)).join('') + '\n';
		case 'template': return node.content ? render(node.content, pageURL) : '';
		default: return children(node).map((child) => render(child, pageURL)).join('');
	}
}

export function markdownPages() {
	let config;
	return {
		name: 'netman-markdown',
		hooks: {
			'astro:config:done': ({ config: resolved }) => { config = resolved; },
			'astro:build:done': async ({ dir, pages, logger }) => {
				const site = new URL(config.base.replace(/\/$/, '') + '/', config.site);
				const exported = new Set();
				for (const { pathname } of pages) {
					const path = pathname.replace(/^\/|\/$/g, '');
					const html = path === '404' ? '404.html' : `${path ? path + '/' : ''}index.html`;
					const tree = parse(await readFile(new URL(html, dir), 'utf8'));
					const main = find(tree, (node) => node.tagName === 'main');
					if (!main) continue; // Redirects do not have documentation content.
					const content = find(main, (node) => hasClass(node, 'sl-markdown-content'));
					const title = find(main, (node) => node.tagName === 'h1');
					if (!content || !title) continue;
					const pageURL = new URL(path ? path + '/' : '', site);
					const hero = find(main, (node) => hasClass(node, 'nm-hero-tagline'));
					const lead = hero ?? find(main, (node) => hasClass(node, 'nm-lead'));
					const actions = find(main, (node) => hasClass(node, 'nm-hero-actions'));
					const intro = lead ? plain(lead).trim() + '\n\n' : '';
					const links = hero && actions ? children(actions).map((action) => render(action, pageURL)).filter(Boolean).join(' · ') + '\n\n' : '';
					const body = render(content, pageURL)
						.split(/(^`{3,}[^\n]*\n[\s\S]*?^`{3,}$)/gm)
						.map((part, i) => i % 2 ? part : part.replace(/\n(?:[ \t]*\n){2,}/g, '\n\n'))
						.join('').trim();
					const output = path || 'index';
					await writeFile(new URL(output + '.md', dir), `# ${plain(title).trim()}\n\n${intro}${links}${body}\n`);
					exported.add(output);
				}
				for (const [path] of sections) {
					if (!exported.has(path)) throw new Error(`Falta la versión Markdown de ${path}`);
				}
				const index = sections.map(([path, title, description]) =>
					`- [${title}](${new URL(path + '/', site)}): ${description} [Markdown](${new URL(path + '.md', site)})`,
				).join('\n');
				await writeFile(new URL('llms.txt', dir), `# netman\n\n> Framework para APIs REST en Go, gratuito para uso comercial y con el código fuente disponible. Genera HTTP, OpenAPI y pruebas a partir de directivas y ofrece diagnósticos deterministas y un MCP de desarrollo.\n\n## Documentación\n\n${index}\n`);
				await access(new URL('index.md', dir));
				logger.info(`Exportadas ${exported.size} páginas Markdown y llms.txt.`);
			},
		},
	};
}
