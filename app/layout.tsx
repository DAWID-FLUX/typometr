import './globals.css'
import { SITE_NAME } from './site-name'
export const metadata={title:SITE_NAME + ' | Lotto i Eurojackpot',description:'Twoje zestawy liczb, archiwum losowań i analiza modeli statystycznych.',icons:{icon:'/favicon.svg'}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="pl"><body>{children}</body></html>}
