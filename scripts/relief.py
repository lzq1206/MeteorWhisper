from netCDF4 import Dataset
import numpy as np
from PIL import Image
from pathlib import Path

# NOAA ETOPO1 01m pixel registration, north first, 20 degree tiles.
out = Path('data/relief')
out.mkdir(exist_ok=True)
with Dataset('earth.nc') as ds:
    print('::notice::',ds.variables.keys(),getattr(ds,'title',''))
    data=ds['z']
    print('::notice::',data.shape)
    assert data.shape==(10800,21600)
    for y in range(9):
        row=data[(8-y)*1200:(9-y)*1200,:][::-1]
        for x in range(18):
            h=row[:,1200*x:1200*(x+1)].astype(float).clip(0,9000)
            code=np.rint(np.sqrt(h)*2.68).astype('uint8')
            Image.fromarray(code).save(out/f'{x}-{y}.png')
