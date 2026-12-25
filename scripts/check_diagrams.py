"""Run after import, before committing the new WebPs."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

for move in json.loads(Path('app/exercises.json').read_text(encoding='utf8')):
    path=move['image'].split('?')[0]
    with Image.open(path) as image:
        assert image.size==(900,450),path
        red,green,blue=np.asarray(image.convert('RGB'),dtype=np.int16).transpose(2,0,1)
        highlight=(red>green+55)&(red>blue+55)
        for frame in np.hsplit(highlight,2):
            assert frame.sum()>=50,(path,frame.sum())
