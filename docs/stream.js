/* Streaming front end for the Godot runtime. Distances are in model metres.
 * No backend, SharedArrayBuffer or cross-origin isolation required. */
'use strict';
const KB=1000, MB=1000000;
const loading={transfer:0, files:0, failed:0, started:0, last:0};
async function readNet(path,expected=0,signal) {
  const timer=new AbortController();
  const cancel=()=>timer.abort();
  const late=setTimeout(()=>timer.abort(new Error('Timeout '+path)),path.startsWith('world/')?45000:60000);
  signal?.addEventListener('abort',cancel,{once:true});
  let buf;
  try {
    const response=await fetch(path,{signal:timer.signal});
    if(!response.ok)throw Error(path+' ('+response.status+')');
    buf=await response.arrayBuffer();
  } finally {
    clearTimeout(late);
    signal?.removeEventListener('abort',cancel);
  }
  if(expected&&buf.byteLength!==expected)throw Error('Size mismatch: '+path);
  loading.transfer+=buf.byteLength;
  loading.files++;
  return new Uint8Array(buf);
}
async function gunzip(data){
  // Some servers already send .gz with Content-Encoding: gzip.
  if(data[0]!==31||data[1]!==139)return data;
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function fetchJSON(path){
  const data=await readNet(path);
  return JSON.parse(new TextDecoder().decode(await gunzip(data)));
}
class Districts {
  constructor(rows,quality,notify) {
    this.rows=rows;
    this.quality=quality;
    this.notify=notify;
    this.onstage=new Set();
    this.missing=new Set();
    this.critical=new Set();
    this.inflight=new Map();
    this.cache=new Map();
    this.cacheSize=0;
    this.reserve=new Set();
    this.needed=new Set();
    this.trash=[];
    this.retry=new Map();
    this.blocked=new Set();
    this.current=-1;
    this.loading=true;
    this.active=false;
    this.revealed=0;
    this.epoch=0;
    this.safety=[];
    this.prediction=[0,0,0];
    this.predTime=0;
    this.urgent=new Set();
    this.pending=[];
    this.point=[Infinity,Infinity,Infinity];
    this.look=[0,0,0];
    this.requiredTotal=0;
    this.highWater=0;
    this.stuckAt=0;
    this.stuckTime=0;
    this.decodeStart=0;
    this.error=false;
    this.total=0;
    this.fetched=0;
    this.unloaded=0;
    this.small=matchMedia('(pointer:coarse)').matches;
    this.maxBytes=(this.small?14:36)*MB;
    this.limits=[5,6,8];
    this.backgroundTimer=0;
    this.endFrame=0;
    this.decoding=new Set();
    this.decoded=new Map();
    this.aheadBytes=0;
    this.maxAhead=(this.small?7:13)*MB;
    this.worker=null;
    try{
      this.worker=new Worker('unpack.js');
      this.worker.onmessage=({data})=>data.error?this.useMainThread():this.complete(data);
      this.worker.onerror=e=>{
        e.preventDefault();
        this.useMainThread();
      };
    }catch(_){this.useMainThread()}
    this.types=[];
    // The Beacon is visible from inside B12, almost 820 m away. Pin the
    // lighthouse and breakwater only, without streaming the whole coast.
    this.beacon=new Uint8Array(rows.length);
    // Hot-loop copy of the band and six bounds in a contiguous array.
    this.boxes=new Float64Array(rows.length*7);
    for(let n=0;n<rows.length;n++){
      const r=rows[n];
      const [h,k]=r;
      for(let j=2;j<8;j++)r[j]/=10;
      for(let j=1;j<8;j++)this.boxes[n*7+j-1]=r[j];
      if((k===0||k===11)&&r[2]<-900&&r[5]>-953&&r[4]<55&&r[7]>9)this.beacon[n]=1;
      if(!this.types[k])this.types[k]=[];
      this.types[k].push(n);
    }
  }
  // Distance to a sector's true AABB, including any long floor/roof spans.
  dist(id,x,y,z) {
    const r=this.rows[id];
    const a=Math.max(r[2]-x,x-r[5],0),b=Math.max(r[3]-y,y-r[6],0),c=Math.max(r[4]-z,z-r[7],0);
    return Math.sqrt(a*a+b*b+c*c);
  }
  focus(place) {
    this.loading=true;
    this.active=true;
    this.revealed=0;
    this.epoch++;
    this.frozen=false;
    this.look=place.dir;
    this.aerial=place.fly;
    this.predTime=0;this.prediction=[0,0,0];
    this.center(...place.p,0,0,0,true);
  }
  release() {
    this.loading=false;
    this.revealed=performance.now();
    this.center(...this.point,...this.look,true);
  }
  settings(q) {
    if(this.quality===q)return;
    this.quality=q;
    for(const id of this.onstage)if(this.rows[id][1]>=6&&this.rows[id][1]<=10) this.evict(id);
    if(this.active)this.center(...this.point,...this.look,true);
  }
  center(x,y,z,dx,dy,dz,force=false,speed=0) {
    const prev=this.point;
    if(!force && (x-prev[0])**2+(y-prev[1])**2+(z-prev[2])**2<1.7**2 &&
        Math.abs(this.look[0]-dx)+Math.abs(this.look[2]-dz)<.52 && performance.now()-this.lastScan<1200)return;
    const now=performance.now(),secs=(now-this.predTime)/1000;
    if(secs>.015&&secs<.65&&prev[0]!==Infinity&&!force){
      this.prediction=[x,y,z].map((p,j)=>Math.max(-55,Math.min(55,(p-prev[j])/secs)));
    }else this.prediction=[0,0,0];
    this.predTime=now;
    const [vx,vy,vz]=this.prediction;
    const fastXZ=Math.hypot(vx,vz);
    this.lastScan=now;
    this.reserve.clear();
    this.point=[x,y,z];
    if(dx||dz||dy)this.look=[dx,dy,dz];
    const q=this.quality, v=Math.min(speed,36);
    const rows=this.rows;
    // Reach of every band, the same numbers as in terrain.gd. A sector is
    // fetched a little before its first part starts to appear.
    const scale=[.80,1,1.35][q];
    const lead=1.04;
    // Bands are additive. Depth, glass, doors, and physics share the same transform.
    const sky=Math.min(1,Math.max(0,(y-16)/42));
    const ranges=[460,240,110,46,18,920/scale,330,190,125,72,34,300,0,78,38,18,10,170].map(r=>r*scale*lead+2);
    const climb=Math.min(1,Math.max(0,(y-14)/40))*1100;
    ranges[0]+=climb;ranges[11]+=climb;
    ranges[12]=21+v*.30;
    const floor=[210,105,42,15,5,430,150+sky*150,73+sky*117,30,16,6,62,this.aerial?26:17,48,22,10,5,60];
    if(this.aerial)floor[0]=ranges[0];
    const lag=[60,30,16,9,6,250,26,25,18,12,8,60,15,18,10,7,5,30];
    const urgent=new Set(),recommended=new Set();
    const needed=new Set(),critical=new Set(),safety=[],pending=[],kits=new Map(),requiredKits=new Set();
    let required=0;
    const boxes=this.boxes;
    // Before a full distance check, reject only cells that cannot meet
    // any visibility, retention, or predictive physics threshold.
    const radius=ranges.map((r,i)=>Math.max(floor[i],r+lag[i]));
    if(!this.loading&&v>1.5)radius[12]=110;
    for(let id=0;id<rows.length;id++){
      const j=id*7,k=boxes[j];
      if(k===-2)continue;
      const landmark=this.beacon[id]===1;
      if(k>=0&&!landmark){
        const e=radius[k];
        if(boxes[j+1]-x>e||x-boxes[j+4]>e||
           boxes[j+3]-z>e||z-boxes[j+6]>e||
           boxes[j+2]-y>e||y-boxes[j+5]>e)continue;
      }
      const r=rows[id];
      const d=k===-1?0:this.dist(id,x,y,z),physics=k===12;
      const loaded=this.onstage.has(id);
      let req=k===-1||d<=floor[k]||(landmark&&x< -55&&Math.abs(z)<160&&this.look[0]<-.28);
      let want=k===-1||landmark||d<=ranges[k]||req;
      let ahead=d;
      if(physics&&!this.loading&&d<110&&v>1.5){
        // Fast sweeps need the path ahead including the option to descend.
        const zoom=fastXZ>10;
        const nextY=zoom&&y>36 ? Math.min(29,y+vy*1.25) : y+vy*1.25;
        ahead=Math.min(d,this.dist(id,x+vx*.57,y+vy*.57,z+vz*.57),
          this.dist(id,x+vx*1.18,nextY,z+vz*1.18),this.dist(id,x+vx*1.91,nextY,z+vz*1.91));
        if(ahead<(zoom?13:8))want=true;
      }
      if(!want && !(loaded&&d<ranges[k]+lag[k]))continue;
      // Physics stays omnidirectional. Prefer visible cells in deferred bands.
      let side=0;
      if(!physics&&k!==-1&&d>1.){
        const a=(r[2]+r[5])*.5-x,b=(r[3]+r[6])*.5-y,c=(r[4]+r[7])*.5-z;
        side=(a*this.look[0]+b*this.look[1]+c*this.look[2])/Math.max(1,Math.sqrt(a*a+b*b+c*c));
        if(this.loading&&req&&(k===0||k===1||k===11)&&side<-.25&&d>27)req=false;
        if(k===11 && !landmark && !loaded && side<-.25 && d>72 && !req)continue;
      }
      needed.add(id);
      if(physics && !loaded && d<8)safety.push(id);
      if(req){
        critical.add(id);
        required+=r[8]+Math.min(r[9]*.065,1.2*MB)+2800;
      }
      if(loaded||id===this.current)continue;
      let priority=(req?0:40)+d/(ranges[k]||1)*8+(k===-1?-20:physics?-9-side*2:[2,4,6,9,12,1,2,3,7,8,11,13,0,5,8,10,12,3][k]-side*3);
      // Cache possible landing surfaces during level flight. Postpone constructing
      // Jolt bodies far below the player until descent, or until a roof is close.
      if(physics&&!this.loading&&q===0&&y>35&&y-r[6]>18&&vy>-6){
        this.reserve.add(id);
        pending.push([id,20+ahead*.6]);
        continue;
      }
      if(physics&&!this.loading) {
        priority=Math.min(-4+ahead*.6+(d-ahead)*.05,priority);
        if(d<10||ahead<4.5){
          priority=d<10?-34+d:-20+ahead+.1*d;
          urgent.add(r[0]);
        }
        if(d<17||ahead<9)recommended.add(r[0]);
      }
      if(r[12])for(const link of r[12]){
        kits.set(link,Math.min(priority-1.5,kits.get(link)??Infinity));
        if(req)requiredKits.add(link);
      }
      pending.push([id,priority]);
    }
    // Shared furniture is loaded only when the associated placement is in range.
    // Keep each small kit resident so a repeat visit reuses the same GPU meshes.
    for(const [id,priority] of kits){
      if(this.onstage.has(id))continue;
      needed.add(id);
      if(requiredKits.has(id)){
        critical.add(id);
        const r=rows[id];
        required+=r[8]+Math.min(r[9]*.065,1.2*MB)+2800;
      }
      if(id!==this.current)pending.push([id,priority]);
    }
    for(const id of this.onstage)if(!needed.has(id)&&rows[id][1]>=0)this.evict(id);
    this.urgent=urgent;
    this.recommended=recommended;
    this.requiredTotal=required;
    this.needed=needed;
    this.critical=critical;
    this.safety=safety;
    for(const id of this.decoded.keys())if(id!==this.current&&(!needed.has(id)||this.loading&&!critical.has(id)))this.freeDecoded(id);
    this.pending=pending.sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
    if(this.inflight.size) {
      const stillNeeded=new Set(this.pending.map(id=>rows[id][0]));
      const emergency=[...urgent].some(h=>!this.cache.has(h)&&!this.inflight.has(h));
      for(const [key,job] of this.inflight) {
        if(!stillNeeded.has(key) && (this.loading||job.bytes>145000&&job.band!==12) && !this.cache.has(key)) job.cancel.abort();
        else if(emergency && job.band!==12 && !this.loading && job.bytes>120000 && !this.recommended.has(key))job.cancel.abort();
      }
    }
    this.pump();
  }
  safe(x,y,z) {
    let safe=true;
    for(const id of this.safety)if(!this.onstage.has(id)&&this.dist(id,x,y+.83,z)<2.15){safe=false;break}
    if(!safe && !this.stuckAt) this.stuckAt=performance.now();
    if(safe && this.stuckAt){
      this.stuckTime+=performance.now()-this.stuckAt;
      this.stuckAt=0;
    }
    return safe;
  }
  ready(){
    if(!this.active||!this.critical.size)return false;
    for(const id of this.critical)if(!this.onstage.has(id))return false;
    return true;
  }
  fraction(){
    let n=0;
    for(const id of this.critical){
      const r=this.rows[id];
      const part=this.onstage.has(id)?1:this.cache.has(r[0])?.61:0;
      n+=part*(r[8]+Math.min(r[9]*.065,1.2*MB)+2800);
    }
    return n/Math.max(this.requiredTotal,1);
  }
  cachePut(h,bytes){
    const prior=this.cache.get(h);
    if(prior)this.cacheSize-=prior.length;
    this.cache.delete(h);
    this.cache.set(h,bytes);
    this.cacheSize+=bytes.length;
    if(this.cacheSize<=this.maxBytes)return;
    const pinned=new Set(this.pending.filter(id=>!this.onstage.has(id)).map(id=>this.rows[id][0]));
    for(const [k,b] of this.cache){
      if(this.cacheSize<=this.maxBytes)break;
      if(pinned.has(k)||k===h)continue;
      this.cache.delete(k);
      this.cacheSize-=b.length;
    }
  }
  // Keep a small, bounded queue of upload-ready geometry. Worker transfer
  // never detaches the underlying cache entry. Safari can also decode in-page.
  filtered(id){
    const k=this.rows[id][1];
    return k>=0&&(k<=5||k>=11);
  }
  useMainThread(){
    this.worker?.terminate();
    this.worker=null;
    for(const id of this.decoding)this.aheadBytes-=this.rows[id][9];
    this.decoding.clear();
    this.pump();
  }
  slice(id){
    const r=this.rows[id],buf=this.cache.get(r[0]),off=r[11]||0;
    return buf.subarray(off,off+r[8]);
  }
  prepare(){
    if(this.decoding.size>=(this.worker?3:1)||this.aheadBytes>=this.maxAhead)return;
    for(const id of this.pending){
      if(id===this.current||this.onstage.has(id)||!this.needed.has(id)||this.reserve.has(id)||!this.filtered(id)||this.decoded.has(id)||this.decoding.has(id))continue;
      if(this.loading&&!this.critical.has(id))continue;
      const r=this.rows[id];
      if(!this.cache.has(r[0]))continue;
      const job={id,packet:this.slice(id),band:r[1],size:r[9]};
      this.decoding.add(id);
      this.aheadBytes+=r[9];
      if(this.worker){
        const copy=job.packet.slice();
        this.worker.postMessage({...job,packet:copy},[copy.buffer]);
      }else{
        expandSector(job).then(bytes=>this.complete({id,bytes}),err=>this.complete({id,error:String(err)}));
      }
      if(this.decoding.size>=(this.worker?3:1)||this.aheadBytes>=this.maxAhead)break;
    }
  }
  complete({id,bytes,error}){
    if(!this.decoding.delete(id))return;
    const r=this.rows[id];
    if(error||!this.needed.has(id)||this.onstage.has(id)||this.loading&&!this.critical.has(id)){
      this.aheadBytes-=r[9];
      if(error&&this.needed.has(id))this.discard(r[0],Error(error));
    }else this.decoded.set(id,bytes);
    this.pump();
  }
  freeDecoded(id){
    if(this.decoded.delete(id))this.aheadBytes-=this.rows[id][9];
  }
  pump(){
    if(!this.active||this.error)return;
    this.prepare();
    const columns=this.limits[this.quality];
    if(this.inflight.size>=columns)return;
    let waiting=0;
    const seen=new Set();
    const dedicated=this.urgent.size>0&&this.urgent.size<80&&[...this.urgent].some(h=>!this.cache.has(h));
    for(const id of this.pending){
      if(id===this.current||this.onstage.has(id)||!this.needed.has(id))continue;
      const r=this.rows[id],h=r[0];
      if(this.loading&&!this.critical.has(id))continue;
      if(seen.has(h))continue;
      seen.add(h);
      if(this.cache.has(h)){
        if(!this.reserve.has(id))waiting+=this.cache.get(h).length;
        continue;
      }
      if(this.inflight.has(h)||this.blocked.has(h))continue;
      if(dedicated && r[1]!==12 && r[8]>120000)continue;
      // A bounded compressed backlog prevents racing through RAM during a jump.
      if(waiting>7*MB&&this.current>=0&&r[1]!==12)break;
      const cancel=new AbortController();
      const promise=readNet('world/'+h+'.kz',r.length>11?0:r[8],cancel.signal).then(bytes=>{
        this.fetched+=bytes.length;
        this.cachePut(h,bytes);
      }).catch(err=>{if(err?.name!=='AbortError')this.failed(h,err)}).finally(()=>{
        this.inflight.delete(h);
        this.pump();
      });
      this.inflight.set(h,{promise,cancel,band:r[1],bytes:r[8]});
      if(this.inflight.size>=columns)break;
    }
  }
  failed(h,err) {
    const count=1+(this.retry.get(h)||0);
    this.retry.set(h,count);
    this.blocked.add(h);
    loading.failed++;
    if(count>3){
      this.error=true; this.notify('network',err);
      return;
    }
    setTimeout(()=>{this.blocked.delete(h);this.pump()},300*2**count);
  }
  resume(){
    this.error=false;
    this.retry.clear();this.blocked.clear();
    this.pump();
  }
  next(){
    if(this.current>=0 || this.trash.length)return -1;
    for(const id of this.pending){
      if(this.onstage.has(id)||this.reserve.has(id)||!this.needed.has(id))continue;
      if(this.loading&&!this.critical.has(id))continue;
      if(this.rows[id][12]?.some(link=>!this.onstage.has(link)))continue;
      if(this.filtered(id)?this.decoded.has(id):this.cache.has(this.rows[id][0])){
        this.current=id;
        this.decodeStart=performance.now();
        return id;
      }
    }
    this.pump();
    return -1;
  }
  packet(id) {
    if(this.filtered(id))return this.decoded.get(id);
    const data=this.slice(id);
    return data.byteLength===data.buffer.byteLength?data:data.slice();
  }
  discard(key,error){
    if(this.cache.has(key)){this.cacheSize-=this.cache.get(key).length;this.cache.delete(key)}
    this.failed(key,error);
  }
  reject(id){
    this.current=-1;
    this.freeDecoded(id);
    this.discard(this.rows[id][0],Error('Invalid model sector '+id));
  }
  delivered(id){
    this.current=-1;
    this.freeDecoded(id);
    this.retry.delete(this.rows[id][0]);
    this.onstage.add(id);
    this.total+=this.rows[id][9];
    this.highWater=Math.max(this.highWater,this.total);
    if(!this.needed.has(id)&&this.rows[id][1]>=0)this.evict(id);
    this.pump();
  }
  evict(id){
    this.onstage.delete(id);
    this.trash.push(id);
    this.total-=this.rows[id][9];
    this.unloaded++;
  }
  obsolete(){
    return this.trash.length?JSON.stringify(this.trash.splice(0,128)):'';
  }
}

// Baked ambient contact pages. These must never block navigation or starve
// the physics fetches. The global probe field also works without this cache.
class LightPages {
  constructor(rows) {
    this.rows=rows||[];
    this.queue=[];
    this.ready=new Map();
    this.here=[];
    this.want=new Map();
    this.inflight=new Set();
    this.retry=new Map();
    this.cache=new Map();
    this.available=Array(27).fill(-1);
    this.current=-1;
    this.delivered=0;
    this.bytes=0;
    this.last=0;
  }
  locate(x,height,z) {
    const a=x+224,b=352-z,c=height+3.615;
    if((a-this.here[0])**2+(b-this.here[1])**2+(c-this.here[2])**2<3&&performance.now()-this.last<1800)return;
    this.here=[a,b,c];this.last=performance.now();
    const want=new Map();
    for(let i=Math.floor((a-23)/32);i<=Math.floor((a+23)/32);i++)
    for(let j=Math.floor((b-23)/32);j<=Math.floor((b+23)/32);j++)
    for(let k=Math.floor((c-13)/16);k<=Math.floor((c+13)/16);k++){
      if(i<0||j<0||k<0||i>=15||j>=22||k>=3)continue;
      const id=i+15*j+330*k,slot=i%3+3*(j%3)+9*k;
      if(!this.rows[id]||this.available[slot]===id)continue;
      const dx=Math.max(Math.abs(a-32*i-16)-16,0),dy=Math.max(Math.abs(b-32*j-16)-16,0);
      const dh=Math.max(Math.abs(c-16*k-8)-8,0);
      const d=Math.hypot(dx,dy,dh*1.55);
      if(d>23)continue;
      want.set(id,{slot,d});
    }
    this.want=want;
    for(const key of this.ready.keys())if(!want.has(key))this.ready.delete(key);
    this.queue=Array.from(want.keys()).filter(id=>!this.ready.has(id)&&!this.inflight.has(id)).sort((a,b)=>want.get(a).d-want.get(b).d);
    this.pump();
  }
  pump(){
    while(this.queue.length&&this.inflight.size<2){
      const id=this.queue.shift();
      if(this.cache.has(id)){this.ready.set(id,this.cache.get(id));continue}
      if(this.retry.get(id)>performance.now())continue;
      const [key,n]=this.rows[id];
      this.inflight.add(id);
      readNet('world/light-'+key+'.bin',n).then(bytes=>{
        if(this.want.has(id))this.ready.set(id,bytes);
        this.cache.set(id,bytes);
        this.bytes+=n;
        if(this.cache.size>35)this.cache.delete(this.cache.keys().next().value);
      }).catch(()=>{this.retry.set(id,performance.now()+5000)}).finally(()=>{
        this.inflight.delete(id);
        this.pump();
      });
    }
  }
  next(){
    if(!this.ready.size)return -1;
    let pick=-1,near=Infinity;
    for(const id of this.ready.keys()){
      const d=this.want.get(id)?.d;
      if(d<near){pick=id;near=d}
    }
    this.current=pick;
    return pick;
  }
  pop(){
    const id=this.current;
    const tile=this.ready.get(id);
    this.ready.delete(id);
    this.available[this.want.get(id).slot]=id;
    this.delivered++;
    return tile;
  }
}
