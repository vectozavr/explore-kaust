'use strict';
const $=selector=>document.querySelector(selector),$$=selector=>Array.from(document.querySelectorAll(selector));
const icon=id=>'<svg class="ico i-'+id+'" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-'+id+'"></use></svg>';
const esc=str=>String(str??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function store(pref){
  try{
    if(pref)localStorage.setItem('kaust-explorer-v1',JSON.stringify(pref));
    return JSON.parse(localStorage.getItem('kaust-explorer-v1')||'{}')||{};
  }catch(_){return {}}
}
class Tour {
  constructor(){
    this.mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
    this.layer='';this.stack=[];this.screen='home';this.first=true;this.s=null;this.planned=null;
    const saved=store();
    // English unless the visitor has picked another language in the menu.
    this.lang=this.column(saved.language);
    this.preferences={
      quality:[0,1,2].includes(saved.quality)?saved.quality:(this.mobile?0:1),
      sound:saved.sound!==false,evening:saved.evening===true, stable:saved.stable!==false,auto:saved.auto!==false,
      sense:Math.min(2,Math.max(.4,Number(saved.sense)||1))
    };
    this.rt=new Visitor(this,this.preferences);
    this.map=new CampusMap(this);
    this.input=new TourInput(this);
    // One switch for both views. Keep it under the right thumb on a phone.
    const layout=matchMedia('(pointer:coarse),(any-pointer:coarse)');
    const arrange=()=>layout.matches?$('#touchbuttons').prepend($('#motion')):$('.playtools').prepend($('#motion'));
    arrange();layout.addEventListener('change',arrange);
    this.handler();
    this.locale();
    this.ready=this.prepare();
    this.onHUD=false;
    this.interval=setInterval(()=>this.loadMeter(),110);
  }
  t(k){return dict[k]?.[this.lang]??k}
  local(s){return [english,x=>x,arabicName][this.lang](s)}
  column(code){return (LANGUAGES.find(l=>l[0]===code)||LANGUAGES[0])[3]}
  get language(){return LANGUAGES.find(l=>l[3]===this.lang)}
  save(){store({...this.preferences,language:this.language[0]})}
  render(node,html){
    if(node.rendered!==html){node.rendered=html;node.innerHTML=html}
  }
  label(b,key){
    const name=this.t(key);
    b.title=name;b.setAttribute('aria-label',name);
  }
  suggest(){
    const button=$('.joins [data-go]');
    const id=this.suggested||'water';
    const dest=this.byId?.[id];
    button.dataset.go=id;
    button.querySelector('span').textContent=id==='water'?this.t('explore'):dest.title[this.lang];
  }
  locale(){
    const [code,,short]=this.language;
    document.documentElement.lang=code;document.documentElement.dir=code==='ar'?'rtl':'ltr';
    $$('[data-i]').forEach(i=>{i.outerHTML=icon(i.dataset.i)});
    $$('[data-t]').forEach(el=>el.textContent=this.t(el.dataset.t));
    $$('[data-tip]').forEach(el=>this.label(el,el.dataset.tip));
    $$('.locale').forEach(el=>el.textContent=short);
    $$('[data-do=lang]').forEach(b=>this.label(b,'locale'));
    this.languages(false);
    $$('.sound').forEach(b=>{const k=this.preferences.sound?'sound':'muted';this.render(b,icon(k));this.label(b,k)});
    this.daylight();
    $('#picks').innerHTML=['reading','diner','park'].map(k=>'<button class="pick" data-go="'+k+'"><img src="views/'+k+'.jpg?v=1.4.1" alt="">'+icon('northeast')+'<span>'+this.t(k)+'</span></button>').join('');
    this.suggest();
    if(this.s)this.state(this.s);
  }
  languages(open){
    const list=$('#languages');
    list.innerHTML=LANGUAGES.map(l=>'<button data-lang="'+l[0]+'" lang="'+l[0]+'" aria-pressed="'+(l[3]===this.lang)+'">'+l[1]+'</button>').join('');
    list.hidden=!open;$('.lang').setAttribute('aria-expanded',open);
  }
  speak(code){
    this.lang=this.column(code);this.save();this.locale();
    this.address(this.screen==='play'?this.rt.current:this.suggested);
    if(this.layer==='settings')this.dialog('settings');
  }
  daylight(){
    const on=this.preferences.evening;
    $$('.daylight').forEach(b=>{this.render(b,icon(on?'sun':'moon'));this.label(b,on?'toDay':'toEvening')});
  }
  async prepare(){
    if(location.protocol==='file:'){this.fault('secure');return}
    try{
      this.data=await fetchJSON('directory.json?v=1.4.1');
      for(const a of this.data.places)[a.title[2],a.sub[2]]=arabicPlaces[a.id]||[a.title[0],a.sub[0]];
      this.byId=Object.fromEntries(this.data.places.map(a=>[a.id,a]));
      const params=new URLSearchParams(location.search);
      if(params.has('lang')){
        this.lang=this.column(params.get('lang'));
        this.locale();
      }
      const start=params.get('place');
      if(start&&Object.hasOwn(this.byId,start))this.suggested=start;
      this.suggest();
    }catch(err){this.fault('engine',err)}
  }
  handler(){
    document.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!$('#languages').hidden&&b?.dataset.do!=='lang')this.languages(false);
      if(!b){
        if(e.target===$('#overlay')&&this.layer!=='fault')this.back();
        return;
      }
      if(b.disabled)return;
      if(b.id==='motion'&&e.detail>0&&this.input.modePointer&&
          (e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||
           (!e.pointerType&&performance.now()-this.input.modePointer<1000)))return;
      const d=b.dataset;
      if(d.lang)this.speak(d.lang);
      else if(d.go)this.go(d.go);
      else if(d.do)this.do(d.do);
      else if(d.filter)this.map.filterBy(d.filter);
      else if(d.level!==undefined)this.map.setLevel(d.level);
      else if(d.startroom){
        this.planned=this.map.choice;this.go(d.startroom);
      }else if(d.option)this.option(d.option,d.value);
      else if(d.floor!==undefined)this.choose(+d.floor);
    });
    document.addEventListener('input',e=>{
      if(e.target.id==='sensitivity'){
        this.preferences.sense=+e.target.value;this.rt.action('look',this.preferences.sense);this.save();
      }
    });
    document.addEventListener('fullscreenchange',()=>{
      if(this.layer==='settings')this.dialog('settings');
      this.rt.adjust();
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!$('#languages').hidden){this.languages(false);$('.lang').focus();return}
      if(e.key!=='Tab'||!this.layer)return;
      const controls=$$(this.layer==='map'?'#directory button,#directory input':'#dialog button,#dialog input,#dialog a').filter(b=>!b.hidden&&!b.disabled&&b.getClientRects().length);
      if(!controls.length)return;
      const i=controls.indexOf(document.activeElement);
      if(i===-1||e.shiftKey&&i===0||!e.shiftKey&&i===controls.length-1){
        e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus({preventScroll:true});
      }
    });
  }
  setScreen(s){
    this.screen=s;document.body.dataset.screen=s;
    if(s!=='play')document.body.classList.remove('focus');
  }
  modalOff(){
    this.layer='';this.stack=[];
    $('#directory').hidden=true;$('#overlay').hidden=true;
    this.map.close();
    $('#home').inert=false;$('#hud').inert=false;
  }
  async go(id){
    await this.ready;
    if(!this.byId||!Object.hasOwn(this.byId,id)||this.rt.loading)return;
    this.input.unlock();this.input.reset();this.hideTip();
    this.modalOff();
    this.map.begin();
    await this.rt.start(this.byId[id]);
  }
  depart(dest){
    this.setScreen('loading');
    this.fraction=0;this.waitAt=performance.now();
    this.baseline=this.first?0:loading.transfer;
    $('#bar-level').style.width='1%';
    $('#load-title').textContent=dest.title[this.lang];
    $('#load-place').textContent=dest.sub[this.lang];
    $('#load-hint').textContent=this.t(this.mobile?'touchHint':dest.fly?'hintFly':/lift|low/.test(dest.id)?'hintLift':'gameHint');
    this.loadMeter();
  }
  loadMeter(){
    if(this.screen!=='loading')return;
    const stream=this.rt.stream,sizes=this.rt.sizes;
    const base=sizes?Math.min(1,this.rt.compressed/Math.max(1,sizes.engine+sizes.tour)):0;
    const scene=stream?.fraction()||0;
    const pct=this.first?.48*base+.49*scene:.97*scene;
    this.fraction=Math.min(.99,Math.max(.02,this.fraction,pct));
    $('#bar-level').style.width=100*this.fraction+'%';
    $('#amount').textContent=Math.round(100*this.fraction)+'%';
    const mb=Math.max(0,loading.transfer-this.baseline)/MB;
    $('#transit').textContent=this.t(this.first&&base<.99?'prepare':scene<.97?'loadScene':'arrive')+(mb>.1?'   ·   '+mb.toFixed(1)+' '+this.t('mb'):'');
  }
  // The address points to a curated arrival, never a visitor's live coordinates.
  address(place){
    if(location.protocol==='file:')return;
    try{
      const address=new URL(location.href);
      if(place)address.searchParams.set('place',place);
      else address.searchParams.delete('place');
      if(address.searchParams.has('lang'))address.searchParams.set('lang',this.language[0]);
      history.replaceState(history.state,'',address);
    }catch(_){}
  }
  arrived(dest){
    if(this.layer==='fault')return;
    $('#bar-level').style.width='100%';
    this.setScreen('play');
    this.address(dest.id);
    this.rt.play();this.rt.canvas.focus({preventScroll:true});
    this.map.refresh();
    if(this.planned){
      this.rt.action('room',this.planned.key,this.planned.room);this.planned=null;
    }
    if(this.first){
      this.note(this.t(this.mobile?(dest.fly?'touchFly':'touchIntro'):/lift|low/.test(dest.id)?'hintLift':'intro'),5.5);this.first=false;
    }else if(/lift|low/.test(dest.id)){
      this.note(this.mobile?this.t('use'):this.t('hintLift'),3.2);
    }else this.note(dest.title[this.lang],1.65);
    if(this.s)this.state(this.s);
  }
  open(layer){
    if(this.screen==='loading'&&layer!=='fault')return;
    if(layer==='map'&&!this.data)return;
    if(this.layer&&this.layer!==layer)this.stack.push(this.layer);
    this.rt.pause();this.input.reset();this.input.unlock();
    this.hideTip();
    this.layer=layer;
    $('#home').inert=true;$('#hud').inert=true;
    if(layer==='map'){
      $('#overlay').hidden=true;this.map.open();
      if(!this.mobile)$('#search').focus({preventScroll:true});
    }else{
      this.map.close();
      this.dialog(layer);
    }
  }
  back(){
    if(this.layer==='fault')return;
    if(this.stack.length){
      const next=this.stack.pop();this.layer='';this.open(next);
    }else if(this.screen==='play')this.resume();
    else this.modalOff();
  }
  resume(){
    this.modalOff();
    if(this.screen!=='play')return;
    this.rt.play();this.rt.canvas.focus({preventScroll:true});
    this.map.refresh();
  }
  note(s,t=2.5){
    if(!s||this.layer)return;
    clearTimeout(this.timer);
    $('#tip').textContent=this.local(s);
    this.timer=setTimeout(()=>this.hideTip(),Math.max(500,t*1000));
  }
  hideTip(){
    clearTimeout(this.timer);$('#tip').textContent='';
  }
  fault(code,err){
    if(err)console.error('KAUST '+code,err);
    if(this.layer==='fault')return;
    this.reason=code;
    this.open('fault');
  }
  panel(code,here,options){
    this.car={code,here,options};
    this.open('panel');
  }
  choose(n){
    this.rt.action('floor',+n);this.resume();
  }
  do(k){
    const p=this.preferences;
    switch(k){
      case 'map':case 'menu':case 'settings':case 'help':case 'about': this.open(k);break;
      case 'reset':this.go('start');break;
      case 'home':this.modalOff();this.rt.pause();this.setScreen('home');this.address(this.suggested);break;
      case 'retry':
        if(this.reason==='network'&&this.rt.stream){
          this.rt.stream.resume();
          if(this.screen==='play')this.resume();else this.modalOff();
        }else location.reload();
        break;
      case 'use':this.rt.action('use');break;
      case 'lang':this.languages($('#languages').hidden);break;
      case 'sound':p.sound=!p.sound;this.save();this.rt.action('mute',!p.sound);this.locale();if(this.layer==='settings')this.dialog(this.layer);break;
      case 'motion':this.rt.action('fly');break;
      case 'evening':
        this.preferences.evening=!this.preferences.evening;
        this.rt.action('evening',this.preferences.evening);this.daylight();this.save();break;
      case 'pin':this.map.pin();break;
      case 'clear':this.rt.action('clear');if(this.layer)this.resume();break;
      case 'plus':this.map.scale(1.6);break;
      case 'minus':this.map.scale(1/1.6);break;
      case 'recenter':this.map.recenter();break;
      case 'lift':case 'diner':if(this.layer)this.resume();this.rt.action(k);break;
      case 'photo':if(this.layer)this.resume();document.body.classList.toggle('focus');break;
      case 'fullscreen':
        if(document.fullscreenElement)document.exitFullscreen()?.catch(()=>{});
        else document.documentElement.requestFullscreen?.()?.catch(()=>this.note(this.t('disabled')));break;
      case 'resume':this.resume();break;
      case 'back':this.back();break;
      case 'stats':this.rt.statsOn=!this.rt.statsOn;$('#debug').hidden=!this.rt.statsOn;if(this.layer)this.dialog(this.layer);break;
    }
  }
  option(key,value){
    const p=this.preferences;
    if(key==='quality')p[key]=+value;
    else p[key]=!p[key];
    if(key==='quality')this.rt.quality(p.quality);
    if(key==='stable')this.rt.action('steady',p.stable);
    if(key==='auto'&&!p.auto){this.rt.autoScale=1;this.rt.adjust()}
    this.save();
    if(this.layer==='settings')this.dialog(this.layer);
  }
  state(s){
    const last=this.s;this.s=s;
    const mode=s[6],level=s[9],car=s[12],mark=s[13],loc=s[8];
    if(this.screen!=='play')return;
    const label=level.replace('_',' · ');
    const write=(sel,v)=>{const el=$(sel);if(el.textContent!==v)el.textContent=v};
    write('#floor-tag',label);write('#area',this.local(s[7]));write('#room',s[10]?'#'+s[10]:'');
    const modeBtn=$('#motion');
    this.render(modeBtn,icon(mode?'walk':'fly'));
    modeBtn.disabled=!!car[7];
    modeBtn.dataset.mode=mode?'fly':'walk';
    this.label($('#touchbuttons [data-pad="Space"]'),mode?'rise':'jumpUp');
    if(modeBtn.title!==this.t(mode?'walkmode':'flymode'))this.label(modeBtn,mode?'walkmode':'flymode');
    const action=car.length&&!mode?this.local(s[11]):'';
    const appear=this.mobile?icon('lift'):'<kbd>E</kbd>';
    this.render($('#use'),action?appear+esc(action):'');
    this.render($('#lift-status'),car[6]?esc(car[0]+'     ·     L'+car[1]+(car[2]!==-1?'   '+(car[3]||'→')+'   L'+car[2]:'')):'');
    const target=$('#target');
    if(mark.length){
      const delta=mark[2]-s[1];const floor=mark[4]?.split('_')[1];
      const sign=floor?(delta>2.5?' ↑ ':delta< -2.5?' ↓ ':' · ')+floor:'';
      this.render(target,icon('here')+esc(this.local(mark[3]))+'<bdi dir="ltr">'+esc(sign+' · '+Math.round(mark[5])+' '+this.t('m'))+'</bdi>'+icon('close'));
      target.title=this.t(s[14].length>1?'walkPath':'direct')+' · '+this.t('remove');
    }else this.render(target,'');
    $('#wait-tile').classList.toggle('show',s[16]);
    const down=$('#touchbuttons [data-pad="KeyQ"]');if(down.hidden!==(mode===0))down.hidden=mode===0;
    const hot=(key,cmd,text)=>'<button data-do="'+cmd+'"><kbd>'+key+'</kbd>'+this.t(text)+'</button>';
    let hints=car[6]?hot('L','lift','level'):hot('F','motion',mode?'walkmode':'flymode')+(mode?'':hot('L','lift','lift'));
    hints+=hot('T','evening',this.preferences.evening?'day':'night')+hot('Esc','menu','menu');
    this.render($('#hotkeys'),hints);
    if(last&&last[6]!==mode&&!this.rt.loading&&!this.layer&&Math.abs(last[0]-s[0])<5){
      this.note(this.t(mode?'flying':'walking'),1.4);
    }
    if(!this.layer&&(!last||last[6]!==mode||last[0]!==s[0]||last[1]!==s[1]||last[2]!==s[2]||last[3]!==s[3]||last[5]!==s[5]||last[9]!==level||last[13][3]!==mark[3]))this.map.mini(s);
    const debug=$('#debug');if(debug.hidden===this.rt.statsOn)debug.hidden=!this.rt.statsOn;
    if(this.rt.statsOn){
      const v=this.rt,stream=v.stream;
      debug.textContent=Math.round(v.fps||0)+' FPS  ·  '+v.canvas.width+' × '+v.canvas.height+'\n'+stream.onstage.size+' cells  ·  '+(stream.total/MB).toFixed(1)+' MB raw\n'+(loading.transfer/MB).toFixed(1)+' MB read  ·  '+stream.inflight.size+' requests';
    }
  }

  dialog(layer){
    $('#overlay').hidden=false;
    $('#close').hidden=layer==='fault';
    const node=$('#pane');
    const t=k=>this.t(k);
    const row=(cmd,ico,label,key)=>'<button class="listbtn" data-do="'+cmd+'">'+icon(ico)+'<span>'+t(label||cmd)+'</span>'+(key?'<kbd>'+key+'</kbd>':icon('skip'))+'</button>';
    const primary=(cmd,ico,label)=>'<button class="mainbtn full" data-do="'+cmd+'">'+(ico?icon(ico):'')+t(label||cmd)+'</button>';
    const toggle=(label,key,value)=>'<div class="row"><span>'+t(label)+'</span><button class="switch" type="button" aria-label="'+t(label)+'" role="switch" aria-checked="'+value+'" '+((key==='sound'||key==='stats')?'data-do':'data-option')+'="'+key+'"></button></div>';
    const option=(key,n,l,selected)=>'<button class="option'+(selected?' selected':'')+'" data-option="'+key+'" data-value="'+n+'" aria-pressed="'+selected+'">'+esc(l)+'</button>';
    const data=this.preferences;
    let title='',body='';
    if(layer==='menu'){
      title=t('paused');
      body=primary('resume','play')+row('map','map','map','M')+
        row('lift','lift',this.s?.[12]?.[6]?'level':'lift','L')+row('diner','here','route','Shift + L')+
        row('settings','settings')+
        row('help','help','guide')+row('photo','focus','photo','H')+row('home','right','home');
    }else if(layer==='settings'){
      title=t('settings');
      body='<h3>'+t('detail')+'</h3><div class="band">'+t('quality').map((l,i)=>option('quality',i,l,data.quality===i)).join('')+'</div>'+
        '<p class="caption">'+t('graphicsHelp')+'</p>'+toggle('adaptive','auto',data.auto)+toggle('steady','stable',data.stable)+toggle('audio','sound',data.sound)+
        '<label class="row"><span>'+t('sensitivity')+'</span><input id="sensitivity" type="range" min=".4" max="2" step=".1" value="'+data.sense+'"></label>'+
        toggle('stats','stats',this.rt.statsOn)+'<h3>'+t('locale')+'</h3><div class="band">'+LANGUAGES.map(l=>'<button class="option'+(l[3]===this.lang?' selected':'')+'" data-lang="'+l[0]+'" lang="'+l[0]+'" aria-pressed="'+(l[3]===this.lang)+'">'+l[1]+'</button>').join('')+'</div>'+(document.fullscreenEnabled?row('fullscreen','expand',document.fullscreenElement?'shrink':'fullscreen'):'')+
        primary('back',null,'back');
    }else if(layer==='about'){
      title=t('dataTitle');
      body='<img alt="" src="views/park.jpg?v=1.4.1"><p>'+t('data')+'</p><p>'+t('disclaimer')+'</p>'+
        '<p class="caption">Godot 4.8 · WebGL 2 · WebAssembly</p><div class="links">'+[['credits.txt',t('notes')],['Godot-LICENSE.txt','Godot'],['Manrope-OFL.txt','Manrope'],['Arabic-OFL.txt','Noto Sans Arabic']].map(a=>'<a target="_blank" rel="noopener" href="'+a[0]+'">'+a[1]+'</a>').join('')+'</div>';
    }else if(layer==='help'){
      title=t('guide');
      body='<p>'+t(this.mobile?'mobileHelp':'gameHint')+'</p>'+
        (this.mobile?'<p>'+t('mobileFly')+'</p>':keysHelp.map(r=>'<div class="row"><span>'+r[this.lang+1]+'</span><div class="cluster">'+r[0].split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+'</div></div>').join(''))+
        '<h3>'+t('lifts')+'</h3><p>'+t('liftHelp')+'</p>'+primary('back',null,'back');
    }else if(layer==='panel'){
      title=t('level');
      const car=this.car;
      body='<p>'+esc(car.code)+'   ·   '+esc(this.local(this.appBuilding(car.code.split('-')[0])))+'</p><div class="slot">'+[...car.options].reverse().map(r=>
        '<button class="floor'+(car.here===r[0]?' selected':'')+'" data-floor="'+r[0]+'"><b>L'+r[0]+'</b><span>'+esc(this.local(r[1]))+'</span>'+(r[0]===car.here?'<small>'+t('here')+'</small>':'')+'</button>').join('')+'</div>';
    }else if(layer==='fault'){
      title=t('error');body='<p>'+t(this.reason)+'</p>'+primary('retry',null,this.reason==='network'?'retry':'reload');
    }
    $('#dialog-title').textContent=title;
    node.innerHTML=body;
    const reset=this.prevDialog!==layer;
    this.prevDialog=layer;
    if(reset)$('#dialog').scrollTop=0;
    $('#close').focus({preventScroll:true});
  }
  appBuilding(key){return this.data?.buildings?.[key]?.name||key}
}
const tour=new Tour();
