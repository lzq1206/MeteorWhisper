// IMO activity maxima: geometric geocentric solar longitude, J2000 ecliptic.
// Earth is opposite the Sun. Solve in UTC and only then convert to civil time.
const peakLongitudes = {GEM:262.2, PER:140, QUA:283.15, ETA:45.5, SDA:128, ORI:208, LYR:32.32, LEO:235.27, URS:270.7, DRA:195.4};
const peakCache = new Map();
const toEcliptic = Astronomy.Rotation_EQJ_ECL();
function solarLongitude(ms) {
  const earth = Astronomy.HelioVector('Earth',new Date(ms));
  const v = Astronomy.RotateVector(toEcliptic,earth);
  return Math.atan2(v.y,v.x)*180/Math.PI+180;
}
function peakTime(shower,year) {
  const key=shower.id+year;
  if (!peakCache.has(key)) {
    const target=peakLongitudes[shower.id];
    let lo=Date.UTC(year,0,1), hi=Date.UTC(year+1,0,1);
    const start=solarLongitude(lo);
    const unwrapped=target<start ? target+360 : target;
    while (hi-lo>1000) {
      const mid=Math.floor((lo+hi)/2);
      const angle=solarLongitude(mid);
      if ((angle<start ? angle+360 : angle)<unwrapped) lo=mid;
      else hi=mid;
    }
    peakCache.set(key,Math.round(hi/60000)*60000);
  }
  return peakCache.get(key);
}
function daysFromShowerPeak(date,shower) {
  const year=date.getUTCFullYear();
  const diff=date-peakTime(shower,year);
  const other=date-peakTime(shower,year+Math.sign(diff));
  return (Math.abs(other)<Math.abs(diff) ? other : diff)/86400000;
}
function findNearestShower(date) {
  return METEOR_SHOWERS.map(shower=>({shower,daysDiff:Math.abs(daysFromShowerPeak(date,shower))}))
    .sort((a,b)=>a.daysDiff-b.daysDiff)[0];
}

let zone, clock;
const localTimes=new Map();
function selectZone(lat,lon) {
  let id=tzlookup(lat,lon);
  // Use China Standard Time across mainland China.
  if (id==='Asia/Urumqi') id='Asia/Shanghai';
  if (id===zone) return false;
  zone=id;
  clock=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  localTimes.clear();
  return true;
}
function wallMillis(ms) {
  const fields={};
  for(const part of clock.formatToParts(ms)) fields[part.type]=Number(part.value);
  return Date.UTC(fields.year,fields.month-1,fields.day,fields.hour,fields.minute);
}
function observingTime(ms) {
  const wall=new Date(wallMillis(ms)-12*3600000);
  return {dateStr:wall.toISOString().slice(0,10),minutesFromNoon:wall.getUTCHours()*60+wall.getUTCMinutes()};
}
function makeDateFromLocal(dateStr,minutesFromNoon) {
  const target=Date.parse(dateStr+'T12:00:00Z')+minutesFromNoon*60000;
  if (!localTimes.has(target)) {
    // Prefer the first occurrence on a DST fold. Shift skipped times forward.
    const candidates=[target-86400000,target+86400000].map(t=>target+t-wallMillis(t));
    const valid=candidates.filter(t=>wallMillis(t)===target);
    if (localTimes.size>3000) localTimes.clear();
    localTimes.set(target,valid.length?Math.min(...valid):Math.max(...candidates));
  }
  return new Date(localTimes.get(target));
}
