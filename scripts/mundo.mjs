// Genera la tarjeta de actividad del perfil: contribuciones del último año como puntos,
// con los colores de davidcruz.world. Se ejecuta cada día desde el workflow.
const user = process.env.GH_USER || 'notsenwy'
const token = process.env.GH_TOKEN
const query = `query($login: String!) { user(login: $login) {
  repositories(ownerAffiliations: OWNER, privacy: PUBLIC) { totalCount }
  contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } }
} }`
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'mi-mundo' },
  body: JSON.stringify({ query, variables: { login: user } }),
})
const { data } = await res.json()
const cal = data.user.contributionsCollection.contributionCalendar
const days = cal.weeks.flatMap((w) => w.contributionDays)

// rachas
let best = 0, run = 0
for (const d of days) { run = d.contributionCount > 0 ? run + 1 : 0; best = Math.max(best, run) }
let cur = 0
for (let i = days.length - 1; i >= 0; i--) {
  if (days[i].contributionCount > 0) cur++
  else if (i === days.length - 1) continue // hoy aún puede estar vacío
  else break
}
const max = Math.max(...days.map((d) => d.contributionCount))
const level = (n) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / Math.max(1, max)) * 4)))
const COLORS = ['#1c1c1c', '#5a2a12', '#9a4418', '#d9601f', '#ff7a3d']

const W = 1280, H = 360, X0 = 470, Y0 = 92, STEP = 14.4
let dots = ''
cal.weeks.forEach((w, wi) => w.contributionDays.forEach((d) => {
  const dow = new Date(d.date + 'T12:00:00Z').getUTCDay()
  const lv = level(d.contributionCount)
  const r = lv === 0 ? 2.2 : 3 + lv * 0.55
  dots += `<circle cx="${(X0 + wi * STEP).toFixed(1)}" cy="${(Y0 + dow * STEP * 2.1).toFixed(1)}" r="${r.toFixed(2)}" fill="${COLORS[lv]}"/>`
}))
const fmt = (n) => n.toLocaleString('es-ES')
const font = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
const stat = (y, num, label) => `<text x="72" y="${y}" fill="#f4f4f4" font-family="${font}" font-size="44" font-weight="700" letter-spacing="-1.5">${num}</text><text x="72" y="${y + 24}" fill="#f4f4f4" fill-opacity="0.5" font-family="${font}" font-size="13" font-weight="600" letter-spacing="2">${label}</text>`
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" rx="28" fill="#000"/>
<text x="72" y="62" fill="#ff7a3d" font-family="${font}" font-size="13" font-weight="700" letter-spacing="3">MI ÚLTIMO AÑO EN GITHUB</text>
${stat(128, fmt(cal.totalContributions), 'CONTRIBUCIONES')}
${stat(208, `${cur} ${cur === 1 ? 'día' : 'días'}`, 'RACHA ACTUAL')}
${stat(288, `${best} ${best === 1 ? "día" : "días"}`, "MEJOR RACHA")}
<g>${dots}</g>
<text x="${X0 - 6}" y="${H - 34}" fill="#f4f4f4" fill-opacity="0.35" font-family="${font}" font-size="12" letter-spacing="1">Se actualiza solo cada día · ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</text>
</svg>`
process.stdout.write(svg)
