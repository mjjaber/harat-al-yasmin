# Records every line with an Arabic voice and packs one mp3 per character. Finished clips are kept in the cache folder.
import asyncio, edge_tts, json, hashlib, os, sys
src, cache, out = sys.argv[1:4]; os.makedirs(cache, exist_ok=True)
data = json.load(open(src, encoding='utf8')); sem = asyncio.Semaphore(10)
def path(v, t): return os.path.join(cache, hashlib.md5((json.dumps(v)+t).encode()).hexdigest()+'.mp3')
async def one(v, t):
    p = path(v, t)
    if os.path.exists(p) and os.path.getsize(p) > 1000: return
    async with sem:
        for k in range(4):
            try:
                b = b''
                async for c in edge_tts.Communicate(t, f'ar-{v[0]}Neural', rate=f'{v[1]:+d}%', pitch=f'{v[2]:+d}Hz').stream():
                    if c['type'] == 'audio': b += c['data']
                assert len(b) > 1000; open(p, 'wb').write(b); return
            except Exception as e:
                err = e; await asyncio.sleep(1+2*k)
        print('FAILED', v[0], t, repr(err))
async def main():
    await asyncio.gather(*[one(d['voice'], s) for d in data.values() for _, s in d['lines']])
    index = {}; n = 0
    for k, d in data.items():
        pack = b''; index[k] = {}
        for text, s in d['lines']:
            p = path(d['voice'], s)
            if not os.path.exists(p): continue
            b = open(p, 'rb').read(); index[k][text] = [len(pack), len(b)]; pack += b; n += 1
        open(os.path.join(out, k+'.mp3'), 'wb').write(pack); print(k, len(d['lines']), round(len(pack)/1e3), 'KB')
    json.dump(index, open(os.path.join(out, 'index.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('clips', n)
asyncio.run(main())
