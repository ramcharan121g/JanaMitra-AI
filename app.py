import json
import web_lookup
import csv
import sqlite3
from pathlib import Path
import assistant_api as ai
import re
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from regional import fit, training

rows=[line.split('|') for line in Path('data').read_text(encoding='utf-8').splitlines()]
db=sqlite3.connect(':memory:',check_same_thread=False)
db.execute('create table schemes(id integer primary key, category text, name text, en text, te text, question text, tq text, docs text, td text, source text, office text)')
db.executemany('insert into schemes values(?,?,?,?,?,?,?,?,?,?,?)',[(i,*r) for i,r in enumerate(rows)])
model=fit(list(dict.fromkeys(training())))
contacts = """కొత్త రైతు నమోదు
రాష్ట్ర ఉపకార వేతన పరీక్షల కార్యాలయం
పురపాలక కార్యాలయం
ఆయుష్మాన్ సహాయ కేంద్రం
గ్రామ పంచాయతీ లేదా పురపాలక కార్యాలయం
అంగన్‌వాడీ కేంద్రం
రైతుల విభాగం
గ్రామ పంచాయతీ
జాతీయ ఉపకార వేతనాల పోర్టల్
గ్రామ పంచాయతీ లేదా పురపాలక కార్యాలయం
వంట గ్యాస్ పంపిణీదారు
ఆశా కార్యకర్త
బ్యాంకు శాఖ
పీఎం విద్యాలక్ష్మి పోర్టల్
గ్రామ పంచాయతీ లేదా పురపాలక కార్యాలయం
గ్రామ పంచాయతీ
కామన్ సర్వీస్ సెంటర్
పురపాలక కార్యాలయం
జాతీయ రూఫ్‌టాప్ సోలార్ పోర్టల్
అంగన్‌వాడీ కేంద్రం లేదా పాఠశాల
ప్రభుత్వ ఆసుపత్రి
గ్రామీణాభివృద్ధి శాఖ పోర్టల్
బ్యాంకు శాఖ లేదా బ్యాంక్ మిత్ర
బ్యాంకు శాఖ లేదా పోస్టాఫీసు
అధీకృత సేవా కేంద్రం లేదా ఈఎన్‌పీఎస్
అధీకృత సేవా కేంద్రం లేదా ఈఎన్‌పీఎస్
ఈ-శ్రమ్ పోర్టల్ లేదా కామన్ సర్వీస్ సెంటర్""".splitlines()
assert len(contacts)==len(rows)
with open("review.csv", encoding="utf-8-sig") as file:
    review=list(csv.DictReader(file))
assert len(review)==len(rows)
for i, record in enumerate(review):
    assert record["programme"]==rows[i][1] and record["url"]=="https://"+rows[i][8]
def checked(i):
    return review[i]["scope"]=="benefit and screening"

topics=json.loads(Path("topics.json").read_text(encoding="utf8"))
translations=json.loads(Path("translations.json").read_text(encoding="utf8"))
aliases={
    0:["पीएम किसान","பிஎம் கிசான்"],
    26:["ई श्रम", "ई-श्रम", "இ-ஷ்ரம்","e-shram","eshram","ఈ-శ్రమ్","ఈశ్రమ్"],
    10:["उज्ज्वला", "उज्जवला", "गैस कनेक्शन", "உஜ்வலா", "எரிவாயு இணைப்பு","pmuy","ujjwala","ఉజ్వల","గ్యాస్ కనెక్షన్"],
    11:["jsy","జననీ సురక్ష"], 13:["vidyalaxmi"],16:["विश्वकर्मा", "விஸ்வகர்மா","విశ్వకర్మ"],
    20:["jssk","ఉచిత ప్రసవం","జననీ శిశు","free delivery","సిజేరియన్"],
    21:["मनरेगा रोजगार", "ग्रामीण रोजगार", "கிராமப்புற வேலை","vb g ram g","vb-gram-g","గ్రామీణ ఉపాధి","ఉపాధి హామీ","rural employment"],
    22:["जन धन", "जनधन", "ஜன் தன்", "ஜன்தன்","pmjdy","jan dhan","jan-dhan","జన్ ధన్","జనధన్"],
    23:["अटल पेंशन", "அடல் ஓய்வூதியம்","apy","atal pension","అటల్"],
    24:["वात्सल्य", "வாத்சல்யா","vatsalya","వాత్సల్య"],25:["all citizen","జాతీయ పింఛను వ్యవస్థ"]
}
app=FastAPI()

@app.get('/api/schemes')
async def schemes():
    result=[]
    for row in db.execute('select * from schemes order by id'):
        i=row[0]
        if checked(i):
            result.append((*row,contacts[i],review[i]))
        else:
            result.append((*row[:5],'','','','',row[9],'','',review[i]))
    return result

@app.post('/api/search')
async def search(payload:dict):
    q=str(payload.get('q',''))[:500].lower().strip()
    if not q or re.fullmatch(r"(ఏ |ఏమైనా )?పథకాలు?( ఉన్నాయి)?[? ]*|ఏ పథకం ఉంది[? ]*|schemes?", q):
        return dict(ids=[],docs=False)
    words=q.split()
    scores=model.decision_function([q]+words).max(axis=0)
    docs=any(w in q for w in topics['Documents']) or any(w in q for w in ['doc','paper','పత్ర','డాక్యు','patra'])
    best=[c for s,c in sorted(zip(scores,model.classes_),reverse=True) if s>-.52 and c!='Documents']
    direct=[i for i,r in enumerate(rows) if len(q)>2 and (q in r[1].lower() or r[1].lower() in q)]
    matches=[i for i, terms in aliases.items() if any(re.search(r"(?<![a-z])"+re.escape(t)+r"(?![a-z])",q) for t in terms)]
    keys=set(re.findall("[a-z]+",q))
    supported=[c for c,tokens in topics.items() if any((w in keys if w.isascii() else w in q) for w in tokens)]
    best=[c for c in best if c in supported] or [c for c in supported if c not in ("Documents","Worker")]
    direct=[i for i in direct if rows[i][1].lower() in q or (len(q)>=5 and q not in ("scheme","schemes","government","available"))]
    ids=matches or direct or ([26] if "Worker" in supported and not best else [i for i,r in enumerate(rows) if r[0] in best[:1]])
    def rank(i):
        body=' '.join(rows[i][1:8]).lower()
        return sum(len(w) for w in words if len(w)>2 and w in body)
    return dict(ids=sorted(ids,key=lambda i:(i!=15,rank(i)),reverse=True),docs=bool(docs or scores.argmax()==list(model.classes_).index("Documents")))

@app.get("/api/config")
async def config():
    return {"available": bool(ai.KEY)}


@app.post("/api/ask")
async def ask(query: ai.Query):
    if not query.lang:
        query.lang=next((c for pattern,c in [("[ऀ-ॿ]","hi"),("[஀-௿]","ta"),("[ఀ-౿]","te")] if re.search(pattern,query.q)), "te" if query.te else "en")
    if query.lang=="te":
        query.te = True
    local = await search({"q": query.q})
    prior = [i for i in query.context if 0 <= i < len(rows)]
    ids = local["ids"] or (prior if local["docs"] or re.search(r"apply|eligib|దరఖాస్తు|అర్హ",query.q.lower()) else [])
    web = await web_lookup.search(ids, query.q)
    evidence = {item["id"]:item["excerpt"] for item in web if item["excerpt"]}
    mode = "local"
    if query.online and ai.KEY:
        if re.search(r"gsk_|@|(?:\d[ -]?){8,}", query.q, re.I):
            mode = "private"
        elif ids and checked(ids[0]) and ids[0] in evidence:
            mode = 'fallback'
            candidates = [i for i in evidence if checked(i)]
            records = [[i, rows[i][1], evidence[i]] for i in candidates]
            reply = await ai.generate(query, records)
            if reply:
                return dict(web=web,mode="groq", answer=reply.answer, ids=reply.ids, docs=local["docs"])
    if query.lang in translations:
        answer = "किस योजना या श्रेणी की जानकारी चाहिए?" if query.lang=="hi" else "எந்தத் திட்டம் அல்லது வகை பற்றி அறிய விரும்புகிறீர்கள்?"
        if ids:
            i=ids[0]
            fields=translations[query.lang][i]
            info=fields[0]
            if checked(i):
                info=(fields[2] if local["docs"] else info+" "+fields[1])+" — "+fields[3]
            answer=rows[i][1]+" — "+info
        return dict(web=web,mode=mode,answer=answer,ids=ids,docs=bool(ids and checked(ids[0]) and local["docs"]))
    if ids:
        r = rows[ids[0]]
        offset = int(query.te)
        answer = f"{r[1]} — {r[2+offset]} {r[4+offset]}"
        if local["docs"]:
            answer = f"{r[1]} — {r[6+offset]}."
        if not checked(ids[0]):
            answer = r[1]+" — "+r[2+offset]
            answer += (" దరఖాస్తుకు ముందు అధికారిక వివరాలు చూడండి." if query.te else " Check official details before applying.")
            return dict(web=web,mode=mode,answer=answer,ids=ids,docs=False)
        answer += (" సంప్రదించండి — " + contacts[ids[0]]) if query.te else (" Start with " + r[-1])
    else:
        answer = "పథకం పేరు లేదా వర్గం చెప్పండి." if query.te else "Which scheme or category do you mean?"
    return dict(web=web,mode=mode, answer=answer, ids=ids, docs=local["docs"])


app.mount('/',StaticFiles(directory='public',html=True))
