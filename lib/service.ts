import { env } from 'cloudflare:workers'
import lotto from '../data/lotto.json'
import euro from '../data/euro.json'
import lottoPrompt from '../data/lottoPrompt.json'
import euroPrompt from '../data/euroPrompt.json'
import { config, isDraw, local, missing, pl, target, valid, type Game, type Row } from './calendar'
import { collect } from './source'
import type { Report, simulate } from './model'

export type Full = Report & { mc: ReturnType<typeof simulate>[] }
type Published = { nums: number[] }
const archives = { lotto, euro } as Record<Game, Row[]>
const db = () => env.DB!
export class Problem extends Error {}

export function readGame(game: unknown): Game {
  if (game !== 'lotto' && game !== 'euro') throw new Problem('Wybierz grę.')
  return game
}

async function history(game: Game): Promise<Row[]> {
  const { results } = await db().prepare('SELECT day,numbers FROM draws WHERE game=? ORDER BY day')
    .bind(game).all<{ day: string, numbers: string }>()
  return archives[game].concat(results.map(({ day, numbers }) => [day, ...JSON.parse(numbers)] as Row))
}

export async function published(game: Game) {
  const now = local()
  const upcoming = target(game, now)
  const [rows, records] = await Promise.all([
    history(game),
    db().prepare(`SELECT day, json_extract(result,'$.sets') AS sets,
      json_extract(result,'$.revision') AS revision, json_extract(result,'$.total') AS total,
      json_extract(result,'$.end') AS last_draw FROM forecasts WHERE game=? AND day<=? ORDER BY day DESC`)
      .bind(game, upcoming).all<{ day: string, sets: string, revision: string | null, total: number | null, last_draw: string | null }>(),
  ])
  const fresh = []
  for (const entry of records.results) {
    if (missing(game, rows, entry.day).length) continue
    const prior = rows.filter(row => row[0] < entry.day)
    if (entry.revision) {
      if (entry.revision !== await historyRevision(prior)) continue
    } else if (entry.total !== prior.length || entry.last_draw !== prior.at(-1)?.[0]) {
      continue
    }
    fresh.push(entry)
  }
  const saved = fresh.map(({ day, sets }) => ({ day, sets: (JSON.parse(sets) as Published[]).map(({ nums }) => ({ nums })) }))
  return { game, upcoming, now, rows, saved, sets: saved.find(entry => entry.day === upcoming)?.sets ?? null }
}

function normalize(game: Game, nums: number[]) {
  const split = config[game].k
  return [...nums.slice(0, split).sort((a, b) => a - b), ...nums.slice(split).sort((a, b) => a - b)]
}

export async function ownerArchive(game: Game) {
  const now = local()
  const day = target(game, now)
  const rows = await history(game)
  const prior = missing(game, rows, now.today)
  // After tonight's draw, its result becomes eligible at midnight.
  const due = day > now.today && isDraw(game, now.today) ? [...prior, now.today] : prior
  const links = new Map<string, string>()
  const found = due.length ? await collect(game, due, [], links) : new Map<string, number[]>()
  const statements = [...found].filter(([date, nums]) => due.includes(date) && valid(game, date, nums))
    .map(([date, nums]) => db().prepare('INSERT OR IGNORE INTO draws (id,game,day,numbers,source) VALUES (?,?,?,?,?)')
      .bind(game + date, game, date, JSON.stringify(normalize(game, nums)), links.get(date) ?? config[game].url))
  if (statements.length) await db().batch(statements)
  const updated = statements.length ? await history(game) : rows
  return {
    game, day, rows: updated,
    prompt: (game === 'lotto' ? lottoPrompt : euroPrompt).replace(/[….]{2,}/g, pl(day)),
    revision: await historyRevision(updated.filter(row => row[0] < day)),
  }
}

export async function historyRevision(rows: Row[]) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(rows)))
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function publishForecast(game: Game, input: { day?: unknown, sets?: unknown, revision?: unknown }) {
  const day = target(game)
  if (input.day !== day) throw new Problem('Termin losowania się zmienił. Pobierz wyniki i przelicz zestawy.')
  const rows = await history(game)
  const gaps = missing(game, rows, day)
  if (gaps.length > 0) throw new Problem('Brakuje wcześniejszych wyników. Odśwież archiwum.')
  const revision = await historyRevision(rows.filter(row => row[0] < day))
  if (input.revision !== revision) throw new Problem('Archiwum się zmieniło. Przelicz zestawy na aktualnych danych.')
  if (!Array.isArray(input.sets) || input.sets.length !== 3) throw new Problem('Potrzebne są trzy zestawy.')
  const sets = input.sets.map((nums: unknown) => {
    if (!Array.isArray(nums) || !valid(game, day, nums)) throw new Problem('Zestawy zawierają nieprawidłowe liczby.')
    return { nums: normalize(game, nums) }
  })
  if (new Set(sets.map(set => set.nums.join(','))).size !== 3) throw new Problem('Zestawy muszą się różnić.')
  // Repeated clicks with the same numbers leave the original publication intact.
  const key = game + day
  const result = JSON.stringify({ sets, revision })
  const created = new Date().toISOString()
  await db().prepare(`INSERT INTO forecasts (id,game,day,result,created) VALUES (?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET result=excluded.result,created=excluded.created,comment=NULL
    WHERE json_extract(forecasts.result,'$.revision') IS NOT json_extract(excluded.result,'$.revision')
      OR (SELECT COUNT(*) FROM json_each(excluded.result,'$.sets') incoming
        JOIN json_each(forecasts.result,'$.sets') existing ON incoming.key=existing.key
        WHERE json_extract(incoming.value,'$.nums')=json_extract(existing.value,'$.nums'))<>3`)
    .bind(key, game, day, result, created).run()
  return { day, sets }
}
