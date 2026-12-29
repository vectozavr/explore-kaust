'use strict';
class TourInput {
  constructor(app) {
    this.app=app; this.rt=app.rt;
    this.drag=null; this.stick=null;this.lock=false;this.held=new Map();
    this.modePointer=-1e9;this.modeFinger=null;
    this.recentExit=0;this.intent=false;this.safeDelay=0;this.suppress=false;
    window.addEventListener('keydown',e=>this.key(e),true);
    window.addEventListener('keyup',e=>this.unkey(e),true);
    window.addEventListener('blur',()=>this.reset());
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&this.playing())this.app.open('menu');
      if(document.hidden)this.reset();
    });
    document.addEventListener('pointerlockchange',()=>{
      const was=this.lock;
      this.lock=document.pointerLockElement===this.rt.canvas;
      document.body.classList.toggle('locked',this.lock);
      if(this.lock){this.app.hideTip();this.rt.canvas.focus({preventScroll:true})}
      if(was&&!this.lock){
        this.recentExit=performance.now();
        this.rt.reset();
        if(this.playing()&&!this.intent)this.app.open('menu');
      }
      this.intent=false;
    });
    document.addEventListener('pointerlockerror',()=>{if(this.playing())app.note(app.t('drag'))});
    window.addEventListener('mousemove',e=>{
      if(this.lock&&this.playing()){
        this.rt.dx+=e.movementX;this.rt.dy+=e.movementY;
      }
    },true);
    window.addEventListener('contextmenu',e=>{
      if(this.playing())e.preventDefault();
    },true);
    window.addEventListener('pointerdown',e=>this.press(e),true);
    window.addEventListener('pointerup',e=>this.release(e),true);
    window.addEventListener('pointercancel',e=>this.release(e,true),true);
    window.addEventListener('pointermove',e=>this.move(e),true);
    window.addEventListener('wheel',e=>{
      if(!this.playing()||this.app.s?.[6]!==1)return;
      if(e.deltaY)this.rt.action('speed',e.deltaY<0?1.8:-1.8);
    },{passive:true,capture:true});
    let timer;
    window.addEventListener('resize',()=>{
      clearTimeout(timer);timer=setTimeout(()=>{app.rt.adjust();app.map.refresh()},85);
    });
  }
  playing(){return this.rt.inGame&&!this.app.layer&&!this.rt.loading}
  unlock(){
    if(this.lock||document.pointerLockElement){
      this.intent=true;document.exitPointerLock?.();
    }
  }
  async lockMouse(){
    if(!this.playing()||this.app.mobile||this.lock||!this.rt.canvas.requestPointerLock)return;
    if(performance.now()-this.recentExit<850){this.app.note(this.app.t('drag'),1.2);return}
    try{await this.rt.canvas.requestPointerLock()}catch(_){this.app.note(this.app.t('drag'),1.4)}
  }
  reset(){
    this.rt.reset();this.drag=null;this.stick=null;this.modeFinger=null;this.held.clear();this.stickVisual(0,0);
  }
  stickVisual(x,y){if(!x&&!y)$('#gamepad').classList.remove('sprint');$('#nub').style.transform='translate('+x+'px,'+y+'px)'}
  press(e){
    if(!this.playing())return;
    const hit=e.target.closest('button,[data-pad],#gamepad');
    if(hit&&!this.lock){
      if(hit.id==='motion'&&e.pointerType==='touch'){
        // A second finger never generates a reliable click while the first
        // holds the stick. Act on the pointer and suppress its compatibility click.
        if(!hit.disabled){
          this.modeFinger=e.pointerId;
          this.rt.action('fly');
        }
        e.preventDefault();
      }else if(hit.dataset.pad){
        hit.setPointerCapture(e.pointerId);
        this.held.set(e.pointerId,hit.dataset.pad);
        this.rt.controls.add(hit.dataset.pad);
        if(hit.dataset.pad==='Space')this.rt.action('jump');
        e.preventDefault();
      }else if(hit.id==='gamepad'&&!this.stick){
        const r=hit.getBoundingClientRect();
        this.stick={x:r.left+r.width/2,y:r.top+r.height/2,id:e.pointerId,r:r.width*.335};
        hit.setPointerCapture(e.pointerId);
        this.move(e);e.preventDefault();
      }
      return;
    }
    if(this.lock){
      if(e.button===0)this.rt.action('use');
      else if(e.button===2)this.rt.controls.add('Zoom');
      return;
    }
    if(e.button===2){this.rt.controls.add('Zoom');return}
    if(e.button!==0||this.drag)return;
    const target=e.target;
    if(target!==this.rt.canvas&&target!==$('#swipe'))return;
    this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0,touch:e.pointerType==='touch'};
    target.setPointerCapture(e.pointerId);e.preventDefault();
  }
  move(e){
    if(!this.playing()||this.lock)return;
    const stick=this.stick;
    if(stick&&e.pointerId===stick.id){
      const x=e.clientX-stick.x,y=e.clientY-stick.y;
      const d=Math.hypot(x,y);const f=Math.max(d,stick.r);
      this.stickVisual(x*stick.r/f,y*stick.r/f);
      this.rt.pad=d<stick.r*.13?[0,0]:[x/f,y/f];
      // Stretch the stick past its ring to sprint. A second thumb stays free.
      this.rt.sprint=d>stick.r*1.72;
      $('#gamepad').classList.toggle('sprint',this.rt.sprint);
      return;
    }
    const dr=this.drag;
    if(!dr||e.pointerId!==dr.id)return;
    const dx=e.clientX-dr.x,dy=e.clientY-dr.y;
    dr.d+=Math.hypot(dx,dy);
    dr.x=e.clientX;dr.y=e.clientY;
    const scale=dr.touch?Math.min(3.4,1160/Math.min(innerWidth,innerHeight)):1.6;
    this.rt.dx+=dx*scale;this.rt.dy+=dy*scale;
  }
  // Safari follows a tap with a click that may claim to come from a mouse.
  tapEcho(){return this.modeFinger!==null||performance.now()-this.modePointer<700}
  release(e,cancel=false){
    if(e.pointerId===this.modeFinger){this.modeFinger=null;this.modePointer=performance.now()}
    if(e.button===2)this.rt.controls.delete('Zoom');
    if(this.stick&&e.pointerId===this.stick.id){
      this.stick=null;this.rt.pad=[0,0];this.rt.sprint=false;this.stickVisual(0,0);
    }
    const key=this.held.get(e.pointerId);
    if(key){this.rt.controls.delete(key);this.held.delete(e.pointerId)}
    const dr=this.drag;
    if(dr&&dr.id===e.pointerId){
      this.drag=null;
      if(!cancel&&this.playing()&&dr.d<5){
        if(dr.touch){if(this.app.s?.[11])this.rt.action('use')}
        else this.lockMouse();
      }
    }
  }
  code(e){
    return ({ArrowLeft:'KeyA',ArrowRight:'KeyD',ArrowUp:'KeyW',ArrowDown:'KeyS',ControlRight:'ControlLeft'})[e.code]||e.code;
  }
  key(e){
    const a=this.app,c=this.code(e);
    if(e.metaKey||e.altKey||this.rt.loading)return;
    if(c==='Escape'&&!e.repeat){
      if(a.layer){
        if(performance.now()-this.recentExit<140)return;
        if(e.target===$('#search')&&e.target.value){
          e.preventDefault();e.target.value='';e.target.dispatchEvent(new Event('input'));return;
        }
        a.back();e.preventDefault();
      }else if(this.playing()&&!this.lock){a.open('menu');e.preventDefault()}
      return;
    }
    if(e.target.tagName==='INPUT')return;
    if(a.layer){
      if(!e.repeat&&c==='KeyM'&&a.layer==='map')a.back();
      if(!e.repeat&&a.layer==='panel'&&/^(Digit|Numpad)[0-9]$/.test(c)){
        const n=Number(c.slice(-1));
        if(a.car?.options.some(r=>r[0]===n))a.choose(n);
      }
      return;
    }
    if(!this.playing())return;
    if(e.ctrlKey&&c!=='ControlLeft')return;
    const physical=['KeyA','KeyD','KeyW','KeyS','KeyC','Space','ShiftLeft','ShiftRight','KeyQ','ControlLeft'];
    const motion={KeyE:'use',KeyF:'motion',KeyL:e.shiftKey?'diner':'lift',KeyM:'map',KeyH:'photo',KeyP:'menu',KeyR:'reset',KeyK:'sound',KeyT:'evening',Slash:'help',F1:'help',F3:'stats'}[c];
    if(physical.includes(c)||motion||c==='KeyZ'||c==='Tab'){
      e.preventDefault();e.stopPropagation();
      if(e.repeat)return;
      if(physical.includes(c))this.rt.controls.add(c);
      if(c==='Space')this.rt.action('jump');
      if(c==='KeyZ')this.rt.controls.add('Zoom');
      if(c==='Tab')this.app.open('menu');
      if(motion)a.do(motion);
    }
  }
  unkey(e){
    const c=this.code(e);this.rt.controls.delete(c);
    if(c==='KeyZ')this.rt.controls.delete('Zoom');
  }
}
