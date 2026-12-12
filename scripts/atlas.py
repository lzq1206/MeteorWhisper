"""Convert Falchi et al. 2016 (doi:10.5880/GFZ.1.4.2016.001) to SQM.
Input is artificial zenith luminance in mcd/m². Add natural background
0.174 mcd/m². Code 0 means no data, 1..255 maps 16..22 mag/arcsec².
"""
import numpy as np
from PIL import Image
import rasterio
from rasterio.windows import from_bounds
from rasterio.enums import Resampling
from pathlib import Path

path = max(Path('atlas').rglob('*.[tT][iI][fF]'), key=lambda p:p.stat().st_size)
with rasterio.open(path) as src:
    print('::notice::',path,src.bounds,src.shape,src.nodata,list(src.sample([(121.47,31.23),(91.11,29.65)])))
    for name, bounds, scale in [('world',(-180,-59,180,85),24), ('asia',(72,16,136,56),120)]:
        w,s,e,n=bounds
        data=src.read(1,window=from_bounds(*bounds,src.transform),
                      out_shape=((n-s)*scale,(e-w)*scale),resampling=Resampling.average,masked=True)
        sqm=12.6-2.5*np.log10((np.maximum(data.filled(0),0)+.174)/1000)
        codes=np.rint((sqm.clip(16,22)-16)*254/6+1).astype('uint8')
        codes[np.ma.getmaskarray(data)]=0
        Image.fromarray(codes).save(f'data/{name}.png')
