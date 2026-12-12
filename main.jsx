import ui from './ui.json'
import {names,detect,localize} from './language.mjs'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Sprout,GraduationCap,House,HeartPulse,Users,Flower2,BriefcaseBusiness,Languages,Bookmark,ArrowRight,ArrowUp,Mic,Volume2,X,ExternalLink,Sparkles,Landmark} from 'lucide-react'
const icons=[Sprout,GraduationCap,House,HeartPulse,Users,Flower2,BriefcaseBusiness,Landmark]
const cats='Agriculture Education Housing Health Pension Women Work Banking'.split(' ')
const tc='వ్యవసాయం విద్య గృహం ఆరోగ్యం పింఛను మహిళలు ఉపాధి బ్యాంకింగ్'.split(' ')
function App(){
const [lang,T]=state(()=>Object.hasOwn(names,localStorage.language)?localStorage.language:'en'),[raw,R]=state([]),[q,Q]=state(''),[page,P]=state(0),[cat,C]=state(''),[saved,S]=state(JSON.parse(localStorage.jana||'[]')),[result,F]=state(null),[item,I]=state(null),[answer,A]=state(null),[note,N]=state(''),[listening,L]=state(false)
const [busy,setBusy]=state(false)
const controller=React.useRef(null)
const te=lang==='te'
const t=(a,b)=>te?b:(ui[lang]?.[a]??a)
const rows=React.useMemo(()=>raw.map(row=>localize(row,lang)),[raw,lang])
const categories={te:tc,hi:['कृषि','शिक्षा','आवास','स्वास्थ्य','पेंशन','महिलाएँ','रोज़गार','बैंकिंग'],ta:['விவசாயம்','கல்வி','வீடு','சுகாதாரம்','ஓய்வூதியம்','பெண்கள்','வேலை','வங்கி']}[lang]||cats
useEffect(()=>{document.documentElement.lang=lang;localStorage.language=lang},[lang])
useEffect(()=>{fetch('/api/schemes').then(r=>r.json()).then(R).catch(()=>N('Unable to load schemes. Reload to retry.'))},[])
const checked=r=>r[12].scope==='benefit and screening'
function status(r){
 const label=checked(r)?t('Benefit & screening checked','ప్రయోజనం, ప్రాథమిక అర్హత పరిశీలించాం'):({
 overview:t('Overview only','సారాంశం మాత్రమే'),
 archive:t('Historical entry','పాత పథకం'),
 unconfirmed:t('Unconfirmed','నిర్ధారణ కాలేదు')
 })[r[12].scope]
 return <span className={checked(r)?'badge ok':'badge'}>{label}</span>
}
function go(p,c=''){controller.current?.abort();setBusy(false);P(p);C(c);F(null);N('');Q('');window.scrollTo(0,0)}
async function ask(e){
e.preventDefault()
if(!q.trim()||busy)return
const request=new AbortController()
controller.current=request
setBusy(true)
try{let r=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,body:JSON.stringify({q,online:true,lang:detect(q,lang),te,context:result?.ids.slice(0,3)||[]})})
if(!r.ok)throw Error()
const data=await r.json()
if(request.signal.aborted)return
T(detect(q,lang))
F({...data,question:q});C('');N('');Q('')
requestAnimationFrame(()=>document.querySelector('.reply')?.scrollIntoView({behavior:'smooth',block:'center'}))
}catch{if(!request.signal.aborted)N('Search unavailable. Please try again.')}finally{if(!request.signal.aborted)setBusy(false)}}
function voice(){
let Rec=window.SpeechRecognition||window.webkitSpeechRecognition
if(!Rec)return N(t('Voice input unavailable. Try typing.','టైప్ చేయండి.'))
if(!confirm(t('Your browser may send audio to its speech service. Continue?','బ్రౌజర్ ఆడియోను వాయిస్ సేవకు పంపవచ్చు. కొనసాగాలా?')))return
let rec=new Rec();rec.lang=lang+'-IN';rec.onresult=e=>Q(e.results[0][0].transcript);rec.onend=()=>L(false);rec.onerror=()=>N(t('Could not hear you. Check microphone access.','మైక్ అనుమతి చూడండి.'));N('');rec.start();L(true)}
function read(){
if(!window.speechSynthesis)return alert('Speech unavailable')
speechSynthesis.cancel()
let speech=new SpeechSynthesisUtterance((checked(item)?[item[2],item[te?4:3],item[te?6:5],item[te?8:7],item[te?11:10]]:[item[2],item[te?4:3]]).join('. '))
speech.lang=lang+'-IN';speech.onerror=e=>{if(e.error!='interrupted'&&e.error!='canceled')alert('Install a matching voice on your device.')};speechSynthesis.speak(speech)}
let list=result?result.ids.map(i=>rows[i]).filter(Boolean):rows.filter(r=>(page!=2||saved.includes(r[0]))&&(!cat||cat==r[1]))
let home=!page&&!cat&&!result
function close(){window.speechSynthesis?.cancel();I(null)}
return <>
<header><div className="wrap flex items-center justify-between">
<button className="logo flex items-center" onClick={()=>go(0)}><span><Flower2 size={27}/></span>JanaMitra <b>AI</b></button>
<nav className="flex">{[t('Home','హోమ్'),t('Explore schemes','పథకాలు'),t('Saved','సేవ్ చేసినవి')].map((v,i)=><button className={page===i?'active':''} key={v} onClick={()=>go(i)}>{i===2&&<Bookmark size={16}/>} {v}</button>)}</nav>
<label className="lang"><Languages size={18}/><select disabled={busy||listening} aria-label="Language" value={lang} onChange={e=>{T(e.target.value);F(null);N('')}}>{Object.entries(names).map(([code,label])=><option key={code} value={code}>{label}</option>)}</select></label></div></header>
{!page&&<section>
<div className="greet"><Sparkles size={17}/> {t('Namaste','నమస్తే')}! {t('I’m JanaMitra','నేను జనమిత్ర')}</div>
<h1>{t('How can I help you ','మీకు ఎలా ')}<em>{t('today?','సహాయపడగలను?')}</em></h1>
<p>{t('Discover government schemes, check eligibility and get application guidance.','ప్రభుత్వ పథకాలు, అర్హతలు, దరఖాస్తు వివరాలు తెలుసుకోండి.')}</p>
<form onSubmit={ask}>
<textarea disabled={busy} aria-label="Ask JanaMitra" maxLength={500} value={q} onChange={e=>Q(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing)ask(e)}} placeholder={t('Ask about government schemes…','మీ ప్రశ్న ఇక్కడ అడగండి…')}/>
<div className="flex items-center justify-between"><button type="button" disabled={listening} onClick={voice}><Mic size={19}/>{listening?t('Listening…','వింటున్నాను…'):t('Speak','మాట్లాడండి')}</button><button disabled={busy} className="send" aria-label="Send">{busy?"…":<ArrowUp/>}</button></div>
{busy&&<div role="status" className="searching">{t('Looking up official sources…','అధికారిక సమాచారం వెతుకుతున్నాం…')}</div>}
<small>{t('An external AI service may process your question. Leave out personal details.','మీ ప్రశ్నను బాహ్య ఏఐ సేవ విశ్లేషించవచ్చు. వ్యక్తిగత వివరాలు రాయవద్దు.')}</small></form>
<div className="examples">{[t('I’m a farmer','నేను రైతును'),t('Student scholarships','విద్యార్థులకు స్కాలర్‌షిప్'),t('Housing assistance','నాకు ఇల్లు కావాలి')].map(v=><button key={v} onClick={()=>{Q(v);document.querySelector('textarea').focus()}}>{v}</button>)}</div>
</section>}
<main className="wrap">{note}
{result&&<article className="reply" aria-live="polite"><b>{result.question}</b><small>{({local:t('Saved guidance','స్థానిక సమాచారం'),groq:t('AI answer • Check the sources below','ఏఐ సమాధానం • ఆధారాలు చూడండి'),fallback:t('Using local guidance • AI answer unavailable','స్థానిక సమాచారం • AI అందుబాటులో లేదు'),private:t('Kept local • Possible personal details','స్థానికంగా మాత్రమే • వ్యక్తిగత వివరాలు ఉండవచ్చు')})[result.mode]}</small>
<div>{rows[result.ids[0]]&&status(rows[result.ids[0]])}</div><p>{result.answer}</p>
{result.web?.length>0&&<div className="sources">
<b>{t('Official source lookup','అధికారిక పేజీల పరిశీలన')}</b>
{result.web.map(source=><div key={source.id} className="source">
<a className="link" href={source.url} target="_blank" rel="noreferrer">{rows[source.id]?.[2]} <ExternalLink size={14}/></a>
<small>{source.state==='unavailable'?t('No usable excerpt • Check the portal directly','వివరాలు లభించలేదు • పోర్టల్ చూడండి'):
(source.state==='cached'?t('Cached page','నిల్వ చేసిన పేజీ'):t('Page retrieved','పేజీ సేకరించాం'))+' · '+new Date(source.fetched).toLocaleString()}</small>
{source.excerpt&&<details open={result.mode==='groq'&&result.ids.includes(source.id)}><summary>{t('Read excerpt in English','ఆంగ్ల మూలం చదవండి')}</summary><blockquote lang="en">…{source.excerpt}…</blockquote></details>}
</div>)}</div>}<div className="flex flex-wrap gap-3">{result.ids.slice(0,3).filter(i=>!result.web?.some(w=>w.id===i)).map(i=>rows[i]&&<a className="link" key={i} href={'https://'+rows[i][9]} target="_blank" rel="noreferrer">{rows[i][2]} <ExternalLink size={14}/></a>)}</div>
{result.directory&&<aside className="directory">
<b>{t('Find more schemes','మరిన్ని పథకాలు వెతకండి')}</b>
<small>{result.directory.state==='retrieved'?t('Directory links from India.gov.in','India.gov.in నుంచి సేకరించిన లింకులు'):t('Saved directory links','నిల్వ చేసిన లింకులు')}</small>
<div className="flex flex-wrap gap-3">{[['search',t('Search myScheme','పథకాలు వెతకండి')],['eligibility',t('Check eligibility','అర్హత చూడండి')],['portal','India.gov.in']].map(([key,label])=>result.directory[key]&&<a key={key} className="link" href={result.directory[key]} target="_blank" rel="noreferrer">{label}<ExternalLink size={14}/></a>)}</div>
</aside>}
<small>{t('Draft guidance only. Confirm with the issuing authority.','ముసాయిదా మాత్రమే. అధికారులతో నిర్ధారించుకోండి.')}</small>
<button className="link" onClick={()=>document.querySelector('textarea').focus()}>{t('Ask a follow-up','మరో ప్రశ్న అడగండి')} <ArrowUp size={16}/></button></article>}
{page!==2&&!result&&<><h2>{t('Browse by category','వర్గం ఎంచుకోండి')}</h2><div className="cats">{cats.map((c,i)=>{let Icon=icons[i];return <button key={c} className={cat===c?'selected':''} onClick={()=>go(page,cat===c?'':c)}><i className={'c'+i}><Icon/></i>{categories[i]}</button>})}</div></>}
<div className="flex justify-between items-center gap-2"><h2>{result?result.docs?t('Document guidance','పత్రాల వివరాలు'):t('Suggested schemes','సూచించిన పథకాలు'):page===2?t('Saved schemes','సేవ్ చేసినవి'):cat?(categories[cats.indexOf(cat)]):home?t('Popular schemes','ప్రముఖ పథకాలు'):t('All schemes','అన్ని పథకాలు')}</h2>
{page!==2&&<button className="link" onClick={()=>go(result?0:1)}>{result?t('Clear','తొలగించు'):t('View all','అన్నీ')} <ArrowRight size={17}/></button>}</div>
{!list.length&&<p>{page===2?t('Use the bookmark on a scheme to save it here.','బుక్‌మార్క్‌తో సేవ్ చేయండి.'):t('Choose a category or name a scheme to narrow your question.','వర్గం లేదా పథకం పేరు ఎంచుకోండి.')}</p>}
<div className="cards">{(home?list.slice(0,3):list).map(r=>{
let id=r[0],k=cats.indexOf(r[1]),Icon=icons[k],on=saved.includes(id)
return <article key={id}><div className="flex justify-between items-center"><i className={'c'+k}><Icon/></i><button aria-label="Bookmark" aria-pressed={on} onClick={()=>{let a=on?saved.filter(v=>v!==id):saved.concat(id);S(a);localStorage.jana=JSON.stringify(a)}}><Bookmark size={20} fill={on?'currentColor':'none'}/></button></div>
<h3>{r[2]}</h3>{status(r)}<p>{result?.docs&&checked(r)?r[te?8:7]:r[te?4:3]}</p><button className="link" onClick={()=>{A(null);I(r)}}>{t('View details','వివరాలు')} <ArrowRight size={16}/></button></article>})}</div>
<footer>{t('Independent prototype • Draft information. Confirm current rules with the issuing authority.','నమూనా మాత్రమే. ప్రస్తుత నియమాలను సంబంధిత అధికారులతో నిర్ధారించుకోండి.')}</footer>
</main>
{item&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={close}><div className="flex justify-between"><button onClick={read}><Volume2/>{t('Listen','వినండి')}</button><button aria-label="Close" onClick={close}><X/></button></div>
<h2>{item[2]}</h2>{status(item)} <small>{t('Reviewed','సమీక్ష తేదీ')} {item[12].reviewed}</small><p>{item[te?4:3]}</p>{checked(item)&&<><h3>{t('Quick eligibility check','అర్హత పరిశీలన')}</h3><p>{item[te?6:5]}</p>
<div className="examples">{[t('Yes','అవును'),t('No','కాదు'),t('Unsure','తెలియదు')].map((v,i)=><button key={v} className={answer===i?'selected':''} onClick={()=>A(i)}>{v}</button>)}</div>
{answer!==null&&<strong>{[t('Possible match. Other conditions apply.','అర్హత ఉండవచ్చు. ఇతర షరతులు వర్తిస్తాయి.'),t('This criterion appears unmet. Check for exceptions.','ఈ షరతు సరిపోలలేదు. మినహాయింపులు అడగండి.'),t('Ask the office below to check this condition.','క్రింది కార్యాలయంలో విచారించండి.')][answer]}</strong>}
<h3>{t('Documents to prepare','సిద్ధం చేయాల్సిన పత్రాలు')}</h3>{item[te?8:7]}
<h3>{t('How to apply','దరఖాస్తు విధానం')}</h3>{t('Start here and confirm the full checklist and application window.','ఇక్కడ పూర్తి పత్రాల జాబితా, గడువు తెలుసుకోండి.')} <b>{item[te?11:10]}</b></>}
{item[12].excerpt&&<details><summary>{t('Official excerpt (English)','అధికారిక మూలం (ఆంగ్లం)')}</summary>…{item[12].excerpt}…</details>}
<a className="link" href={'https://'+item[9]} target="_blank" rel="noreferrer">{t('View source','మూలం చూడండి')} <ExternalLink size={16}/></a>
<small>{t('Confirm current rules and documents. Only the authority can confirm eligibility.','పత్రాలు, షరతులు సరిచూడండి. అధికారులు అర్హత నిర్ధారిస్తారు.')}</small></dialog>}
</>}
createRoot(document.querySelector('#root')).render(<App/>)
