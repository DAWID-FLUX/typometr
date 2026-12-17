'use client'

import { useState } from 'react'
import { config, missing, pl, type Game, type Row } from '../../lib/calendar'
import { analyze, names, simulate } from '../../lib/model'
import type { Full } from '../../lib/service'
import Analysis from '../analysis'
import type { OwnerControls, PublishedDraw } from '../dashboard'

type Archive = { game: Game, day: string, rows: Row[], revision: string, prompt: string }
type Draft = { revision: string, report: Full, prompt: string }
const titles = ['Zestaw główny', 'Alternatywa 1', 'Alternatywa 2']

async function request<T>(body: object): Promise<T> {
  const res = await fetch('/publikuj/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  const data = await res.json() as { error?: string }
  if (!res.ok) throw new Error(data.error)
  return data as unknown as T
}

export default function Generator({ game, day, hasPublished, onPublished, onArchiveUpdated }: OwnerControls) {
  const [draft, setDraft] = useState<Draft>()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [published, setPublished] = useState('')
  const [showReport, setShowReport] = useState(false)
  const [showPrompt, setShowPrompt] = useState(false)
  const pool = config[game]

  async function generate() {
    setError('')
    setPublished('')
    setDraft(undefined)
    setBusy('Pobieram archiwum…')
    try {
      const archive = await request<Archive>({ game, action: 'archive' })
      onArchiveUpdated()
      if (archive.day !== day) return
      const gaps = missing(game, archive.rows, archive.day)
      if (gaps.length) {
        throw new Error('Oczekuję na wyniki z ' + gaps.map(pl).join(', ') + '. Spróbuj ponownie po publikacji losowania.')
      }
      setBusy('Liczę w przeglądarce…')
      await new Promise(resolve => setTimeout(resolve, 50))
      const report = analyze(game, archive.day, archive.rows)
      const mc = names.map((_, model) => simulate(report, model))
      setDraft({ revision: archive.revision, prompt: archive.prompt, report: { ...report, mc } })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Błąd obliczeń.')
    } finally {
      setBusy('')
    }
  }

  async function publish() {
    if (!draft) return
    setBusy('Publikuję…')
    setError('')
    try {
      const { report, revision } = draft
      const draw = await request<PublishedDraw>({ action: 'publish', game, day: report.day, sets: report.sets.map(set => set.nums), revision })
      onPublished(draw)
      setPublished('Zestawy na ' + pl(report.day) + ' są opublikowane.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Błąd publikacji.')
    } finally {
      setBusy('')
    }
  }

  return <div className="owner-generator">
    <section className="card analysis generator-controls" aria-labelledby="owner-tools">
      <div className="histhead"><h2 id="owner-tools">Panel właściciela · {pool.name}</h2></div>
      {hasPublished
        ? <p>Zestawy na {pl(day)} są opublikowane i widoczne powyżej. Po losowaniu pojawi się przycisk dla kolejnego terminu.</p>
        : <p>Po pobraniu wszystkich wcześniejszych wyników przeliczysz trzy zestawy na {pl(day)} w tej przeglądarce.</p>}
      {draft && <p>Obliczenia objęły {draft.report.total.toLocaleString('pl-PL')} losowań. Ostatni uwzględniony wynik pochodzi z {pl(draft.report.end)}.</p>}
      {draft && <div className="localsets">{draft.report.sets.map(({ nums }, index) =>
        <div className="hrow" key={index}><div className="hdate">{titles[index]}</div>
          <div className="balls small">{nums.map((num, position) =>
            <span className={position >= pool.k ? 'bonus' : ''} key={position}>{num}</span>)}</div>
        </div>)}</div>}
      <div className="generator-buttons">
        {!hasPublished && <button className="primary" type="button" disabled={!!busy} onClick={generate}>
          {busy || 'Generuj zestawy ' + pool.name}
        </button>}
        {draft && !hasPublished && <button className="primary" type="button" disabled={!!busy} onClick={publish}>Opublikuj zestawy</button>}
      </div>
      {draft && <button className="plain" type="button" onClick={() => setShowReport(!showReport)}>{showReport ? 'Zwiń raport' : 'Pokaż raport statystyczny'}</button>}
      {error && <div className="message warn" role="alert">{error}</div>}
      {published && <div className="message" role="status">{published}</div>}
    </section>
    {draft && showReport && <Analysis key={game} r={draft.report} comment={null} showPrompt={() => setShowPrompt(!showPrompt)}/>}
    {draft && showReport && showPrompt && <section className="card analysis"><h3>Prompt {pool.name}</h3><pre>{draft.prompt}</pre></section>}
  </div>
}
