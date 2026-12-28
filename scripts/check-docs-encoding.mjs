import { readdirSync, readFileSync } from 'node:fs'

const files = [
  'AGENTS.md',
  ...readdirSync('docs').filter((name) => name.endsWith('.md')).map((name) => `docs/${name}`),
]

const checks = [
  ['mojibake (codificación doble o incorrecta)', /Ã|Â|├│|┬뿯|뿯|â€|â†|ï¿½/],
  ['escapados Markdown rotos', /\\\\\\\*|\\\[[ x]\]|\\---/],
  ['texto con signos de interrogación corruptos', /Sesi\?n|m\?s|d\?as?|ejecuci\?n|secci\?n|verificaci\?n|revisi\?n/],
]

let failures = 0
for (const file of files) {
  const bytes = readFileSync(file)
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    console.error(`✗ ${file}: no es UTF-8 válido`)
    failures++
    continue
  }

  const issues = checks.filter(([, re]) => re.test(text)).map(([label]) => label)
  if (text.startsWith('\uFEFF') || text.includes('\uFFFD')) issues.push('BOM o caracter de reemplazo')
  if ([...text].some((c) => {
    const code = c.codePointAt(0)
    return code < 32 && code !== 9 && code !== 10 && code !== 13
  })) issues.push('caracteres de control')

  const crlf = (text.match(/\r\n/g) || []).length
  const lfOnly = (text.match(/(?<!\r)\n/g) || []).length
  if (crlf && lfOnly) issues.push('saltos de línea mezclados (CRLF y LF)')

  if (issues.length) {
    console.error(`✗ ${file}: ${issues.join('; ')}`)
    failures++
  } else {
    console.log(`✓ ${file}: UTF-8 limpio`)
  }
}

if (failures) {
  console.error('\nCorregí la codificación con UTF-8 antes de continuar (no uses Set-Content/Out-File de PowerShell 5.1).')
  process.exit(1)
}
console.log(`\n${files.length} archivos Markdown en UTF-8 limpio`)
