"""Make a low-resolution parallax grid from the Blender background plate."""
from pathlib import Path
import numpy as np, torch, json
from mapanything.models import MapAnything
from mapanything.utils.image import load_images
torch.set_num_threads(4)
assets=Path('assets/terminal')
weights=next(Path.home().glob('.cache/huggingface/hub/models--facebook--map-anything-apache/snapshots/*/model.safetensors'))
model=MapAnything.from_pretrained(str(weights.parent)).eval()
views=load_images([str(assets/'refinery.png')],resize_mode='fixed_size',size=(504,252))
with torch.inference_mode():
 result=model.infer(views,use_amp=False,apply_mask=False,mask_edges=False)[0]
depth=result['depth_z'][0,...,0].cpu().numpy()
print(depth.shape)
if depth.shape[0]>depth.shape[1]: raise ValueError('Unexpected orientation')
grid=torch.nn.functional.interpolate(torch.from_numpy(depth)[None,None],size=(65,129),mode='bilinear',align_corners=True)[0,0].numpy()
lo,hi=np.nanpercentile(grid,[3,80])
grid=np.clip(np.nan_to_num((grid-lo)/max(hi-lo,1e-5)),0,1)
(assets/'relief.json').write_text(json.dumps(np.rint(grid*255).astype(int).flatten().tolist(),separators=(',',':')))
print('Depth range',lo,hi)
