import { published, readGame } from '../../lib/service'
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  try {
    const game = readGame(new URL(req.url).searchParams.get('game'))
    return Response.json(await published(game), { headers: { 'Cache-Control': 'public, max-age=15' } })
  } catch {
    return Response.json({ error: 'Nie udało się odczytać wyników.' }, { status: 400 })
  }
}
