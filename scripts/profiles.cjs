const terrain = require('../terrain.js');
const fs = require('node:fs');
const {PNG} = require('pngjs');
const html = fs.readFileSync('index.html','utf8');
const profiles = {};
async function tile(url) {
  for (let i=0;i<3;i++) {
    try {
      const res = await fetch(url,{signal:AbortSignal.timeout(15000)});
      if (!res.ok) throw Error(String(res.status));
      return PNG.sync.read(Buffer.from(await res.arrayBuffer())).data;
    } catch(e) {
      if (i===2) throw e;
    }
  }
}
(async()=>{
  for (const list of ['CITIES','KNOWN_DARK_SITES']) {
    const block=html.split('const '+list+' = [')[1].split('];')[0];
    for (const [,a,b] of block.matchAll(/lat: ([-.0-9]+), lon: ([-.0-9]+)/g)) {
      const key=[+a,+b].join(',');
      if (profiles[key]) continue;
      const p=await terrain(+a,+b,tile);
      profiles[key]=p;
      console.log('::notice::',key,p.elevM,Math.max(...p.angles));
    }
  }
  fs.writeFileSync('data/horizons.js','const presetHorizons = '+JSON.stringify(profiles)+';');
})().catch(e=>{console.error('::error::'+e);process.exitCode=1});
