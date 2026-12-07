import {readFile,writeFile} from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const source=(await read('corrida/streaming-links.mjs')).replaceAll('export ','')+'\n'+
 (await read('shared/release-measurement.mjs')).replaceAll('export ','')+'\n'+
 (await read('racine/config.mjs')).replaceAll('export ','')+'\n'+
 (await read('racine/page.mjs')).replace(/^import .*\n/gm,'');
function setup(saved=null,production=true,cookiesBlocked=false){
 let clock=0;const elements=new Map(),events=[],scripts=[],storage=new Map(),listeners={};
 if(saved)storage.set('vrtg:racine:consent:v2',JSON.stringify(saved));
 class Element{
  constructor(){this.events={};this.classList={toggle(){}};this.hidden=false;this.checked=false;this.attributes={};this.dataset={}}
  addEventListener(n,f){(this.events[n]??=[]).push(f)}
  emit(n,e={}){for(const f of this.events[n]||[])f({type:n,...e})}
  setAttribute(n,v){this.attributes[n]=v}focus(o){this.focusOptions=o}
 }
 const get=s=>{if(!elements.has(s))elements.set(s,new Element());return elements.get(s)};
 const audio=get('#audio');Object.assign(audio,{currentTime:0,duration:40,paused:true,ended:false,seeking:false,playbackRate:1,load(){},play(){this.paused=false;this.ended=false;this.emit('playing');return Promise.resolve()},pause(){this.paused=true;this.emit('pause')}});
 const links=[['spotify','https://open.spotify.com/track/AAAAAAAAAAAAAAAAAAAAAA'],['apple_music','https://music.apple.com/ca/album/test/123?i=456'],['deezer','https://www.deezer.com/track/123'],['youtube_music','https://music.youtube.com/watch?v=AAAAAAAAAAA']].map(([platform,href])=>Object.assign(new Element(),{dataset:{platform,placement:'main'},href}));
 const window={dispatchEvent:e=>events.push(e.detail),addEventListener:(n,f)=>listeners[n]=f};
 const document={querySelector:get,querySelectorAll:s=>s==='a[data-platform]'?links:[],createElement:()=>new Element(),head:{append:e=>scripts.push(e.src)},cookie:'',activeElement:null};
 if(cookiesBlocked)Object.defineProperty(document,'cookie',{get(){throw Error('Cookie access denied')},set(){throw Error('Cookie write denied')}});
 const hostname=production?'www.vrtgmusic.ca':'localhost';
 vm.runInNewContext(source,{document,window,navigator:{clipboard:{writeText:async()=>{}}},location:{hostname,pathname:'/racine',href:`https://${hostname}/racine?utm_source=meta&utm_campaign=test`,search:'?utm_source=meta&utm_campaign=test',hash:''},performance:{now:()=>clock},URLSearchParams,URL,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},CustomEvent:class{constructor(n,o){this.detail=o.detail}},Date,Math});
 return{get,audio,events,scripts,window,links,storage,listeners,
  tick(n){clock+=n*1000;audio.currentTime+=n*audio.playbackRate;audio.emit('timeupdate')},
  wait(n){clock+=n*1000;audio.emit('timeupdate')},
  seek(n){audio.seeking=true;audio.emit('seeking');audio.currentTime=n;audio.emit('timeupdate');audio.seeking=false;audio.emit('seeked')},
  end(){audio.ended=true;audio.paused=true;audio.emit('ended')},
  ga(){return window.dataLayer.filter(x=>x[0]==='event')},meta(){return window.fbq?.queue.filter(x=>x[0]==='trackSingleCustom')||[]}
 };
}
const checks=[];function check(name,fn){fn();checks.push(name);console.log('PASS',name)}
check('No provider before consent; native fallback and controls available',()=>{const s=setup();assert.equal(s.scripts.length,0);assert.equal(s.audio.paused,true);assert.equal(s.get('#controls').hidden,false);s.get('#play').emit('click');assert.equal(s.events.length,0);s.tick(1);assert.equal(s.events[0].event,'audio_play');assert.equal(s.ga().length,0);assert.equal(s.meta().length,0)});
check('Refusal never loads providers and never stops audio',()=>{const s=setup();s.get('#play').emit('click');s.get('#reject').emit('click');s.tick(20);assert.equal(s.audio.paused,false);assert.equal(s.scripts.length,0);assert.equal(s.get('#consent').hidden,true);assert.equal(s.get('#play').focusOptions.preventScroll,true)});
check('Cookie access denied by the browser does not break consent or playback',()=>{const s=setup(null,true,true);s.get('#reject').emit('click');assert.equal(s.get('#consent').hidden,true);s.get('#play').emit('click');s.tick(1);assert.equal(s.audio.paused,false);assert.equal(s.events[0].event,'audio_play');s.get('#accept').emit('click');assert.equal(s.scripts.length,2);s.get('#reject').emit('click');assert.equal(s.window['ga-disable-G-J7VT42778D'],true)});
check('Audience consent only; no replay of pre-consent audio events',()=>{const s=setup();s.get('#play').emit('click');s.tick(10);s.get('#analytics-choice').checked=true;s.get('#save-consent').emit('click');s.tick(10);assert.equal(s.scripts.length,1);assert.match(s.scripts[0],/G-J7VT42778D/);assert.deepEqual(Array.from(s.ga(),x=>x[1]),['page_view','audio_progress']);assert.equal(s.meta().length,0)});
check('Advertising consent only sends to existing pixel',()=>{const s=setup();s.get('#ads-choice').checked=true;s.get('#save-consent').emit('click');s.get('#play').emit('click');s.tick(1);assert.equal(s.scripts.length,1);assert.match(s.scripts[0],/facebook/);assert.equal(s.ga().length,0);assert.equal(s.meta().length,1);assert.equal(s.meta()[0][1],'1316138754003544')});
check('Single GA4 and pixel installation; no GTM loaded in parallel',()=>{const s=setup();s.get('#accept').emit('click');s.get('#accept').emit('click');assert.equal(s.scripts.length,2);assert(!s.scripts.some(x=>x.includes('gtm.js')));assert.equal(s.ga().filter(x=>x[1]==='page_view').length,1);assert.equal(s.window.fbq.queue.filter(x=>x[0]==='init').length,1)});
check('Withdrawal revokes delivery without interrupting playback or replaying events',()=>{const s=setup();s.get('#accept').emit('click');s.get('#play').emit('click');s.tick(10);const before=[s.ga().length,s.meta().length];s.get('#reject').emit('click');s.tick(10);assert.equal(s.audio.paused,false);assert.deepEqual([s.ga().length,s.meta().length],before);assert.equal(s.window['ga-disable-G-J7VT42778D'],true);s.get('#accept').emit('click');assert.equal(s.scripts.length,2);assert.deepEqual([s.ga().length,s.meta().length],before)});
check('Expired and malformed stored choices default to denial',()=>{for(const value of [{analytics:true,ads:true,expires:0},{analytics:'yes',ads:true,expires:Date.now()+60000}])assert.equal(setup(value).scripts.length,0)});
check('Stored purposes respected; cross-tab clear revokes both',()=>{const s=setup({analytics:true,ads:false,expires:Date.now()+60000});assert.equal(s.scripts.length,1);s.listeners.storage({key:null,newValue:null});assert.equal(s.window['ga-disable-G-J7VT42778D'],true)});
check('Seeking, pause and stalls do not count as listening',()=>{const s=setup();s.get('#play').emit('click');s.tick(2);s.audio.pause();s.wait(50);s.get('#play').emit('click');s.seek(39);s.tick(1);s.end();assert.deepEqual(s.events.map(e=>e.event),['audio_play']);s.audio.emit('stalled');s.wait(50);assert.equal(s.events.length,1)});
check('Progress 25/50/75/100 and completion emitted once for genuine playback',()=>{const s=setup();s.get('#play').emit('click');for(let n=0;n<4;n++)s.tick(10);s.end();s.end();assert.deepEqual(s.events.filter(e=>e.event==='audio_progress').map(e=>e.audio_progress),[25,50,75,100]);assert.equal(s.events.filter(e=>e.event==='audio_complete').length,1);assert.equal(s.events.filter(e=>e.event==='audio_play').length,1)});
check('Playback speed counts wall-clock listening',()=>{const s=setup();s.audio.playbackRate=2;s.get('#play').emit('click');s.tick(5);assert.equal(s.events.length,1);s.tick(5);assert.equal(s.events[1].audio_progress,25)});
check('Verified outgoing click: CORRIDA name, UTM, immediate delivery, deduplication',()=>{const s=setup();s.get('#accept').emit('click');s.links[0].emit('click');s.links[0].emit('click');assert.equal(s.events.length,1);assert.equal(s.events[0].event,'streaming_click');assert.equal(s.events[0].track_name,'racine');assert.equal(s.events[0].utm_source,'meta');assert.equal(s.events[0].utm_campaign,'test');assert.equal(s.events[0].platform,'spotify');assert.equal(s.ga().at(-1)[2].transport_type,'beacon');assert.equal(s.meta().length,1);s.wait(2);s.links[1].emit('auxclick',{button:2});assert.equal(s.events.length,1);s.links[1].emit('auxclick',{button:1});assert.equal(s.events.length,2)});
check('Unknown or unsafe destinations are not conversion events',()=>{const s=setup();for(const url of ['http://open.spotify.com/track/AAAAAAAAAAAAAAAAAAAAAA','https://evil.example/track/AAAAAAAAAAAAAAAAAAAAAA']){s.links[0].href=url;s.links[0].emit('click')}assert.equal(s.events.length,0)});
check('Preview domains never send live provider requests',()=>{const s=setup(null,false);s.get('#accept').emit('click');s.links[0].emit('click');assert.equal(s.scripts.length,0);assert.equal(s.ga().length,0);assert.equal(s.meta().length,0)});
check('Lyrics and share names; no lyric event on closing',()=>{const s=setup();s.get('#lyrics').open=true;s.get('#lyrics').emit('toggle');s.get('#lyrics').open=false;s.get('#lyrics').emit('toggle');s.get('#share').emit('click');assert.deepEqual(s.events.map(e=>e.event),['lyrics_expand','share_click'])});
check('Playback error allows retry without a false start',()=>{const s=setup();s.audio.emit('error');assert.equal(s.events.length,0);assert.match(s.get('#status').textContent,/réessayer/);s.get('#play').emit('click');s.tick(1);assert.equal(s.events.length,1)});
await writeFile(new URL('../docs/racine-unit-results.json',import.meta.url),JSON.stringify({passed:checks.length,checks},null,2));
console.log(`${checks.length} scenario groups passed.`);
