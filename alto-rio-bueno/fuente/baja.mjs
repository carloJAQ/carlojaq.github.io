import {VectorTile} from '@mapbox/vector-tile';import * as P from 'pbf';import fs from 'fs';import {execFileSync} from 'child_process';import zlib from 'zlib';
const Pbf=P.PbfReader||P.default||P,out={};
for(let x=4870;x<=4873;x++)for(let y=10200;y<=10203;y++){const f=`t_${x}_${y}.pbf`;if(!fs.existsSync(f))execFileSync('curl',['-s','--compressed','-m','30','-o',f,`https://tiles.openfreemap.org/planet/20261220_080001_pt/14/${x}/${y}.pbf`]);let b=fs.readFileSync(f);if(b[0]==0x1f)b=zlib.gunzipSync(b);if(!b.length)continue;
 const t=new VectorTile(new Pbf(b));for(const k in t.layers){const L=t.layers[k];for(let i=0;i<L.length;i++){const g=L.feature(i).toGeoJSON(x,y,14);(out[k]??=[]).push({x,y,p:g.properties,g:g.geometry})}}}
fs.writeFileSync('rb.json',JSON.stringify(out));
const c=(k,f)=>{const m={};(out[k]||[]).forEach(e=>{const v=f(e.p);m[v]=(m[v]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,60).map(e=>e.join(':')).join(' | ')};
for(const k in out)console.log(k,out[k].length);
console.log(c('transportation',p=>[p.class,p.subclass,p.surface,p.oneway,p.brunnel]));console.log(c('transportation_name',p=>p.name));console.log(c('poi',p=>p.class+' '+p.name));console.log(c('landcover',p=>p.class),'|',c('landuse',p=>p.class),'|',c('water',p=>p.class),'|',c('waterway',p=>p.class+' '+p.name),'|',c('building',p=>p.render_height),'|',c('place',p=>p.class+' '+p.name),c('park',p=>p.name));
