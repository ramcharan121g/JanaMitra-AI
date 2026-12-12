import asyncio
from unittest.mock import patch
import httpx
import assistant_api as ai
from app import app

async def check():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url='http://test') as client:
        async def ask(q='PMUY',**kw):
            response=await client.post('/api/ask',json=dict(q=q,online=True,**kw))
            assert response.status_code==200
            return response.json()
        ai.KEY=''
        assert 'వంట గ్యాస్ పంపిణీదారు' in (await ask('నాకు గ్యాస్ కనెక్షన్ కావాలి'))['answer']
        assert (await ask())['mode']=='local'
        assert (await ask('ఏ పత్రాలు కావాలి?',context=[0],te=True))['answer'].startswith('PM-KISAN')
        ai.KEY='mock-only'
        request=httpx.Request('POST','https://example.org')
        with patch.object(ai.httpx,'AsyncClient') as fake:
            post=fake.return_value.__aenter__.return_value.post
            assert (await ask('123456789012'))['mode']=='private'
            assert (await ask('PM-KISAN'))['mode']=='local'
            post.assert_not_called()
            for code,content in [(429,''),(200,'bad'),(200,'{"ids":[19],"answer":"wrong category"}'),(200,'{"ids":[10],"answer":"రైతు కుటుంబాలకు సహాయం"}')]:
                post.return_value=httpx.Response(code,request=request,json={'choices':[{'message':{'content':content}}]})
                result=await ask(te=True)
                assert result['mode']==('groq' if 'రైతు' in content else 'fallback'),result
                assert 'mock-only' not in str(result)
            post.side_effect=httpx.ReadTimeout('timeout')
            assert (await ask())['mode']=='fallback'
    print('AI checks passed')
with patch("app.web_lookup.search",return_value=[dict(id=10,excerpt="PMUY eligibility criteria")]):
    asyncio.run(check())
