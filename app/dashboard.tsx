'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Copy, Check, History, LayoutGrid, Star, ExternalLink, Download, Info, LoaderCircle } from 'lucide-react'
import { config, pl, type Game, type Row } from '../lib/calendar'
import { SITE_NAME } from './site-name'

type Set = { nums: number[] }
export type PublishedDraw = { day: string, sets: Set[] }
export type OwnerControls = {
  game: Game
  day: string
  hasPublished: boolean
  onPublished: (draw: PublishedDraw) => void
  onArchiveUpdated: () => void
}
type Data = {
  game: Game
  upcoming: string
  now: { today: string }
  rows: Row[]
  sets: Set[] | null
  saved: PublishedDraw[]
}
const labels=['Zestaw główny','Alternatywa 1','Alternatywa 2']
const number=(n:number)=>n.toLocaleString('pl-PL').replace(/^(\d)(\d{3})$/,'$1 $2')
function date(d:string,year=false){const s=new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',weekday:'long',year:year?'numeric':undefined,timeZone:'Europe/Warsaw'});return s[0].toUpperCase()+s.slice(1)}
function Balls({a,g,small=false,primary=false}:{a:number[],g:Game,small?:boolean,primary?:boolean}){
 return <div className={'balls '+(small?'small ':'')+(primary?'mainballs':'')}>{a.map((v,i)=><span key={i} className={g==='euro'&&i>=5?'bonus':''}>{v}</span>)}</div>
}
function Hero({day,g,today}:{day:string,g:Game,today:string}){
 return <div className={'hero '+g}>
 <div className="art" aria-hidden="true"><div className="orbit"/><div className="orbit second"/><i>✦</i><i>✦</i><i>✦</i><b className="sphere purple"><em>{g==='lotto'?36:5}</em></b><b className="sphere pearl"><em>24</em></b><b className="sphere sun"><em>7</em></b></div>
 <div className="heroinfo"><div className="over"><CalendarDays size={16}/> Najbliższe losowanie</div>
 <h2>{date(day)}</h2><div className="when"><Clock3 size={16}/>{day===today?'Dziś, ':''}ok. {config[g].hour}<span/>{g==='euro'?'5 z 50 + 2 z 12':'6 z 49'}</div></div></div>
}
function HistoryPanel({data,full,open}:{data:Data,full:boolean,open:()=>void}){
 const [page,setPage]=useState(0),[filter,setFilter]=useState(''),[own,setOwn]=useState(false)
 const {game:g,rows,saved}=data
 const list=rows.filter(r=>r[0].startsWith(filter)&&(!own||saved.some(s=>s.day===r[0]))).reverse()
 const limit=full?12:5

 return <section className={'card history '+(full?'long':'')}>
 <div className="histhead"><h2><History size={21}/>{full?'Wyniki losowań':'Ostatnie losowania'}</h2>{full&&<button className="plain" onClick={()=>download(rows.map(r=>r.join(';')).join('\n'),g+'.csv') }><Download size={17}/>Pobierz CSV</button>}</div>

 {full&&<div className="filters"><label>Miesiąc <input type="month" value={filter} max={rows.at(-1)![0].slice(0,7)} min={rows[0][0].slice(0,7)} onChange={e=>{setFilter(e.target.value);setPage(0)}}/></label>{filter&&<button className="plain" onClick={()=>{setFilter('');setPage(0)}}>Wyczyść</button>}<label><input type="checkbox" checked={own} onChange={e=>{setOwn(e.target.checked);setPage(0)}}/> Tylko z opublikowanymi zestawami</label></div>}
 <div className="histbody">{list.slice(page*limit,(page+1)*limit).map(([d,...a],i)=>{
 const mine=full?saved.find(s=>s.day===d):null
 return <div className="hrow" key={d+i}><div className="hline"><div className="hdate">{date(d,true)}</div><Balls a={a} g={g} small/></div>
 {mine&&<details><summary>Sprawdź trafienia</summary>{mine.sets.map(({nums},j)=><div className="hit" key={j}>{labels[j]}<Balls a={nums} g={g} small/><strong>{nums.slice(0,config[g].k).filter(x=>a.slice(0,config[g].k).includes(x)).length}{g==='euro'?' + '+nums.slice(5).filter(x=>a.slice(5).includes(x)).length:''}</strong></div>)}</details>}</div>})}
 {!list.length&&<p>Brak wyników dla tego filtra.</p>}</div>
 {full?<div className="pager"><button className="icon" aria-label="Poprzednia strona" disabled={!page} onClick={()=>setPage(page-1)}><ChevronLeft/></button>{page+1} z {Math.max(1,Math.ceil(list.length/limit))}<button aria-label="Następna strona" className="icon" disabled={(page+1)*limit>=list.length} onClick={()=>setPage(page+1)}><ChevronRight/></button></div>:<button className="historylink" onClick={open}>Zobacz pełną historię</button>}
 </section>
}
function download(content:string,filename:string){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+content],{type:'text/plain;charset=utf-8'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

export default function Dashboard({ renderOwnerControls }: { renderOwnerControls?: (controls: OwnerControls) => ReactNode }) {
  const [game, setGame] = useState<Game>('lotto')
  const [tab, setTab] = useState<'pulpit' | 'historia'>('pulpit')
  const [data, setData] = useState<Data>()
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [copied, setCopied] = useState(-1)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    async function read() {
      try {
        const response = await fetch('/api?game=' + game + (refresh ? '&refresh=' + refresh : ''), { signal: controller.signal, cache: 'no-store' })
        if (!response.ok) throw new Error('Nie udało się odczytać wyników.')
        const result = await response.json() as Data
        if (!controller.signal.aborted) {
          setData(result)
          setError('')
        }
      } catch {
        if (!controller.signal.aborted) setError('Nie udało się odczytać wyników. Odśwież stronę.')
      }
    }
    void read()
    const timer = setInterval(read, 60000)
    window.addEventListener('focus', read)
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener('focus', read) }
  }, [game, refresh])
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current) }, [])

  async function copy(nums: number[], index: number) {
    const value = game === 'lotto' ? nums.join(', ') : nums.slice(0, 5).join(', ') + ' + ' + nums.slice(5).join(', ')
    try {
      await navigator.clipboard.writeText(value)
      setCopied(index)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(-1), 2000)
    } catch { window.prompt('Skopiuj zestaw', value) }
  }
  const gameData = data?.game === game ? data : undefined

  function refreshResults() {
    setRefresh(Date.now())
  }

  function showPublished(draw: PublishedDraw) {
    setData(current => {
      if (!current || current.game !== game) return current
      const saved = [draw, ...current.saved.filter(item => item.day !== draw.day)]
      return { ...current, saved, sets: current.upcoming === draw.day ? draw.sets : current.sets }
    })
    refreshResults()
  }

  return <>
    <header><div className="bar">
      <button className="brand" onClick={() => setTab('pulpit')}><img src="/favicon.svg" alt="" width="39" height="39"/><span>{SITE_NAME}</span></button>
      <nav>
        {renderOwnerControls && <a className="public-view" href="/">Strona publiczna</a>}
        <button className={tab === 'pulpit' ? 'on' : ''} aria-current={tab === 'pulpit' ? 'page' : undefined} onClick={() => setTab('pulpit')}><LayoutGrid size={18}/>Zestawy</button>
        <button className={tab === 'historia' ? 'on' : ''} aria-current={tab === 'historia' ? 'page' : undefined} onClick={() => setTab('historia')}><History size={18}/>Historia</button>
      </nav>
    </div></header>
    <main>
      <div className="headline">
        <h1>{tab === 'pulpit' ? 'Zestawy na kolejne losowanie' : 'Historia losowań'}</h1>
        <div className="switch">{(['lotto', 'euro'] as const).map(item =>
          <button key={item} aria-pressed={item === game} className={item === game ? 'chosen' : ''} onClick={() => { setGame(item); setCopied(-1) }}>
            {item === 'lotto' ? <span className="gold"/> : <Star size={18} fill="#ffbf29" stroke="#f1ad15"/>}{config[item].name}
          </button>)}</div>
      </div>
      {error && <div className="message warn" role="alert">{error}</div>}
      {!gameData && !error && <div className="loading"><LoaderCircle className="spin"/>Wczytuję wyniki…</div>}
      {gameData && tab === 'pulpit' && <div className="grid">
        <section className="card ticket">
          <Hero day={gameData.upcoming} g={game} today={gameData.now.today}/>
          <div className="picks">
            {gameData.sets?.map(({ nums }, index) => <div className="pick" key={index}>
              <div className="label">{index === 0 && <Star fill="currentColor" size={16}/>}{labels[index]}</div>
              <div className="pickline"><Balls a={nums} g={game} primary={index === 0}/>
                <button className="icon" aria-label={'Kopiuj zestaw ' + (index + 1)} onClick={() => copy(nums, index)}>{copied === index ? <Check color="#168156"/> : <Copy/>}</button></div>
            </div>) ?? <div className="empty"><Clock3/><h2>Oczekujemy na publikację zestawów</h2><p>Zestawy pojawią się po uzupełnieniu wszystkich wcześniejszych wyników.</p></div>}
          </div>
        </section>
        <HistoryPanel key={game} data={gameData} full={false} open={() => setTab('historia')}/>
      </div>}
      {gameData && tab === 'historia' && <HistoryPanel key={game} data={gameData} full open={() => setTab('pulpit')}/>}
      {gameData && <div className="status"><div>W archiwum {number(gameData.rows.length)} losowań · do {pl(gameData.rows.at(-1)![0])}</div>
        <a href={config[game].url} target="_blank" rel="noreferrer">Oficjalne wyniki <ExternalLink size={15}/></a></div>}
      {gameData && tab === 'pulpit' && renderOwnerControls?.({
        game, day: gameData.upcoming, hasPublished: Boolean(gameData.sets),
        onPublished: showPublished, onArchiveUpdated: refreshResults,
      })}
      <footer><span><Info size={15}/>Każda poprawna kombinacja ma taką samą szansę w uczciwym losowaniu.</span></footer>
    </main>
  </>
}
