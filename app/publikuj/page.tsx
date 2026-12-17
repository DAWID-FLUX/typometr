import { chatGPTSignInPath, getChatGPTUser } from '../chatgpt-auth'
import { ownerSession } from '../../lib/owner'
import OwnerDashboard from './owner-dashboard'
import { SITE_NAME } from '../site-name'

export const dynamic = 'force-dynamic'

export default async function Panel() {
  const user = await getChatGPTUser()
  if (!await ownerSession(user)) {
    return <main className="generator"><section className="card analysis">
      <div className="histhead"><h2>{SITE_NAME}</h2></div>
      <p>Zaloguj się na konto właściciela, aby przeglądać i publikować zestawy.</p>
      <p><a target="_top" href={chatGPTSignInPath('/publikuj')}>Zaloguj się przez ChatGPT</a></p>
      <p><a href="/">Wróć do wyników</a></p>
    </section></main>
  }
  return <OwnerDashboard/>
}
