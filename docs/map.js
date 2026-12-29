'use strict';
class CampusMap {
  constructor(app){
    this.app=app; this.visitor=app.rt;
    this.overview=$('#plan');this.radar=$('#radar');
    this.planCache=new Map();
    this.floorMeta=null;this.rooms=null;this.digest=[];
    this.pan=[0,0];this.zoom=1;this.level='';this.choice=null;
    this.pins=[];this.roomsActive=[];this.roomList=[];
    this.opened=false;this.filter='everything';this.needsDraw=true;
    this.sheet=new Image();this.sheet.onload=()=>this.refresh();
    this.seenMap=null;
    const inp=$('#search');
    inp.addEventListener('input',()=>{this.choice=null;this.filter='everything';this.filters();this.list();this.info();this.draw()});
    inp.addEventListener('keydown',e=>{
      if(e.key==='Enter'){
        e.preventDefault();
        const b=$('#results .placeBtn');
        if(b)b.click();
        inp.blur();
      }
    });
    this.drag=new Map();
    this.touch=null;
    const chart=this.overview;
    chart.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      chart.setPointerCapture(e.pointerId);
      const p=this.relative(e);
      this.drag.set(e.pointerId,p);
      this.touch=this.drag.size===1?p:null;
    });
    chart.addEventListener('pointermove',e=>{
      const p=this.drag.get(e.pointerId);if(!p)return;
      const q=this.relative(e);this.drag.set(e.pointerId,q);
      if(this.drag.size===2){
        const b=Array.from(this.drag.values()).find(v=>v!==q);
        const dis=a=>Math.hypot(b[0]-a[0],b[1]-a[1]);
        this.scale(dis(q)/Math.max(1,dis(p)),b[0],b[1]);
      }else{
        this.pan[0]-=(q[0]-p[0])/this.zoom;this.pan[1]-=(q[1]-p[1])/this.zoom;this.clamp();
        if(this.touch&&Math.hypot(this.touch[0]-q[0],this.touch[1]-q[1])>5)this.touch=null;
        this.draw();
      }
    });
    const end=e=>{
      if(!this.drag.has(e.pointerId))return;
      this.drag.delete(e.pointerId);
      if(this.touch&&e.type==='pointerup'){
        const p=this.relative(e);this.pick(...p);
      }
      this.touch=null;
    };
    chart.addEventListener('pointerup',end);
    chart.addEventListener('pointercancel',end);
    chart.addEventListener('lostpointercapture',end);
    chart.addEventListener('wheel',e=>{
      e.preventDefault();
      const f=Math.exp(-Math.max(-130,Math.min(e.deltaY,130))*.0045);
      this.scale(f,...this.relative(e));
    },{passive:false});
  }
  get rt(){return this.app.rt}
  get s(){return this.app.screen==='play'?this.rt.status:null}
  get w(){return this.overview.clientWidth}
  get h(){return this.overview.clientHeight}
  get base(){return Math.max(.28,Math.min(this.w/755,this.h/820))}
  t(key){return this.app.t(key)}
  local(s){return this.app.local(s)}
  name(item){return item.title[this.app.lang]}
  detail(item){return item.sub[this.app.lang]}
  relative(e){const r=this.overview.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  begin(){
    if(!this.sheet.src)this.sheet.src='campus.webp';
    if(!this.plans)this.plans=fetchJSON('plans/index.json').then(r=>{this.floorMeta=r;this.refresh()}).catch(()=>this.plans=null);
  }
  async readRooms(){
    if(this.reading||this.rooms)return;this.reading=true;
    try{
      this.rooms=await fetchJSON('plans/rooms.gz');
      this.digest=[];
      for(const [key,r] of Object.entries(this.rooms)){
        const [b,l]=key.split('_');
        for(const code of Object.keys(r))this.digest.push({key,b,l,code,q:(b+' '+l+' '+code).toLowerCase(),compact:(b+code).toLowerCase()});
      }
    }catch(_){this.roomError=true}
    this.reading=false;
    if(this.opened){this.list();this.draw()}
  }
  plan(key){
    if(!key||!this.floorMeta?.[key])return null;
    if(!this.planCache.has(key)){
      const img=new Image();
      this.planCache.set(key,img);img.onload=()=>this.refresh();
      img.onerror=()=>{this.planCache.set(key,null)};
      img.src='plans/'+key+'.webp';
      if(this.planCache.size>6)this.planCache.delete(this.planCache.keys().next().value);
    }
    const im=this.planCache.get(key);
    return im?.complete&&im.naturalWidth?im:null;
  }
  open(){
    this.opened=true;this.roomError=false;
    $('#directory').hidden=false;
    $('#search').value='';$('#search').placeholder=this.t('find');
    this.begin();this.readRooms();
    this.choice=null;this.filter='everything';this.level='';
    this.filters();this.list();this.recenter();
  }
  close(){
    this.opened=false;this.drag.clear();this.touch=null;
    $('#directory').hidden=true;$('#search').blur();
  }
  recenter(){
    this.choice=null;
    this.pan=this.s?[this.s[0],this.s[2]]:[0,0];
    this.level=this.s?.[9]||'';
    this.zoom=this.level?Math.max(this.base,Math.min(this.w,this.h)/84):this.base*(this.s?1.7:1);
    this.clamp();this.info();this.draw();
    this.updateChoice();
  }
  scale(f,cx=this.w/2,cy=this.h/2){
    const prev=this.zoom;
    this.zoom=Math.min(27,Math.max(this.base,prev*f));
    this.pan[0]+=(cx-this.w/2)*(1/prev-1/this.zoom);
    this.pan[1]+=(cy-this.h/2)*(1/prev-1/this.zoom);
    this.clamp();this.draw();
  }
  clamp(){this.pan=this.pan.map(v=>Math.min(402,Math.max(-402,v)))}
  refresh(){
    if(this.opened)this.draw();
    if(this.s)this.mini(this.s);
  }
  filters(){
    $('#filters').innerHTML=['everything','indoors','outdoors','lifts'].map(k=>'<button class="'+(this.filter===k?'selected':'')+'" data-filter="'+k+'">'+this.t(k)+'</button>').join('');
  }
  filterBy(key){
    this.filter=key;this.choice=null;
    $('#search').value='';this.filters();this.list();this.recenter();
  }
  roomItem(key,code){
    const p=this.rooms[key][code];
    const [b,l]=key.split('_'),y=this.floorMeta?.[key]?.[5]??p[2]-1.12;
    return {id:'@'+key+'-'+code,key,room:code,p:[p[0],y,-p[1]],title:['Room '+code,'Комната '+code,'غرفة '+code],sub:Array(3).fill(b+' · '+l)};
  }
  list(){
    const q=$('#search').value.toLowerCase().trim().replace(/ё/g,'е'),k=this.filter;
    const flat=q.replace(/[\s.-]/g,'');
    const places=this.app.data.places.filter(a=>{
      if((k==='indoors'&&a.fly)||(k==='outdoors'&&!a.fly)||(k==='lifts'&&!/lift|low|pavilion/.test(a.id)))return false;
      return !q||[a.id,...a.title,...a.sub,...(/lift|low|pavilion/.test(a.id)?['elevator лифт مصعد']:[])].join(' ').toLowerCase().replace(/ё/g,'е').includes(q);
    });
    this.roomsActive=[];
    if(flat.length>=2&&this.rooms){
      const exact=[],other=[];
      for(const entry of this.digest){
        if(flat===entry.code.toLowerCase()||entry.compact===flat)exact.push(entry);
        else if(other.length<65&&(entry.q.includes(q)||entry.compact.includes(flat)))other.push(entry);
      }
      const priority=r=>r.key===this.s?.[9]?0:r.b===this.s?.[8]?1:2;
      exact.sort((a,b)=>priority(a)-priority(b));
      this.roomsActive=exact.concat(other).map(r=>this.roomItem(r.key,r.code));
    }
    this.entries=places.concat(this.roomsActive);
    const listing=$('#results');
    listing.innerHTML='';
    if(!this.entries.length){
      const notice=document.createElement('p');
      notice.textContent=this.t(this.reading?'finding':this.roomError?'notAvailable':'noMatch');
      listing.append(notice);
    }
    const photos=['reading','diner','roof','atrium','park','plant','museum','lecture','stage','start','librarylift','water','labs2','panorama'];
    this.entries.forEach((a,i)=>{
      const b=document.createElement('button');b.className='placeBtn';b.dataset.i=i;
      b.innerHTML=(photos.includes(a.id)?'<img alt="" loading="lazy" src="views/'+a.id+'.jpg?v=1.6.0">':'<i>'+icon(a.room?'door':a.fly?'fly':/low|lift/.test(a.id)?'lift':'here')+'</i>')+
        '<span>'+esc(this.name(a))+'<small>'+esc(this.detail(a))+'</small></span>'+icon('skip');
      b.addEventListener('click',()=>{this.select(a);$('#search').blur()});
      listing.appendChild(b);
    });
    listing.scrollTop=0;
    this.updateChoice();
  }
  updateChoice(){
    $$('#results button').forEach(b=>b.classList.toggle('active',this.entries[b.dataset.i]?.id===this.choice?.id));
  }
  select(a){
    this.choice=a;
    this.pan=[a.p[0],a.p[2]];
    this.zoom=Math.min(24,Math.max(this.base,Math.min(this.w,this.h)/(a.room?35:a.fly?390:130)));
    this.level=a.key||'';
    if(!a.key&&!a.fly){
      const b=a.sub[0].split(' ')[0];
      const levels=this.app.data.buildings[b]?.levels;
      if(levels){
        const [f,y]=[...levels].sort((a1,a2)=>Math.abs(a.p[1]-1.615-a1[1])-Math.abs(a.p[1]-1.615-a2[1]))[0];
        if(Math.abs(y+1.615-a.p[1])<3.5)this.level=b+'_'+f;
      }
    }
    this.choiceLevel=this.level;
    this.updateChoice();this.info();this.draw();
  }
  setLevel(level){
    if(this.choice&&this.choiceLevel!==level){this.choice=null;this.updateChoice()}
    this.level=level;
    if(level&&this.floorMeta?.[level]){
      const [x,z,w,h,px]=this.floorMeta[level];
      this.pan=[x+w/px*.5,z+h/px*.5];
      this.zoom=Math.min(this.w/(w/px+18),this.h/(h/px+26));
    }else this.zoom=this.base*1.7;
    this.info();this.draw();
  }
  pick(x,y){
    const hit=this.pins.map(r=>[Math.hypot(r.x-x,r.y-y),r.item]).filter(a=>a[0]<19).sort((a,b)=>a[0]-b[0])[0];
    if(hit){this.select(hit[1]);return}
    const a=(x-this.w*.5)/this.zoom+this.pan[0],b=(y-this.h*.5)/this.zoom+this.pan[1];
    if(Math.abs(a)>400||Math.abs(b)>400)return;
    if(!this.s){this.scale(1.8,x,y);return}
    this.choiceLevel=this.level;
    this.choice={id:'custom',p:[a,this.floorMeta?.[this.level]?.[5]??this.s[1],b],key:this.level,title:dict.pinned,sub:Array(3).fill(this.level.replace('_',' · '))};
    this.updateChoice();this.info();this.draw();
  }
  pin(){
    const a=this.choice;
    if(!a||!this.s)return;
    if(a.room)this.rt.action('room',a.key,a.room);
    else this.rt.action('pin',a.p[0],a.p[2],a.p[1]-(a.id==='custom'||a.fly?0:1.615),this.name(a),a.key??this.choiceLevel??'');
    this.app.resume();
  }
  info(){
    const a=this.choice,pane=$('#map-info');
    let id=this.level.split('_')[0]||a?.sub?.[0]?.split(' ')[0]||this.s?.[8];
    const b=this.app.data.buildings[id];
    $('#levels').innerHTML=b?['',...b.levels.map(q=>id+'_'+q[0])].map(key=>'<button data-level="'+key+'" class="'+(this.level===key?'selected':'')+'">'+(key?key.split('_')[1]:this.t('campus'))+'</button>').join(''):'';
    if(!a){
      pane.innerHTML=esc(this.t(this.s?'mapsHint':'mapsStart'))+(this.s?.[13]?.length?'<button class="pin-btn" data-do="clear">'+this.t('remove')+'</button>':'');
      return;
    }
    let body='<div class="info"><b>'+esc(this.name(a))+'</b><small>'+esc(this.detail(a))+'</small></div>';
    if(this.s)body+='<button data-do="pin" class="pin-btn">'+icon('here')+this.t('pin')+'</button>';
    if(!a.room&&a.id!=='custom')body+='<button class="mainbtn" data-go="'+a.id+'">'+this.t(this.s?'travel':'startHere')+icon('right')+'</button>';
    if(a.room&&!this.s){
      const first=this.app.data.places.find(place=>place.sub[0].startsWith(a.key.split('_')[0]+' '));
      if(first)body+='<button class="mainbtn" data-startroom="'+first.id+'">'+this.t('buildingStart')+icon('right')+'</button>';
    }
    pane.innerHTML=body;
  }
  draw(){
    if(!this.opened||this.w===0||this.h===0)return;
    this.pins=[];
    this.paint(this.overview,this.w,this.h,this.pan,this.zoom,this.level,false);
  }
  mini(s){
    const d=this.radar.clientWidth;if(!d)return;
    const scale=d/(s[9]?38:s[6]?Math.min(500,140+Math.max(0,s[1])*2):110);
    this.paint(this.radar,d,d,[s[0],s[2]],scale,s[9],true);
  }
  paint(el,w,h,center,scale,level,small){
    const dpi=Math.min(devicePixelRatio||1,2);
    const width=Math.round(w*dpi),height=Math.round(h*dpi);
    if(el.width!==width||el.height!==height){el.width=width;el.height=height}
    const c=el.getContext('2d',{alpha:false});
    c.setTransform(dpi,0,0,dpi,0,0);
    const x=a=>w*.5+(a-center[0])*scale,y=b=>h*.5+(b-center[1])*scale;
    c.fillStyle='#1d3841';c.fillRect(0,0,w,h);
    if(this.sheet.naturalWidth)c.drawImage(this.sheet,x(-400),y(-400),800*scale,800*scale);
    const floor=this.plan(level);
    if(floor){
      const [tx,ty,tw,th,r]=this.floorMeta[level];
      c.fillStyle='rgba(9,26,35,.30)';c.fillRect(0,0,w,h);
      c.drawImage(floor,x(tx),y(ty),tw/r*scale,th/r*scale);
    }
    const disc=(a,b,r,col,stroke,sw=1.7)=>{
      c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fillStyle=col;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}
    };
    const print=(t,a,b,size=12,col='#f5f7ee',back='#112d35e0')=>{
      c.font='700 '+size+'px Manrope, sans-serif';c.textAlign='center';c.textBaseline='middle';
      if(back){
        const dw=c.measureText(t).width;
        c.fillStyle=back;c.beginPath();
        if(c.roundRect)c.roundRect(a-dw/2-6,b-size*.83,dw+12,size*1.66,5);else c.rect(a-dw/2-6,b-size*.83,dw+12,size*1.66);
        c.fill();
      }
      c.fillStyle=col;c.fillText(t,a,b);
    };
    const s=this.s;
    if(!floor&&(!small||scale<2.4)){
      const shown=[];
      for(const [id,item] of Object.entries(this.app.data.buildings)){
        const box=item.box;
        const a=x((box[0]+box[3])/2),b=y(-(box[1]+box[4])/2);
        if(a<0||a>w||b<0||b>h||Math.hypot(a-w*.5,b-h*.5)<(small?21:0))continue;
        if(shown.some(([u,v])=>Math.abs(u-a)<(small?26:38)&&Math.abs(v-b)<(small?17:20)))continue;
        shown.push([a,b]);
        const target=this.app.data.places.find(q=>q.sub[0].startsWith(id+' '));
        const short=id.replace(/^B0?/,'');
        if(!small&&target)this.pins.push({x:a,y:b,item:target});
        print(small?short:id,a,b,small?10:12,'#e6f2f1');
      }
    }
    if(floor&&!small&&this.rooms?.[level]&&scale>5.3){
      const occupied=[];
      for(const [code,p] of Object.entries(this.rooms[level])){
        const a=x(p[0]),b=y(-p[1]);
        if(a<0||a>w||b<0||b>h||occupied.some(t=>Math.abs(t[0]-a)<40&&Math.abs(t[1]-b)<15))continue;
        occupied.push([a,b]);print(code,a,b,10,'#edf5f0','#173636b5');
        this.pins.push({x:a,y:b,item:this.roomItem(level,code)});
      }
    }
    if(!small){
      for(const a of this.app.data.places){
        if(this.choice===a)continue;
        if(level&&(a.fly||!a.sub[0].startsWith(level.split('_')[0]+' ')||Math.abs(a.p[1]-1.615-(this.floorMeta?.[level]?.[5]||0))>2.7))continue;
        const u=x(a.p[0]),v=y(a.p[2]);
        if(u<0||u>w||v<0||v>h)continue;
        this.pins.push({x:u,y:v,item:a});
        disc(u,v,scale>2?6:4.5,a.fly?'#b9edff':'#f7efda','#15333d');
      }
      if(this.choice){
        const a=this.choice.p,xx=x(a[0]),yy=y(a[2]);
        disc(xx,yy,19,'#ffdb9166');disc(xx,yy,8,'#ffd78b','#203d43',2.5);
      }
    }
    if(s){
      const marker=s[13];
      const a=x(s[0]),b=y(s[2]);
      if(marker.length){
        let u=x(marker[0]),v=y(marker[1]);
        const d=Math.hypot(u-a,v-b);
        if(small&&d>w*.43){u=a+(u-a)*w*.43/d;v=b+(v-b)*w*.43/d}
        c.beginPath();c.moveTo(a,b);
        if(s[14].length>1){
          for(const r of s[14])c.lineTo(x(r[0]),y(r[1]));
        }else{c.setLineDash([4,5]);c.lineTo(u,v)}
        c.lineWidth=small?3:4;c.strokeStyle='#ffd18d';c.lineCap='round';c.lineJoin='round';c.stroke();c.setLineDash([]);
        disc(u,v,small?4.5:7,'#ffca76','#57391f');
      }
      const theta=Math.atan2(s[5],s[3]);
      c.save();c.translate(a,b);c.rotate(theta);
      const rad=small?Math.min(39,w*.27):48;
      const cone=c.createRadialGradient(0,0,2,0,0,rad);cone.addColorStop(0,'#a9e8ff91');cone.addColorStop(1,'#a9e8ff00');
      c.fillStyle=cone;c.beginPath();c.moveTo(0,0);c.arc(0,0,rad,-.79,.79);c.closePath();c.fill();
      c.beginPath();c.moveTo(11,0);c.lineTo(-7,7.2);c.lineTo(-4,0);c.lineTo(-7,-7.2);c.closePath();
      c.strokeStyle='#0e2d34';c.lineWidth=3;c.stroke();c.fillStyle='#b9fff0';c.fill();c.restore();
    }
    if(small)print('N',w*.782,h*.184,10,'#fff','#142930cb');
    else{
      const m=[.5,1,2,5,10,20,50,100,200].find(n=>n*scale>=52)||200;
      c.lineWidth=2;c.strokeStyle='#ffffffbc';c.beginPath();
      c.moveTo(22,h-28);c.lineTo(22,h-22);c.lineTo(22+scale*m,h-22);c.lineTo(22+scale*m,h-28);c.stroke();
      print(m+' '+this.t('m'),22+scale*m/2,h-40,11);
    }
  }
}
