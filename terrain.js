// AWS Terrain Tiles, Terrarium encoding. Shared by the browser and preset builder.
async function terrainProfile(lat, lon, readPng, signal) {
  if (Math.abs(lat) > 84) throw Error('Outside Mercator coverage');
  const rad = Math.PI / 180, earth = 6371000, phi = lat * rad;
  const sin = Math.sin(phi), cos = Math.cos(phi);
  const ridge = new Float32Array(720);
  let ground, start = 0;
  // Keep tile counts bounded at high latitudes.
  const offset = Math.max(0, Math.floor(Math.log2(0.8 / cos)));
  for (const [level, end] of [[12,4000], [10,18000], [8,80000]]) {
    const z = level - offset, count = 2 ** z, world = count * 256;
    const x0 = (lon + 180) / 360 * world - .5;
    const y0 = (.5 - Math.asinh(Math.tan(phi)) / (2*Math.PI)) * world - .5;
    const spacing = 2 * Math.PI * earth * cos / world;
    const margin = Math.ceil(end / spacing * 1.09) + 2;
    const left = Math.floor((x0-margin)/256), top = Math.floor((y0-margin)/256);
    const cols = Math.floor((x0+margin)/256)-left+1;
    const rows = Math.floor((y0+margin)/256)-top+1;
    const width = cols*256, grid = new Float32Array(width*rows*256);
    let next = 0;
    async function load() {
      while (next < cols*rows) {
        signal?.throwIfAborted();
        const i = next++, x = i%cols, y = Math.floor(i/cols);
        const file = [z,(left+x+count)%count,top+y].join('/');
        const pixels = await readPng('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+file+'.png',signal);
        if (pixels.length !== 256*256*4) throw Error('Bad DEM tile');
        for (let k=0;k<65536;k++) {
          const j=k*4;
          if (!pixels[j+3]) throw Error('Missing terrain');
          grid[(256*y+(k>>8))*width+256*x+(k&255)] =
            Math.max(0,pixels[j]*256+pixels[j+1]+pixels[j+2]/256-32768);
        }
      }
    }
    await Promise.all(Array.from({length:5},load));
    function height(x,y) {
      x-=left*256; y-=top*256;
      const a=Math.floor(x), b=Math.floor(y), j=b*width+a;
      const u=x-a, v=y-b;
      return (grid[j]*(1-u)+grid[j+1]*u)*(1-v)+(grid[j+width]*(1-u)+grid[j+width+1]*u)*v;
    }
    if (start===0) ground=height(x0,y0);
    // Great-circle rays, observer eye 1.7 m, standard refraction effective radius.
    for (let i=0;i<ridge.length;i++) {
      const east=Math.sin(i*rad/2), north=Math.cos(i*rad/2);
      for (let d=start || spacing/2;d<=end;d+=spacing/2) {
        const sd=Math.sin(d/earth), cd=Math.cos(d/earth);
        const s=sin*cd+cos*sd*north;
        const dx=Math.atan2(east*sd*cos,cd-sin*s);
        const x=x0+world*dx/(2*Math.PI), y=world*(.5-Math.atanh(s)/(2*Math.PI))-.5;
        const rise=height(x,y)-ground-1.7-d*d/(2*7323000);
        if (rise>0) ridge[i]=Math.max(ridge[i],Math.atan2(rise,d)/rad);
      }
    }
    start=end;
  }
  return {elevM:Math.round(ground), angles:Array.from(ridge,a=>Math.round(a*100)/100)};
}
if (typeof module !== 'undefined') module.exports = terrainProfile;

// Same-origin, 1 arc-minute relief for locations without external tile access.
// Load only the 20° blocks intersecting the 80 km cap plus interpolation halo.
async function regionalTerrain(lat,lon) {
  const rad=Math.PI/180, phi=lat*rad, sin=Math.sin(phi), cos=Math.cos(phi);
  const blocks=new Map(), jobs=[];
  const span=Math.asin(Math.sin(.75*rad)/cos)/rad+.04;
  for (let x=Math.floor((lon+180-span)/20);x<=Math.floor((lon+180+span)/20);x++) {
    for (let y=Math.floor((90-lat-.8)/20);y<=Math.floor((90-lat+.8)/20);y++) {
      const id=((x+18)%18)+'-'+y;
      jobs.push((async()=>{
        const img=new Image();
        img.src='./data/relief/'+id+'.png';
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=1200;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(img,0,0);
        blocks.set(id,ctx.getImageData(0,0,1200,1200).data);
      })());
    }
  }
  await Promise.all(jobs);
  function pixel(x,y) {
    x=(x+21600)%21600;
    const tile=blocks.get(Math.floor(x/1200)+'-'+Math.floor(y/1200));
    return (tile[4*((y%1200)*1200+x%1200)]/2.68)**2;
  }
  function sample(lat,lon) {
    const x=(lon+180)*60-.5,y=(90-lat)*60-.5;
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    return (1-v)*((1-u)*pixel(a,b)+u*pixel(a+1,b))+v*((1-u)*pixel(a,b+1)+u*pixel(a+1,b+1));
  }
  const ground=sample(lat,lon);
  const angles=new Float32Array(720);
  for(let i=0;i<720;i++) {
    const east=Math.sin(i*rad/2),north=Math.cos(i*rad/2);
    for(let d=800;d<=80000;d+=800) {
      const sd=Math.sin(d/6371000),cd=Math.cos(d/6371000);
      const s=sin*cd+cos*sd*north;
      const dx=Math.atan2(east*sd*cos,cd-sin*s);
      const z=sample(Math.asin(s)/rad,lon+dx/rad);
      angles[i]=Math.max(angles[i],Math.atan2(z-ground-1.7-d*d/14646000,d)/rad);
    }
  }
  return {elevM:Math.round(ground),angles};
}
