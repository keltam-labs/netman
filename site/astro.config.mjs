// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import { readFileSync } from 'node:fs';
import { access, readFile, writeFile } from 'node:fs/promises';
import { markdownPages } from './tools/markdown-pages.mjs';
import { tutorialSteps } from './src/data/tutorial-steps.mjs';

// Los códigos de diagnóstico, cuyas anclas (#nt201) pone DiagnosticsExplorer.
const diagnosticAnchors = new Set(
	JSON.parse(readFileSync(new URL('./src/data/diagnostics.json', import.meta.url), 'utf8')).codes.map(
		(c) => c.code.toLowerCase(),
	),
);

const base = '/netman';
const legacyRoutes = Object.entries(
	JSON.parse(readFileSync(new URL('./src/data/legacy-routes.json', import.meta.url), 'utf8')),
);

export default defineConfig({
	site: 'https://gucodero.github.io',
	base,
	trailingSlash: 'always',
	redirects: Object.fromEntries(legacyRoutes.map(([from, to]) => [from, base + to])),
	integrations: [
		{
			name: 'netman-legacy-redirects',
			hooks: {
				'astro:build:done': async ({ dir }) => {
					for (const [from, to] of legacyRoutes) {
						const file = new URL(from.slice(1) + 'index.html', dir);
						const html = await readFile(file, 'utf8');
						const refresh = `<meta http-equiv="refresh" content="0;url=${base}${to}">`;
						if (!html.includes(refresh)) throw new Error(`Redirección incorrecta: ${from}`);
						await access(new URL(to.slice(1) + 'index.html', dir));
						// Una redirección HTML pierde el fragmento de la URL anterior.
						const script = `<script>location.replace(${JSON.stringify(base + to)} + location.search + location.hash)</script>`;
						await writeFile(file, html.replace(refresh, script + refresh));
					}
				},
			},
		},
		markdownPages(),
		starlight({
			title: 'netman',
			description:
				'Documentación de netman: APIs REST en Go con directivas, diagnósticos y MCP de desarrollo.',
			logo: { src: './src/assets/gopher-logo.svg', alt: 'netman' },
			favicon: '/favicon.svg',
			defaultLocale: 'root',
			locales: { root: { label: 'Español', lang: 'es' } },
			lastUpdated: false,
			customCss: [
				'@fontsource-variable/inter',
				'@fontsource-variable/jetbrains-mono',
				'./src/styles/theme.css',
			],
			components: {
				ThemeProvider: './src/components/overrides/ThemeProvider.astro',
				Hero: './src/components/overrides/Hero.astro',
				Sidebar: './src/components/overrides/Sidebar.astro',
				PageTitle: './src/components/overrides/PageTitle.astro',
			},
			head: [{ tag: 'meta', attrs: { name: 'theme-color', content: '#0b0d17' } }],
			sidebar: [
				'docs/quickstart',
				{ label: 'Conceptos', items: ['docs/conceptos', 'docs/conceptos/estructura', 'docs/conceptos/peticion', 'docs/conceptos/mcp'] },
				{ label: 'Directivas y generación', items: ['docs/directivas', 'docs/directivas/generacion'] },
				{ label: 'Reglas y diagnósticos', items: ['docs/conceptos/reglas', 'docs/reglas/diagnosticos'] },
				'docs/cli',
				{
					label: 'MCP',
					items: ['desarrollo', '', 'exponer-rutas', 'autenticacion', 'ajustar-herramientas', 'extensiones', 'escrituras', 'errores-y-limites', 'propio', 'catalogo']
						.map((slug) => slug ? `docs/mcp/${slug}` : 'docs/mcp'),
				},
				{
					label: 'Tutorial',
					items: ['docs/tutorial', ...tutorialSteps.map((s, i) => ({
						label: `${i + 1}. ${s.title}`,
						slug: `docs/tutorial/${s.slug}`,
					}))],
				},
				'docs/modulo-de-referencia',
				{
					label: 'Referencia',
					items: [
						...['conceptos', 'estructura', 'peticion', 'modulos', 'guards-middlewares', 'configuracion', 'errores', 'pruebas', 'openapi', 'proyecto-existente'].map((slug) => `docs/guias/${slug}`),
						...['runtime', 'gen', 'json', 'dev', 'limites', 'versiones', 'licencia', 'agentes'].map((slug) => `docs/referencia/${slug}`),
					],
				},
			],
			plugins: [
				starlightLinksValidator({
					// El validador no ve las anclas que pone DiagnosticsExplorer: un
					// enlace a /netman/docs/reglas/diagnosticos/#nt201 se da por bueno
					// si el código existe, y si no, se valida (y falla).
					exclude: ({ link }) => {
						const m = link.match(/^\/netman\/docs\/reglas\/diagnosticos\/#(nt\d{3})$/);
						return m !== null && diagnosticAnchors.has(m[1]);
					},
				}),
			],
		}),
	],
});
