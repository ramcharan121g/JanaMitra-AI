import {detect,localize} from './language.mjs'
import topics from './topics.json' with {type:'json'}
import model from './classifier.json' with {type:'json'}
const {rows,aliases,labels,bias,vocab,idf,weights}=model
function score(text){
 const counts=new Map()
 for(let n=2;n<=5;n++)for(let j=0;j+n<=text.length;j++){
   const k=vocab[text.slice(j,j+n)]
   if(Number.isInteger(k))counts.set(k,(counts.get(k)||0)+1)
 }
 let norm=0
 for(const [k,count] of counts){
   const feature=(1+Math.log(count))*idf[k]
   counts.set(k,feature)
   norm+=feature*feature
 }
 return weights.map((w,i)=>{
   let value=0
   for(const [k,f] of counts)value+=w[k]*f
   return bias[i]+value/(Math.sqrt(norm)||1)
 })
}
export function ask({q,context=[],te=false,lang=detect(q,te?"te":"en")}){
 q=q.trim().toLowerCase().replace(/\s+/g,' ')
 te=lang==='te'
 const words=q.split(' ')
 const scores=[q,...new Set(words)].map(score)
 const ranked=labels.map((label,i)=>[label,Math.max(...scores.map(s=>s[i]))]).sort((a,b)=>b[1]-a[1])
 const keys=new Set(q.match(/[a-z]+/g)||[])
 const supported=Object.keys(topics).filter(c=>topics[c].some(w=>/^[a-z]+$/.test(w)?keys.has(w):q.includes(w)))
 const docs=/दस्तावेज|कागज|प्रमाणपत्र|ஆவண|சான்று|\b(?:docs?|documents?|papers?|patralu)\b|పత్ర|డాక్యు|కాగిత|ధ్రువ|సర్టిఫికెట్/.test(q)
 const worker=supported.includes('Worker')
 const driver=/\b(?:drivers?|cab|taxi|rickshaw|chauffeur|auto)\b|డ్రైవర|టాక్సీ|ఆటో|క్యాబ్|కారు నడుపు/.test(q)
 const names={'pmay':[2,7],'pmjay':[3],'pm-jay':[3],'pm-kisan':[0],'pm kisan':[0],'nps':[24,25],'mgnrega':[15],'pmfby':[6],'kcc':[12],'rbsk':[19],'pm svanidhi':[17],'pm vishwakarma':[16],'pm surya ghar':[18],'ayushman':[3],'pmay-g':[7],'pmay-u':[2]}
 let ids=Object.keys(aliases).filter(i=>aliases[i].some(a=>new RegExp('(?:^|[^a-z])'+a+'(?:$|[^a-z])').test(q))).map(Number)
 if(!ids.length)ids=Object.entries(names).sort(([a],[b])=>b.length-a.length).find(([name])=>new RegExp('(?:^|[^a-z])'+name+'(?:$|[^a-z])').test(q))?.[1]||[]
 if(!ids.length)ids=rows.filter(r=>q.includes(r[2].toLowerCase())||(/^(?:pmay|pmjay|nps|mgnrega|pm-kisan|ayushman|pm awas|kisan credit|national pension system|pm fasal|pm surya|pm matru|janani suraksha)/.test(q)&&r[2].toLowerCase().includes(q))).map(r=>r[0])
 if(!ids.length){
   const choices=supported.filter(c=>!['Documents','Worker'].includes(c)&&!(worker&&c==='Work'))
   const category=ranked.find(([c])=>choices.includes(c))?.[0]
   ids=category?rows.filter(r=>r[1]===category).map(r=>r[0]):worker?[26]:[]
 }
 const rank=i=>words.reduce((s,w)=>s+(w.length>2&&rows[i].slice(2,9).join(' ').toLowerCase().includes(w)?w.length:0),i===15?-1000:0)
 ids.sort((a,b)=>rank(b)-rank(a))
 if(!ids.length&&(docs||/^(how (do i|can i|to) apply|आवेदन|पात्रता|कैसे आवेदन|விண்ணப்ப|தகுதி|what about eligibility|am i eligible|eligibility|how much|దరఖాస్తు|అర్హత|ఎలా దరఖాస్తు)/.test(q)))ids=context
 const r=ids.length?localize(rows[ids[0]],lang):null
 let answer=te?'పథకం పేరు లేదా వర్గం చెప్పండి.':'Which scheme or category do you mean?'
 if(lang==='hi')answer='किस योजना या श्रेणी की जानकारी चाहिए?'
 if(lang==='ta')answer='எந்தத் திட்டம் அல்லது வகை பற்றி அறிய விரும்புகிறீர்கள்?'
 if(r){
   const info=r[5]?(docs?r[te?8:7]:r[te?4:3]+' '+r[te?6:5])+' — '+r[te?11:10]:r[te?4:3]
   answer=r[2]+' — '+info
 }
 if(driver&&ids[0]===26&&!docs){
   answer=te?'కారు నడపడం ఒక్కటే అర్హతను నిర్ణయించదు. మీరు అసంఘటిత రంగంలో పనిచేస్తూ 16–59 ఏళ్ల వయసులో ఉంటే, ఈపీఎఫ్‌ఓ లేదా ఈఎస్‌ఐసీ సభ్యత్వం లేకపోతే, ఆదాయపు పన్ను చెల్లించకపోతే ఈ-శ్రమ్ నమోదు పరిశీలించండి. నమోదు వల్ల నగదు సాయం హామీ కాదు. డ్రైవర్ల ప్రత్యేక పథకాల కోసం మీ రాష్ట్ర రవాణా శాఖలో విచారించండి.':
   'Driving a car alone doesn’t establish eligibility. If you work in the unorganised sector, are 16–59, have no EPFO or ESIC membership and do not pay income tax, check e-Shram registration. Registration does not guarantee cash. I don’t have a verified driver-specific scheme in this catalogue. Check your state transport department for support based on vehicle ownership and employment type.'
 }
 return {mode:'local' ,web:[],answer,ids,docs:!!(docs&&r?.[5])}
}
export async function staticFetch(path,opts){
 return Response.json(path==='/api/schemes'?rows:path==='/api/config'?{available:false}:ask(JSON.parse(opts.body)))
}
