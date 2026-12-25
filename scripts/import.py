"""Rebuild Setyar's reviewed selection from pinned public-domain JSON only."""
import csv,hashlib,json,sys,urllib.request
from pathlib import Path
from illustrate import render
import os

os.chdir(Path(__file__).resolve().parents[1])
revision='a304abf2afcf2d2e89db658431f2a1ae52b5ebf1'
url=f'https://raw.githubusercontent.com/yuhonas/free-exercise-db/{revision}/dist/exercises.json'
raw=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(url,timeout=60).read()
if hashlib.sha256(raw).hexdigest()!='92bc8e1dc8f083023edfdf3e10eae7e829e9f64d3d3631d7d268b438b38dc248':
    sys.exit('Source digest changed. Check revision, license and data before updating.')
source={x['id']:x for x in json.loads(raw)}
out=[]
used=set()
Path('exercises').mkdir(exist_ok=True)
with open('scripts/review.tsv',encoding='utf8') as file:
    for row in csv.DictReader(file,delimiter='\t'):
        i=int(row['id'])
        sid=row['sourceId']
        if i!=len(out) or (sid and sid in used) or row['status'] not in ['review','approved']:
            sys.exit(f'Invalid row {i}')
        used.add(sid)
        entry=source[sid] if sid else {}
        title=entry.get('name','')
        en=row['en'] or title
        aliases=list(filter(None,row['aliases'].split('|')))
        if title and title!=en:aliases.append(title)
        if not (row['tip'] and row['fa'] and en):sys.exit(f'Missing text for {i}')
        instructions=entry.get('instructions',[])
        steps=row['stepsFa'].split('|')
        if (sid and not instructions) or len(steps)!=3 or not all(s.strip() for s in steps+instructions):
            sys.exit(f'Incomplete instructions for {i}')
        row['targets']={22:['quadriceps'],37:['shoulders'],39:['abdominals'],41:['lower back','glutes','abdominals'],56:['abductors']}.get(i,entry.get('primaryMuscles'))
        render(row)
        digest=hashlib.sha256(Path(f'exercises/{i}.webp').read_bytes()).hexdigest()[:10]
        out.append(dict(id=i,fa=row['fa'],en=en,group=row['group'],unit=row['unit'],tip=row['tip'],
                        targets=row['targets'],steps=steps,instructions=instructions,gear=row['gear'],aliases=aliases,image=f'exercises/{i}.webp?v={digest}'))
Path('app/exercises.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(f'{len(out)} movements, {sum(bool(r) for r in used)} upstream IDs')
