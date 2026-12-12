"""Read public HTML from the bundled catalogue. No user-provided URLs."""
import asyncio
import csv
from datetime import datetime, timezone
from html.parser import HTMLParser
import re
from time import monotonic
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser

import httpx

BOT = "JanaMitraBot"
with open("review.csv", encoding="utf-8-sig") as source:
    sources = list(csv.DictReader(source))

# Require a scheme-specific phrase even when several schemes share one portal.
anchors = [
    r"pm.kisan|kisan samman nidhi", r"means.cum.merit", r"urban 2\.0|pmay-u 2\.0",
    r"pm.jay|jan arogya", r"ignoaps|old age pension", r"pmmvy|matru vandana",
    r"fasal bima", r"pmay.g|awas yojana.gr[a]?min", r"central sector scheme of scholarship",
    r"ignwps|widow pension", r"pmuy|ujjwala", r"janani suraksha", r"kisan credit card",
    r"pm.vidyalaxmi", r"igndps|disability pension", r"mahatma gandhi national rural",
    r"pm vishwakarma", r"pm svanidhi", r"surya ghar", r"rashtriya bal swasthya",
    r"janani.shishu|jssk", r"vb.g ram g", r"jan.dhan|pmjdy", r"atal pension",
    r"nps vatsalya", r"all citizen model", r"unorganised worker"
]
assert len(anchors) == len(sources)
pages = {}
locks = {urlsplit(r["url"]).netloc: asyncio.Lock() for r in sources}


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.skip = 0

    hidden = {"script", "style", "noscript", "svg", "nav", "footer", "template"}

    def handle_starttag(self, tag, attrs):
        if tag in self.hidden:
            self.skip += 1

    def handle_endtag(self, tag):
        if tag in self.hidden:
            self.skip = max(0, self.skip - 1)

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


async def read(client, url, robots=False):
    origin = urlsplit(url).netloc
    for _ in range(4):
        async with client.stream("GET", url) as response:
            if response.is_redirect:
                url = urljoin(url, response.headers.get("location", ""))
                dest = urlsplit(url)
                if dest.scheme != "https" or dest.netloc != origin or not robots:
                    return None
                continue
            if robots and response.status_code in (404, 410):
                return ""
            if response.status_code != 200:
                return None
            if not robots and "text/html" not in response.headers.get("content-type", "").lower():
                return None
            body = bytearray()
            async for chunk in response.aiter_bytes():
                if len(body) + len(chunk) > 2_000_000:
                    return None
                body.extend(chunk)
            return body.decode("utf-8", errors="replace")


async def download(url):
    async with httpx.AsyncClient(headers={"User-Agent": BOT+"/1.0"}, timeout=4) as client:
        rules = await read(client, urljoin(url, "/robots.txt"), True)
        if rules is None:
            return ""
        parser = RobotFileParser()
        parser.parse(rules.splitlines())
        if not parser.can_fetch(BOT, url) or parser.crawl_delay(BOT) or parser.request_rate(BOT):
            return ""
        raw = await read(client, url)
        if not raw:
            return ""
        text = Text()
        text.feed(raw)
        text.close()
        return " ".join(" ".join(text.parts).split())


def excerpt(i, page, query):
    if len(page) < 300:
        return ""
    matches = list(re.finditer(anchors[i], page, re.I))
    if not matches:
        return ""
    terms = set(re.findall(r"[a-z]{4,}", query.lower())) - {"what","where","with","apply","scheme","about"}
    for pattern, words in [
        ("పత్ర|కాగిత|doc|paper", "documents proof kyc required"),
        ("అర్హ|eligib|qualify", "eligible eligibility criteria age"),
        ("దరఖాస్తు|apply|register", "submit application apply registration"),
        ("ప్రయోజ|benefit|సాయం", "benefits assistance free entitlement"),
        ("గడువు|deadline", "deadline closing date"),
    ]:
        if re.search(pattern, query, re.I):
            terms.update(words.split())
    preferred = []
    if re.search("పత్ర|కాగిత|doc|paper", query, re.I):
        preferred = ["documents required", "required documents", "documents needed"]
    elif re.search("అర్హ|eligib|qualify", query, re.I):
        preferred = ["eligibility criteria", "who is eligible"]
    elif not terms or re.search("ప్రయోజ|benefit", query, re.I):
        preferred = ["benefits under", "under the scheme", "the act guarantees"]
    def score(pos):
        window = page[max(0,pos-75):pos+550].lower()
        return (30 * any(page[pos:pos+40].lower().startswith(h) for h in preferred) + sum(word in window for word in terms)*6 +
                sum(word in window for word in ["benefit","eligible","assistance","required","entitle","guarantee","account","shall","applicant","pension","free","scheme"]) -
                sum(word in window for word in ["login","skip navigation","menu","copyright"]))
    points = [m.start() for m in matches[:100]]
    for phrase in preferred:
        points.extend(m.start() for m in re.finditer(phrase,page,re.I)
                      if any(abs(m.start()-p.start()) < 1800 for p in matches[:100]))
    if terms:
        points += [m.start() for m in re.finditer("|".join(sorted(terms)),page,re.I)
                   if any(abs(m.start()-p.start()) < 1800 for p in matches[:100])][:150]
    best = max(points, key=score)
    start = max(0,best-120)
    if any(page[best:best+40].lower().startswith(h) for h in preferred):
        start = best
    boundary = page.rfind(". ", start, best)
    if boundary >= start:
        start = boundary + 2
    return page[start:start+740].strip()


async def lookup(i, query):
    url = sources[i]["url"]
    async with locks[urlsplit(url).netloc]:
        hit = pages.get(url)
        if hit and monotonic() < hit[0]:
            _, page, stamp = hit
            state = "cached"
        else:
            try:
                page = await asyncio.wait_for(download(url), timeout=6)
            except (TimeoutError, httpx.HTTPError, ValueError, AssertionError):
                page = ""
            stamp = datetime.now(timezone.utc).isoformat(timespec="seconds")
            pages[url] = (monotonic() + (300 if page else 30), page, stamp)
            state = "live"
    snippet = excerpt(i, page, query)
    return dict(id=i, url=url, fetched=stamp, excerpt=snippet,
                state=state if snippet else "unavailable")


async def search(ids, query):
    chosen = {}
    for i in ids:
        chosen.setdefault(urlsplit(sources[i]["url"]).netloc, i)
        if len(chosen) == 3:
            break
    return await asyncio.gather(*(lookup(i, query) for i in chosen.values()))
