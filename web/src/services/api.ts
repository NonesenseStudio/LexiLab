import axios from 'axios'
import type { Word } from '../data'
const client = axios.create({ baseURL: '/api', timeout: 35000, headers: { 'X-LexiLab-Request': '1' } })
export function messageFor(error: unknown): string {
  if (axios.isAxiosError(error)) return typeof error.response?.data?.error === 'string' ? error.response.data.error : '无法连接服务，请检查本地服务是否已启动。'
  return '操作失败，请稍后重试。'
}
export type Notepad = { id: string; title: string; brief: string }
export type Judgment = { verdict: string; explanation: string; suggestion: string }
export async function getConfig() { return (await client.get<{ aiConfigured: boolean }>('/config')).data }
export async function getNotepads(token: string, offset: number) { return (await client.post<{ notepads: Notepad[] }>('/maimemo/notepads', { token, offset })).data.notepads }
export async function getNotepadWords(token: string, id: string) { return (await client.post<{ words: string[] }>('/maimemo/notepad', { token, id })).data.words }
export async function getWord(token: string, word: string) { return (await client.post<{ word: Word }>('/maimemo/word', { token, word })).data.word }
export async function judge(data: { dimension: string; prompt: string; answer: string; reference: string; usage: string; translation: string }) { return (await client.post<Judgment>('/ai/judge', data)).data }
