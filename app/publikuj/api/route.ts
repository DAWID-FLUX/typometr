import { getChatGPTUser } from '../../chatgpt-auth'
import { ownerSession } from '../../../lib/owner'
import { ownerArchive, publishForecast, readGame, Problem } from '../../../lib/service'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if (!await ownerSession(await getChatGPTUser()) ||
    (origin && new URL(req.url).origin !== origin) ||
    req.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ error: 'Zaloguj się na konto właściciela Typometru.' }, { status: 403 })
  }
  if (!req.headers.get('content-type')?.includes('application/json')) {
    return Response.json({ error: 'Nieprawidłowy format danych.' }, { status: 415 })
  }
  try {
    const raw = await req.text()
    if (raw.length > 4096) throw new Problem('Za dużo danych do zapisania.')
    const { game: inputGame, action, day, sets, revision } = JSON.parse(raw)
    const game = readGame(inputGame)
    let result
    if (action === 'archive') result = await ownerArchive(game)
    else if (action === 'publish') result = await publishForecast(game, { day, sets, revision })
    else throw new Problem('Wybierz operację.')
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    if (!(error instanceof Problem)) console.error(error)
    return Response.json({ error: error instanceof Problem ? error.message : 'Operacja się nie udała.' }, { status: 400 })
  }
}
