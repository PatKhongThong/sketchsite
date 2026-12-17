"""Download verified Poly Haven maps. Run from the game root."""
import json, subprocess, hashlib
from pathlib import Path
def download(url):
 return subprocess.check_output(['curl','-fsSL','--max-time','35','--retry','1',url])
out=Path('assets/surfaces')
out.mkdir(exist_ok=True)
for name,options,res in [
 ('paving',['asphalt_02','asphalt_floor','rough_concrete_02'],'2k'),
 ('cast',['concrete_wall_004'],'2k'),
 ('metal',['metal_plate_02','metal_plate','painted_metal_01'],'1k'),
 ('weave',['fabric_pattern_07','denim_fabric','fabric_pattern_01'],'1k'),
 ('sky',['industrial_sunset_02','industrial_sunset_01','venice_sunset'],'1k')]:
 for asset in options:
  try:
   meta=json.loads(download('https://api.polyhaven.com/files/'+asset))
   for channel,ext in ([('hdri','hdr')] if name=='sky' else [('Diffuse','jpg'),('nor_gl','jpg'),('Rough','jpg')]):
    item=meta[channel][res][ext]
    assert item['url'].startswith('https://dl.polyhaven.org/')
    path=out/(name+'_'+channel+'.'+ext)
    if not path.exists() or hashlib.md5(path.read_bytes()).hexdigest()!=item['md5']:
     data=download(item['url'])
     assert hashlib.md5(data).hexdigest()==item['md5']
     path.write_bytes(data)
   (out/(name+'.txt')).write_text('Poly Haven / CC0\nhttps://polyhaven.com/a/'+asset+'\n')
   print(name,asset,flush=True)
   break
  except (KeyError,subprocess.CalledProcessError,AssertionError) as err:print(asset,err,flush=True)
