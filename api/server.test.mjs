import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { createHandler } from './server.mjs'
async function withServer(fetcher, env, run) {
  const server = http.createServer(createHandler({ fetcher, env })); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}`
  const post = (path, body) => fetch(url + path, { method:'POST', headers:{ 'Content-Type':'application/json', 'X-LexiLab-Request':'1' }, body:JSON.stringify(body) })
  try { await run({ url, post }) } finally { await new Promise(resolve => server.close(resolve)) }
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers:{'Content-Type':'application/json'} })
test('读取词本并解析内容', async () => {
  const calls = []
  await withServer(async (url, init) => { calls.push({url:String(url),init}); return json(String(url).includes('?') ? {notepads:[{id:'abc-1',title:'英语',brief:''}]} : {notepad:{content:'# 第一章\napple\nbanana\napple'}}) }, {}, async ({post}) => {
    assert.equal((await (await post('/api/maimemo/notepads',{token:'test-token'})).json()).notepads[0].title,'英语')
    assert.deepEqual((await (await post('/api/maimemo/notepad',{token:'test-token',id:'abc-1'})).json()).words,['apple','banana'])
    assert.equal(calls[0].init.headers.Authorization,'Bearer test-token'); assert.ok(calls.every(x=>!x.init.method || x.init.method==='GET'))
  })
})
test('查询单词时合并个人释义和例句', async () => {
  await withServer(async url => json(String(url).includes('/vocabulary?') ? {voc:{id:'voc-1',spelling:'apple'}} : String(url).includes('/interpretations?') ? {interpretations:[{interpretation:'苹果'}]} : {phrases:[{phrase:'An apple.',interpretation:'一个苹果。'}]}), {}, async ({post}) => {
    const result=await (await post('/api/maimemo/word',{token:'token',word:'apple'})).json(); assert.equal(result.word.meaning,'苹果'); assert.equal(result.word.example,'An apple.')
  })
})
test('AI 判题发送题目并校验结果', async () => {
  let request
  await withServer(async (url,init)=>{request={url,...init};return json({choices:[{message:{content:JSON.stringify({verdict:'合适',explanation:'搭配自然。',suggestion:''})}}]})}, {AI_BASE_URL:'https://ai.example/v1',AI_MODEL:'test',AI_API_KEY:'secret'}, async ({post}) => {
    const response=await post('/api/ai/judge',{dimension:'语境理解',prompt:'Please ___ waste.',answer:'reduce',reference:'reduce'}); assert.equal(response.status,200); assert.equal((await response.json()).verdict,'合适'); assert.equal(request.url,'https://ai.example/v1/chat/completions'); assert.match(request.body,/reduce/)
  })
})
test('错误不会泄露凭证，未配置的 AI 不会请求上游', async () => {
  await withServer(async ()=>json({error:'secret'},401),{},async ({post,url})=>{const response=await post('/api/maimemo/notepads',{token:'secret'}); assert.equal(response.status,401); assert.doesNotMatch(await response.text(),/secret/); assert.equal((await fetch(url+'/api/config')).status,403); assert.equal((await post('/api/ai/judge',{})).status,503)})
  await withServer(async ()=>json({choices:[{message:{content:'无效'}}]}),{AI_BASE_URL:'https://ai.example/v1',AI_MODEL:'test',AI_API_KEY:'secret'},async ({post})=>{assert.equal((await post('/api/ai/judge',{dimension:'语境',prompt:'题目',answer:'答案'})).status,502)})
})
