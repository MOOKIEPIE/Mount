// A bounded sequence of independently decodable VP8 groups. Drop whole groups
// so a clip always starts on a keyframe, even under memory pressure.
export class ReplayBuffer {
  constructor(limit=12*1024*1024){this.limit=limit;this.reset()}
  reset(){this.groups=[];this.bytes=0}
  push(frame){
    if(frame.key)this.groups.push([]);
    if(!this.groups.length)return;
    this.groups.at(-1).push(frame);
    this.bytes+=frame.data.byteLength;
    while(this.groups.length && (this.bytes>this.limit ||
        (this.groups.length>1 && this.groups[1][0].ms<=frame.ms-30000))){
      for(const entry of this.groups.shift())this.bytes-=entry.data.byteLength;
    }
  }
  get duration(){
    if(!this.groups.length)return 0;
    return Math.min(30000,this.groups.at(-1).at(-1).ms-this.groups[0][0].ms+42);
  }
  snapshot(){
    if(!this.groups.length)throw Error('Waiting for video. Try again in a moment.');
    const end=this.groups.at(-1).at(-1).ms;
    // Discard a partial oldest group rather than starting on a predicted frame.
    const start=this.groups.findIndex(g=>g[0].ms>end-30000);
    return this.groups.slice(Math.max(start,0)).flat();
  }
}
const bytes=(number,width=Math.max(1,Math.ceil(Math.log2(number+1)/8)))=>{
  const result=new Uint8Array(width);
  for(let i=width-1;i>=0;i--){result[i]=number%256;number=Math.floor(number/256)}
  return result;
};
const float=n=>{const data=new DataView(new ArrayBuffer(8));data.setFloat64(0,n);return data.buffer};
const element=(id,...parts)=>{
  const data=new Blob(parts);
  let width=1;
  while(data.size>=2**(7*width)-1)width++;
  return new Blob([bytes(id),bytes(2**(7*width)+data.size,width),data]);
};
const uint=(id,n)=>element(id,bytes(n));
export function webm(frames,width,height){
  if(!frames.length||!frames[0].key)throw Error('A keyframe is required.');
  const origin=frames[0].ms;
  const header=element(0x1a45dfa3,uint(0x4286,1),uint(0x42f7,1),uint(0x42f2,4),
    uint(0x42f3,8),element(0x4282,'webm'),uint(0x4287,2),uint(0x4285,2));
  const info=element(0x1549a966,uint(0x2ad7b1,1000000),element(0x4d80,'Mount'),
    element(0x5741,'Mount'),element(0x4489,float(Math.min(30000,frames.at(-1).ms-origin+42))));
  const tracks=element(0x1654ae6b,element(0xae,uint(0xd7,1),uint(0x73c5,1),
    uint(0x83,1),element(0x86,'V_VP8'),element(0xe0,uint(0xb0,width),uint(0xba,height))));
  const clusters=[];
  let blocks=[],base=0;
  for(const frame of frames){
    const ms=frame.ms-origin;
    if(frame.key){
      if(blocks.length)clusters.push(element(0x1f43b675,...blocks));
      base=ms;blocks=[uint(0xe7,base)];
    }
    blocks.push(element(0xa3,bytes(0x81),bytes(ms-base,2),bytes(frame.key?128:0),frame.data));
  }
  clusters.push(element(0x1f43b675,...blocks));
  return new Blob([header,element(0x18538067,info,tracks,...clusters)],{type:'video/webm'});
}
