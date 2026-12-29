/* The same decoder works in a classic worker and in the page. No shared memory.
 * Inverse of transport.lanes. The additions below intentionally wrap at 32 bits,
 * preserving every bit of the source floats and triangle indices. */
'use strict';
function lanesToSector(encoded,band) {
  const header=new DataView(encoded.buffer,encoded.byteOffset,encoded.byteLength);
  const start=header.getUint32(0,true)+4;
  if(start<4||start>encoded.length||start%4||encoded.length%4)throw Error('Invalid tile header');
  const output=new Uint8Array(encoded.length);
  output.set(encoded.subarray(0,start));
  const words=new Uint32Array(output.buffer);
  let base=start;
  function section(width,count){
    if(!Number.isSafeInteger(count)||count<0||base+width*count*4>output.length)throw Error('Bad tile size');
    const end=(base>>2)+width*count;
    for(let axis=0;axis<width;axis++){
      let a=base+axis*count*4,b=a+count,c=b+count,d=c+count;
      let v=0;
      for(let j=(base>>2)+axis;j<end;j+=width){
        v=(v+(encoded[a++]|(encoded[b++]<<8)|(encoded[c++]<<16)|(encoded[d++]<<24)))|0;
        words[j]=v;
      }
    }
    base=end*4;
  }
  if(band===12)section(3,(output.length-start)/12);
  else{
    const jobs=JSON.parse(new TextDecoder().decode(encoded.subarray(4,start)));
    for(const [,offset,parts,frames] of jobs){
      if(offset!==base-start||frames)throw Error('Invalid tile layout');
      for(const [,vertices,indices] of parts){
        section(3,vertices);
        section(2,vertices);
        section(1,indices);
      }
    }
  }
  if(base!==encoded.length)throw Error('Incomplete geometry');
  return output;
}
async function expandSector({packet,band,size}){
  const stream=new Response(packet).body.pipeThrough(new DecompressionStream('deflate'));
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  if(bytes.length!==size)throw Error('Unexpected tile length');
  return lanesToSector(bytes,band);
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope) {
  self.onmessage=async e=>{
    const id=e.data.id;
    try{
      const bytes=await expandSector(e.data);
      self.postMessage({id,bytes},[bytes.buffer]);
    }catch(err){self.postMessage({id,error:String(err)})}
  };
}
if(typeof module!=='undefined')module.exports={expandSector,lanesToSector};
