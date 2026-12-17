'use client'

import Dashboard from '../dashboard'
import Generator from './generator'

export default function OwnerDashboard() {
  return <Dashboard renderOwnerControls={controls => <Generator key={controls.game + controls.day} {...controls}/>}/>
}
