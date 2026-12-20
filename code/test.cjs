const assert=require('node:assert/strict'),P=require('./protocol.js');
let passed=0;
for(const n of [8,16,24])for(let seed=0;seed<20;seed++){
 const pixels=Array.from({length:n*n},(_,i)=>((i*37+seed*17)%101)>50?1:0),a=P.pack(n,n,pixels);assert.deepEqual(P.unpack(a).pixels,pixels);let result;
 const decoder=new P.Decoder(x=>result=x);let t=1800;decoder.feed(false,0);
 for(const p of P.pulses(a)){decoder.feed(p.on,t);t+=p.ms+((seed*7+Math.floor(t))%31-15);}
 assert.deepEqual(result?.pixels,pixels);passed++;
 const bad=a.slice();bad[5]^=1;assert.throws(()=>P.unpack(bad),/CRC/);
}
let result=false;const d=new P.Decoder(()=>result=true);const p=P.pack(8,8,Array(64).fill(1));p[6]^=8;let t=1800;for(const pulse of P.pulses(p)){d.feed(pulse.on,t);t+=pulse.ms;}assert.equal(result,false);
assert.throws(()=>P.pack(9,9,Array(81).fill(0)));
console.log(`PASS: ${passed} image roundtrips with ±15ms jitter; corrupt packets rejected; dimension validation.`);
