(function(root){
const UNIT=180, MAGIC=[0x4c,0x50];
function crc(data){let c=0xffff;for(const x of data){c^=x<<8;for(let i=0;i<8;i++)c=(c&0x8000)?((c<<1)^0x1021)&65535:(c<<1)&65535;}return c;}
function pack(w,h,pixels){if(![8,16,24].includes(w)||h!==w||pixels.length!==w*h)throw Error('Invalid dimensions');const a=[...MAGIC,1,w,h];for(let i=0;i<pixels.length;i+=8){let b=0;for(let j=0;j<8;j++)b=(b<<1)|(pixels[i+j]?1:0);a.push(b);}const c=crc(a);return Uint8Array.from([...a,c>>8,c&255]);}
function unpack(a){if(a[0]!==MAGIC[0]||a[1]!==MAGIC[1]||a[2]!==1||![8,16,24].includes(a[3])||a[4]!==a[3]||a.length!==7+a[3]*a[4]/8)throw Error('Invalid packet');if(crc(a.slice(0,-2))!==((a.at(-2)<<8)|a.at(-1)))throw Error('CRC mismatch');return {w:a[3],h:a[4],pixels:Array.from(a.slice(5,-2)).flatMap(x=>Array.from({length:8},(_,i)=>(x>>(7-i))&1))};}
function pulses(packet){return [{on:true,ms:UNIT*6},{on:false,ms:UNIT*3},...Array.from(packet).flatMap(x=>Array.from({length:8},(_,i)=>[{on:true,ms:UNIT*((x>>(7-i)&1)?2:1)},{on:false,ms:UNIT}]).flat())];}
class Decoder{
constructor(onPacket,onStatus=()=>{}){this.onPacket=onPacket;this.onStatus=onStatus;this.reset();}
reset(){this.active=false;this.bits=[];this.level=false;this.edge=0;this.last=0;this.expected=0;}
feed(level,t){if(this.active&&t-this.last>UNIT*5){this.active=false;this.onStatus('timeout');}if(level===this.level)return;const duration=t-this.edge;this.edge=t;this.last=t;this.level=level;if(level)return;
if(duration>UNIT*4.5&&duration<UNIT*8){this.active=true;this.bits=[];this.expected=0;this.onStatus('sync');return;}
if(!this.active)return;if(duration<UNIT*.55||duration>UNIT*2.6){this.active=false;this.onStatus('timing');return;}
this.bits.push(duration>UNIT*1.5?1:0);const bytes=[];for(let i=0;i+7<this.bits.length;i+=8)bytes.push(this.bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
if(bytes.length>=5&&!this.expected){if(bytes[0]!==MAGIC[0]||bytes[1]!==MAGIC[1]||bytes[2]!==1||![8,16,24].includes(bytes[3])||bytes[4]!==bytes[3]){this.active=false;this.onStatus('header');return;}this.expected=(7+bytes[3]*bytes[4]/8)*8;}
this.onStatus('progress',this.bits.length,this.expected);if(this.expected&&this.bits.length===this.expected){this.active=false;try{this.onPacket(unpack(Uint8Array.from(bytes)));}catch(e){this.onStatus('crc');}}
}}
const api={UNIT,crc,pack,unpack,pulses,Decoder};if(typeof module!=='undefined')module.exports=api;root.LightProtocol=api;
})(typeof globalThis!=='undefined'?globalThis:this);
