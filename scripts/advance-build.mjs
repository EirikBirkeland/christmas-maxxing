import { readFileSync, writeFileSync } from 'node:fs'

// The checked-in page carries the counter, including when building offline.
const page = new URL('../index.html', import.meta.url)
const html = readFileSync(page, 'utf8')
const counter = /<span id="build">Versjon (\d+)<\/span>/
const match = html.match(counter)
if (!match) throw new Error('Missing build number in index.html')
const next = String(Number(match[1]) + 1).padStart(4, '0')
writeFileSync(page, html.replace(counter, `<span id="build">Versjon ${next}</span>`))
console.log('Build', next)
