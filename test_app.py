import asyncio,httpx
from app import app
async def test():
    client=httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url="http://test")
    rows=(await client.get('/api/schemes')).json()
    assert len(rows)==27
    assert sum(bool(row[5]) for row in rows)==11
    for row in rows:
        assert row[12]["url"]=="https://"+row[9]
    for i,q in enumerate(["JSSK","VB-G RAM G","PMJDY","APY","వాత్సల్య","National Pension System"],20):
        assert (await client.post("/api/search",json={"q":q})).json()["ids"][0]==i
    for path in ['/','/main.js','/style.css','/land.svg']:
        assert (await client.get(path)).status_code==200
    for q,label in [('నాకు స్కాలర్‌షిప్ కావాలి','Education'),('రైతులకు ఏమైనా పథకాలు ఉన్నాయా?','Agriculture'),('నాకు ఇల్లు కావాలి','Housing'),('పెన్షన్ ఎలా పొందాలి?','Pension'),('naaku illu kavali','Housing'),('నాకు scholarship కావాలి','Education'),('I’m a farmer','Agriculture'),('health help','Health'),('women schemes','Women'),('work','Work')]:
        res=(await client.post('/api/search',json=dict(q=q))).json()
        assert res['ids'] and rows[res['ids'][0]][1]==label,(q,res)
    assert (await client.post('/api/search',json={'q':'ఏ పత్రాలు కావాలి?'})).json()=={'ids':[],'docs':True}
    print('Passed catalogue, assets and 17 search checks')
asyncio.run(test())
