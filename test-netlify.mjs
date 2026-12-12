import assert from 'node:assert/strict'
import handler from './netlify/functions/api.mjs'
async function api(path,data){
 const r=await handler(new Request('https://example.com/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{}))
 return r.json()
}
assert.equal((await api('schemes')).length,27)
process.env.GROQ_API_KEY='fake-credential'
assert.deepEqual(await api('config'),{available:true})
let calls=0,mode='ok'
global.fetch=async(url,opts)=>{
 if(String(url).endsWith('/robots.txt'))return new Response('User-agent: *\nDisallow: /private')
 if(String(url).includes('www.india.gov.in'))return new Response('<a href="https://www.myscheme.gov.in/search">Search</a><a href="https://www.myscheme.gov.in/find-scheme">Eligibility</a><a href="https://example.com">Ignore</a>',{headers:{'content-type':'text/html'}})
 if(String(url).includes('api.groq.com')){
  calls++
  assert.equal(opts.headers.Authorization,'Bearer fake-credential')
  assert.match(opts.body,/KYC form/)
  if(mode==='limit')return new Response('',{status:429})
  return Response.json({choices:[{message:{content:JSON.stringify({answer:'KYC form',ids:[mode==='ok'?10:12]})}}]})
 }
 return new Response('<p>PMUY Documents required KYC form</p>'+'text '.repeat(90),{headers:{'content-type':'text/html'}})
}
const ask=(q='PMUY documents',online=true)=>api('ask',{q,online})
assert.equal((await ask('PMUY documents',false)).web[0].state,'live')
assert.equal(calls,0)
assert.equal((await ask()).mode,'groq')
assert.equal((await ask('PMUY 1234567890')).mode,'private')
assert.equal((await ask('PM-KISAN')).mode,'local')
assert.equal(calls,1)
mode='limit'
assert.equal((await ask()).mode,'fallback')
mode='invalid'
assert.equal((await ask()).mode,'fallback')
assert.equal((await ask()).web[0].state,'cached')
console.log('Netlify handler tests passed')
for (const q of ['Now I am an car driver, any government schemes are available for me','I am a taxi driver','నేను కారు డ్రైవర్‌ని నాకు ఏ పథకాలు ఉన్నాయి','cab driver']) {
 const result=await api('ask',{q,online:true,context:[8]})
 assert.deepEqual(result.ids,[26])
 assert.ok(!result.answer.includes('Scholarship'))
}
for(const q of ['any government schemes are available for me','I am a photographer','weather today','hello','government schemes']){
 assert.deepEqual((await api('ask',{q,context:[8]})).ids,[],q)
}
for(const [q,id] of [['my father is a driver and I need a scholarship',1],['I am a farmer',0],['నాకు ఇల్లు కావాలి',2],['PMUY documents',10]]){
 assert.ok((await ask(q)).ids.includes(id),q)
}
console.log('Relevance tests passed')
const directoryResult=await ask('I am a photographer')
assert.equal(directoryResult.directory.search,'https://www.myscheme.gov.in/search')
assert.equal(directoryResult.directory.eligibility,'https://www.myscheme.gov.in/find-scheme')
assert.equal(directoryResult.directory.state,'retrieved')
assert.deepEqual(directoryResult.web,[])
assert.ok(!JSON.stringify(directoryResult.directory).includes('example.com'))
const {default:offline}=await import('./netlify/functions/api.mjs?offline')
global.fetch=async()=>{throw Error('offline')}
const response=await offline(new Request('https://example.org/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:'any schemes available?'})}))
const fallback=await response.json()
assert.equal(fallback.directory.state,'saved')
assert.equal(fallback.directory.search,directoryResult.directory.search)
console.log('Directory and fallback checks passed')
const {localize}=await import('./language.mjs')
for(const [lang,script,example] of [['hi',/[ऀ-ॿ]/,'मुझे गैस कनेक्शन चाहिए'],['ta',/[஀-௿]/,'எரிவாயு இணைப்பு வேண்டும்'],['te',/[ఀ-౿]/,'నాకు గ్యాస్ కనెక్షన్ కావాలి'],['en',/[a-z]/,'PMUY documents']]){
 const found=await api('ask',{q:example,online:false})
 assert.equal(found.ids[0],10)
 assert.match(found.answer.split(' — ')[1],script)
 const follow=await api('ask',{q:'PMUY documents',lang,online:false})
 assert.match(follow.answer.split(' — ')[1],script)
 for(const r of await api('schemes')){
  const row=localize(r,lang)
  for(const i of r[5]?[3,5,7,10]:[3])assert.match(row[i+(lang==='te'?1:0)],script)
 }
}
console.log('Four-language catalogue, screening and search tests passed')
