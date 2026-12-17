import { env } from 'cloudflare:workers'
import { getChatGPTUser } from '../app/chatgpt-auth'

export async function ownerSession(user: Awaited<ReturnType<typeof getChatGPTUser>>) {
  const ownerEmail = env.TYPOMETR_OWNER_EMAIL?.trim().toLowerCase()
  return Boolean(ownerEmail && user && ownerEmail === user.email.trim().toLowerCase())
}
