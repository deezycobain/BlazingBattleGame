"""Extract a design reference losslessly; never edit gameplay source files."""
from PIL import Image
from pathlib import Path
import hashlib,json,re
root=Path(__file__).resolve().parent.parent
source=root/'assets/sprites/enemies/road_rookie/road_rookie_idle.png'
out=root/'animation-lab/workspaces/road-rookie';out.mkdir(parents=True,exist_ok=True)
Image.open(source).crop((0,0,543,724)).save(out/'master.png')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
unit=json.loads((root/'assets/characters/itachi/data/unit.json').read_text())
animations=unit['animation_standard']['animations']
clips={key:animations[key]['frames'] for key in ['idle','run','basic_attack']}
clips['jutsu']=animations['jutsu']['tsukuyomi']['frames']
manifest={'unit':'road_rookie','master':{'url':'workspaces/road-rookie/master.png','source':'assets/sprites/enemies/road_rookie/road_rookie_idle.png','source_sha256':sha(source),'source_rect':[0,0,543,724],'sha256':sha(out/'master.png'),'status':'existing gameplay design reference; not a new production animation approval'},'reference':{kind:[{'number':i+1,'url':'../assets/characters/itachi/'+p,'sha256':sha(root/'assets/characters/itachi'/p)} for i,p in enumerate(paths)] for kind,paths in clips.items()},'contract':json.loads((root/'config/motion-production-templates.json').read_text())}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
lab=root/'animation-lab/index.html'
text=lab.read_text()
text,count=re.subn(r'var WORKSPACE=.*?;\nfunction number',lambda m:'var WORKSPACE='+json.dumps(manifest,separators=(',',':'))+';\nfunction number',text,flags=re.S)
if count!=1:raise RuntimeError('Expected one existing Animation Lab workspace manifest')
lab.write_text(text)

print('Prepared lossless Road Rookie master and numbered readonly Itachi references; gameplay files unchanged.')
