'use strict';
// Soft edges for slats, leaves and dissolving objects. Godot discards or keeps
// a whole pixel. Here its opacity becomes the number of covered samples, but
// only for the programs that were written for it.
(()=>{
  const P=globalThis.WebGL2RenderingContext?.prototype;
  if(!P)return;
  const COVERAGE=0x809E,source=P.shaderSource,attach=P.attachShader,use=P.useProgram;
  const marked=new WeakSet();
  P.shaderSource=function(shader,text){
    if(/#define ALPHA_SCISSOR_USED/.test(text)&&!/#define MODE_RENDER_DEPTH/.test(text)){
      const keep=text.replace(/(if \(alpha < alpha_scissor_threshold\) \{\s*discard;\s*\}\s*)alpha = 1\.0;/g,'$1');
      if(keep!==text){marked.add(shader);text=keep}
    }
    source.call(this,shader,text);
  };
  P.attachShader=function(program,shader){
    if(marked.has(shader))marked.add(program);
    attach.call(this,program,shader);
  };
  let on=false;
  P.useProgram=function(program){
    const want=!!program&&marked.has(program);
    if(want!==on){on=want;if(on)this.enable(COVERAGE);else this.disable(COVERAGE)}
    use.call(this,program);
  };
})();
class Visitor {
  constructor(view, settings) {
    this.view=view;
    this.options=settings;
    this.active=false;
    this.inGame=false;
    this.controls=new Set();
    this.pad=[0,0];this.sprint=false;
    this.dx=0;this.dy=0;
    this.actions=[];
    this.stamp=0;
    this.statsOn=new URLSearchParams(location.search).has('stats');
    this.history=[];
    this.mask=0;
    this.capture=false;
    this.ambient=false;
    this.canvas=document.getElementById('campus');
    this.engine=null;
    this.status=null;
    this.autoScale=1;
    this.began=performance.now();
    this.sizes=null;
    this.compressed=0;
    this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();view.fault('gpu')});
    this.install();
  }
  install(){
    // Narrow bridge. Only the self-hosted player can consume sector bytes.
    const v=this;
    window.KAUST={
      controls:()=>v.poll(),
      metrics:()=>v.statsOn,
      lightNext:()=>v.lights?.next()??-1,
      lightBytes:()=>v.lights.pop(),
      boot:()=>JSON.stringify(v.options),
      begin:(place,x,y,z)=>{
        const dest=v.view.byId[place];
        if(!dest)return;
        v.loading=true;
        if(v.current!==place){
          v.current=place;
          v.stream.focus(dest);
          v.view.depart(dest);
        }
      },
      fetchEngine:file=>v.fetchEngine(file),
      state:t=>v.report(JSON.parse(t)),
      next:()=>v.stream.next(),
      band:i=>v.stream.rows[i][1],
      lengthOf:i=>v.stream.rows[i][9],
      packet:i=>v.stream.packet(i),
      delivered:i=>v.stream.delivered(i),
      reject:i=>v.stream.reject(i),
      obsolete:()=>v.stream.obsolete(),
      safe:(x,y,z)=>v.stream.safe(x,y,z),
      kitReady:()=>v.stream.onstage.has(0),
      arrivalReady:()=>v.stream.ready(),
      note:(s,t)=>v.view.note(s,t),
      fault:s=>v.view.fault(s),
      panel:(car,here,data)=>v.view.panel(car,here,JSON.parse(data)),
      arrived:k=>v.arrived(k)
    };
  }
  async fetchEngine(file){
    const wasm=file.endsWith('.wasm');
    if(!wasm&&!file.endsWith('.pck'))return fetch(file);
    const name=wasm?'engine':'tour';
    const parts=this.sizes.shards[name];
    let start=0;
    const queue=[];
    const read=async ([key,length])=>{
      for(let i=0;i<3;i++){
        try{
          const bytes=await readNet('world/boot-'+key+'.bin',length);
          this.compressed+=bytes.byteLength;
          return {bytes};
        }catch(error){
          if(i===2)return {error};
          await new Promise(r=>setTimeout(r,350*(i+1)));
        }
      }
    };
    const prime=()=>{
      while(start<parts.length&&queue.length<3)queue.push(read(parts[start++]));
    };
    prime();
    const response=new ReadableStream({
      async pull(control){
        if(!queue.length){control.close();return}
        const {bytes,error}=await queue.shift();
        if(error){control.error(error);return}
        prime();
        control.enqueue(bytes);
      }
    });
    const signal=response.pipeThrough(new DecompressionStream('gzip'));
    return new Response(signal,{headers:{'Content-Type':wasm?'application/wasm':'application/octet-stream','Content-Length':String(wasm?this.sizes.wasm:this.sizes.pck)}});
  }
  adjust(){
    const coarse=matchMedia('(pointer:coarse)').matches;
    const cap=(coarse?[1.4,2.0,3.0]:[1.4,2.2,3.4])[this.options.quality]*1e6;
    const ratio=Math.min(Math.max(1,devicePixelRatio),Math.sqrt(cap/(innerWidth*innerHeight)));
    const w=Math.max(2,Math.round(innerWidth*ratio/2)*2),h=Math.max(2,Math.round(innerHeight*ratio/2)*2);
    if(this.canvas.width!==w||this.canvas.height!==h){
      this.canvas.width=w;this.canvas.height=h;
    }
  }
  async start(dest) {
    if(this.active)return this.go(dest);
    this.active=true;this.loading=true;
    this.options.place=dest.id;
    this.current=dest.id;
    this.began=loading.started=performance.now();
    this.adjust();
    if(!window.isSecureContext){this.view.fault('secure');return}
    if(!('DecompressionStream'in window)||!('WebAssembly'in window)||!('TransformStream'in window)){this.view.fault('upgrade');return}
    this.view.depart(dest);
    try {
      const js=new Promise((ok,no)=>{
        if(window.Engine){ok();return}
        const tag=document.createElement('script');
        tag.src='godot.js';tag.onload=ok;tag.onerror=no;document.head.appendChild(tag);
      });
      const cells=fetchJSON('cells.gz?v=1.6.0').then(rows=>{
        this.stream=new Districts(rows,this.options.quality,(type,err)=>this.view.fault(type,err));
        this.stream.focus(dest);
      });
      [this.sizes]=await Promise.all([fetchJSON('sizes.json?v=1.6.0'),js,cells]);
      this.lights=new LightPages(this.sizes.lights);
      this.lights.locate(...dest.p);
      const missing=Engine.getMissingFeatures({threads:false});
      if(missing.length){console.warn('Features',missing);this.view.fault('gpu');return}
      this.engine=new Engine({
        canvas:this.canvas,executable:'godot',mainPack:'tour.pck',
        args:[],fileSizes:{'godot.wasm':this.sizes.wasm,'tour.pck':this.sizes.pck},
        canvasResizePolicy:0,focusCanvas:false,persistentPaths:[],experimentalVK:false,
        onPrint:s=>console.info(s),
        onPrintError:s=>{console.error(s);if(/failed to load script|runtimeerror|out of memory|script error|maximum memory/i.test(s))this.view.fault('engine',s)},
        onExit:code=>{if(code)this.view.fault('engine',code)}
      });
      await this.engine.startGame();
      this.booted=performance.now();
      this.adjust();
    }catch(e){this.view.fault('engine',e)}
  }
  arrived(id){
    this.loading=false;
    const t=performance.now();
    this.arrival={place:id,ms:Math.round(t-this.began),bytes:loading.transfer,files:loading.files,raw:this.stream.total,tiles:this.stream.onstage.size};
    console.info('KAUST ready '+JSON.stringify(this.arrival));
    this.history.push(this.arrival);
    this.framesAt=0;this.period=0;
    this.stream.release();
    this.view.arrived(this.view.byId[id]);
  }
  report(s){
    this.status=s;
    const t=performance.now(),dt=t-this.stamp;
    if(this.prev&&!this.loading&&this.inGame){
      const diff=s[21]-this.prev[21];
      this.fps=(this.fps||60)*.77+diff*1000/Math.max(1,dt)*.23;
      this.trackFPS(diff,t,dt);
    }
    this.stamp=t;
    this.prev=s;
    if(!this.loading)this.stream.center(s[0],s[1],s[2],s[3],s[4],s[5],false,s[17]);
    if(!this.loading)this.lights?.locate(s[0],s[1],s[2]);
    this.view.state(s);
  }
  trackFPS(diff,t,dt){
    if(!this.options.auto||dt>350||t-this.stream.revealed<1800)return;
    this.framesAt+=diff;
    this.period=(this.period||0)+dt;
    if(this.period<2700)return;
    const rate=this.framesAt*1000/this.period;
    this.period=0;this.framesAt=0;
    // The canvas keeps its size: resizing it shows one torn frame. The engine
    // draws the scene smaller instead. A steady 30 is a phone saving power,
    // not a slow scene, and a step that gains nothing is taken back.
    const trial=this.trial;this.trial=null;
    if(trial&&rate<trial.rate*1.10){this.patience=(this.patience||30000)*2;this.waitUntil=t+this.patience;this.detail(trial.from);return}
    const saving=rate>28.5&&rate<31;
    if(rate<48&&!saving&&this.autoScale>.70&&t>(this.waitUntil||0)){this.trial={rate,from:this.autoScale};this.detail(this.autoScale-.12)}
    else if(rate>=56&&this.autoScale<1&&t>(this.waitUntil||0)){this.waitUntil=t+20000;this.detail(this.autoScale+.12)}
  }
  detail(v){
    v=Math.max(.64,Math.min(1,v));
    if(Math.abs(v-this.autoScale)<.001)return;
    this.autoScale=v;this.action('detail',v);
  }
  go(dest) {
    if(!this.stream||this.loading)return;
    this.pause();
    this.period=0;this.framesAt=0;
    this.began=performance.now();
    this.current=dest.id;
    this.loading=true;
    this.stream.focus(dest);
    this.lights?.locate(...dest.p);
    this.view.depart(dest);
    this.action('go',dest.id);
  }
  action(...a){this.actions.push(a)}
  pause(){
    this.inGame=false;
    this.reset();
  }
  play(){this.inGame=true;this.reset()}
  reset(){this.pad=[0,0];this.sprint=false;this.controls.clear();this.dx=this.dy=0}
  poll() {
    const keys=this.controls;
    const count=key=>keys.has(key)?1:0;
    const x=count('KeyD')-count('KeyA')+this.pad[0];
    const z=count('KeyS')-count('KeyW')+this.pad[1];
    const up=count('Space')-Math.max(count('KeyQ'),count('ControlLeft'));
    const state=[!this.inGame,x,z,up,this.sprint||keys.has('ShiftLeft')||keys.has('ShiftRight'),keys.has('KeyC'),keys.has('Zoom'),this.dx,this.dy,this.actions];
    const txt=JSON.stringify(state);
    this.actions=[];this.dx=this.dy=0;
    return txt;
  }
  quality(q){
    this.options.quality=q;
    this.detail(1);
    this.period=0;this.framesAt=0;
    this.adjust();
    if(this.stream)this.stream.settings(q);
    this.action("quality",q);
  }
}
