import asyncio,json,subprocess,shutil
from pathlib import Path
from app import model,schemes,aliases
dest=Path('netlify-dist')
dest.mkdir(exist_ok=True)
vec,svc=model.steps[0][1],model.steps[1][1]
params=dict(rows=asyncio.run(schemes()),aliases=aliases,labels=svc.classes_.tolist(),
    bias=svc.intercept_.tolist(),vocab=vec.vocabulary_,idf=vec.idf_.round(6).tolist(),
    weights=svc.coef_.round(6).tolist())
Path('classifier.json').write_text(json.dumps(params,ensure_ascii=False,default=int),encoding='utf8')
for name in ('index.html','style.css','land.svg'):
    shutil.copy('public/'+name,dest/name)
src=Path('main.jsx').read_text(encoding='utf8')
src="import {staticFetch} from './static.mjs'\n"+src.replace("fetch('/api/","staticFetch('/api/")
src=src.replace('<main className="wrap">',"""<main className="wrap"><small>{t('Browser demo • Saved catalogue only. Live lookup and Groq are offline.','నమూనా • నిల్వ చేసిన పథకాలు మాత్రమే. ప్రత్యక్ష శోధన, Groq అందుబాటులో లేవు.')}</small>""")
subprocess.run(['node_modules/.bin/esbuild','--loader=jsx','--bundle','--minify','--outfile=netlify-dist/main.js'],input=src.encode(),check=True)
