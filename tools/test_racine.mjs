import {readFile,writeFile} from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
import {racine} from '../racine/config.mjs';
const source=
 (await read('shared/release-measurement.mjs')).replaceAll('export ','')+'\n'+
 (await read('racine/config.mjs')).replaceAll('export ','')+'\n'+
 (await read('racine/page.mjs')).replace(/^import .*\n/gm,'');
function setup(saved=null,production=true,cookiesBlocked=false,options={}){
 let clock=0,observer;const elements=new Map(),events=[],scripts=[],scriptNodes=[],storage=new Map(),listeners={};
 if(saved)storage.set('vrtg:racine:consent:v2',JSON.stringify(saved));
 class Element{
  constructor(){this.events={};this.classList={toggle(){}};this.hidden=false;this.checked=false;this.attributes={};this.dataset={}}
  addEventListener(n,f){(this.events[n]??=[]).push(f)}
  emit(n,e={}){return Promise.all((this.events[n]||[]).map(f=>f({type:n,...e})))}
  setAttribute(n,v){this.attributes[n]=v}focus(o){this.focusOptions=o}
 }
 const get=s=>{if(!elements.has(s))elements.set(s,new Element());return elements.get(s)};
 const audio=get('#audio');Object.assign(audio,{currentTime:0,duration:40,paused:true,ended:false,seeking:false,playbackRate:1,load(){},play(){this.paused=false;this.ended=false;this.emit('playing');return Promise.resolve()},pause(){this.paused=true;this.emit('pause')}});
 const links=Object.entries(racine.streamingLinks).map(([platform,href])=>Object.assign(new Element(),{dataset:{platform,placement:'main'},href}));
 const window={dispatchEvent:e=>events.push(e.detail),addEventListener:(n,f)=>listeners[n]=f};
 const sections=['title','origin-title','lyrics-title','discover-title','credits-title'].map(id=>({getAttribute:()=>id}));
 const endLink=options.endSpotify?Object.assign(get('#end-spotify'),{hidden:true,dataset:{platform:'spotify',placement:'preview_end'},href:options.endSpotify}):null;
 if(endLink)links.push(endLink);
 const document={querySelector:s=>s==='#end-spotify'?endLink:get(s),querySelectorAll:s=>s==='a[data-platform]'?links:s==='main > section'?sections:[],createElement:()=>new Element(),head:{append:e=>{scripts.push(e.src);scriptNodes.push(e)}},cookie:'',activeElement:null,referrer:options.referrer||''};
 if(cookiesBlocked)Object.defineProperty(document,'cookie',{get(){throw Error('Cookie access denied')},set(){throw Error('Cookie write denied')}});
 const hostname=production?'www.vrtgmusic.ca':'localhost';
 const search=options.search??'?utm_source=meta&utm_campaign=test';
 vm.runInNewContext(source,{document,window,navigator:options.navigator||{clipboard:{writeText:async()=>{}}},location:{hostname,pathname:'/racine',href:`https://${hostname}/racine${search}#secret`,search,hash:''},performance:{now:()=>clock},URLSearchParams,URL,IntersectionObserver:class{constructor(callback,config){observer=this;this.callback=callback;this.config=config;this.observed=new Set()}observe(el){this.observed.add(el)}unobserve(el){this.observed.delete(el)}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},CustomEvent:class{constructor(n,o){this.detail=o.detail}},Date,Math});
 return{get,audio,events,scripts,scriptNodes,window,links,storage,listeners,observer,sections,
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
check('Cookie access denied by the browser does not break consent or playback',()=>{const s=setup(null,true,true);s.get('#reject').emit('click');assert.equal(s.get('#consent').hidden,true);s.get('#play').emit('click');s.tick(1);assert.equal(s.audio.paused,false);assert.equal(s.events[0].event,'audio_play');s.get('#accept').emit('click');assert.equal(s.scripts.length,2);s.get('#reject').emit('click');assert.equal(s.window['ga-disable-G-YKZ3LHVF9N'],true)});
check('Audience consent only; no replay of pre-consent audio events',()=>{const s=setup();s.get('#play').emit('click');s.tick(10);s.get('#analytics-choice').checked=true;s.get('#save-consent').emit('click');s.tick(10);assert.equal(s.scripts.length,1);assert.match(s.scripts[0],/G-YKZ3LHVF9N/);assert.deepEqual(Array.from(s.ga(),x=>x[1]),['page_view','audio_progress']);assert.equal(s.meta().length,0)});
check('Advertising consent only sends to existing pixel',()=>{const s=setup();s.get('#ads-choice').checked=true;s.get('#save-consent').emit('click');s.get('#play').emit('click');s.tick(1);assert.equal(s.scripts.length,1);assert.match(s.scripts[0],/facebook/);assert.equal(s.ga().length,0);assert.equal(s.meta().length,1);assert.equal(s.meta()[0][1],'1316138754003544')});
check('Single GA4 and pixel installation; no GTM loaded in parallel',()=>{const s=setup();s.get('#accept').emit('click');s.get('#accept').emit('click');assert.equal(s.scripts.length,2);assert(!s.scripts.some(x=>x.includes('gtm.js')));assert.equal(s.ga().filter(x=>x[1]==='page_view').length,1);assert.equal(s.window.fbq.queue.filter(x=>x[0]==='init').length,1)});
check('Withdrawal revokes delivery without interrupting playback or replaying events',()=>{const s=setup();s.get('#accept').emit('click');s.get('#play').emit('click');s.tick(10);const before=[s.ga().length,s.meta().length];s.get('#reject').emit('click');s.tick(10);assert.equal(s.audio.paused,false);assert.deepEqual([s.ga().length,s.meta().length],before);assert.equal(s.window['ga-disable-G-YKZ3LHVF9N'],true);s.get('#accept').emit('click');assert.equal(s.scripts.length,2);assert.deepEqual([s.ga().length,s.meta().length],before)});
check('Expired and malformed stored choices default to denial',()=>{for(const value of [{analytics:true,ads:true,expires:0},{analytics:'yes',ads:true,expires:Date.now()+60000}])assert.equal(setup(value).scripts.length,0)});
check('Stored purposes respected; cross-tab clear revokes both',()=>{const s=setup({analytics:true,ads:false,expires:Date.now()+60000});assert.equal(s.scripts.length,1);s.listeners.storage({key:null,newValue:null});assert.equal(s.window['ga-disable-G-YKZ3LHVF9N'],true)});
check('Seeking, pause and stalls do not count as listening',()=>{const s=setup();s.get('#play').emit('click');s.tick(2);s.audio.pause();s.wait(50);s.get('#play').emit('click');s.seek(39);s.tick(1);s.end();assert.deepEqual(s.events.map(e=>e.event),['audio_play','audio_pause','audio_resume']);s.audio.emit('stalled');s.wait(50);assert.equal(s.events.length,3)});
check('Progress 25/50/75/100 and completion emitted once for genuine playback',()=>{const s=setup();s.get('#play').emit('click');for(let n=0;n<4;n++)s.tick(10);s.end();s.end();assert.deepEqual(s.events.filter(e=>e.event==='audio_progress').map(e=>e.audio_progress),[25,50,75,100]);assert.equal(s.events.filter(e=>e.event==='audio_complete').length,1);assert.equal(s.events.filter(e=>e.event==='audio_play').length,1)});
check('Playback speed counts wall-clock listening',()=>{const s=setup();s.audio.playbackRate=2;s.get('#play').emit('click');s.tick(5);assert.equal(s.events.length,1);s.tick(5);assert.equal(s.events[1].audio_progress,25)});
check('Verified outgoing click: CORRIDA name, UTM, immediate delivery, deduplication',()=>{const s=setup();s.get('#accept').emit('click');s.links[0].emit('click');s.links[0].emit('click');assert.equal(s.events.length,1);assert.equal(s.events[0].event,'streaming_click');assert.equal(s.events[0].track_name,'racine');assert.equal(s.events[0].utm_source,'meta');assert.equal(s.events[0].utm_campaign,'test');assert.equal(s.events[0].platform,'spotify');assert.equal(s.ga().at(-1)[2].transport_type,'beacon');assert.equal(s.ga().at(-1)[2].send_to,'G-YKZ3LHVF9N');assert.equal(s.meta().length,1);assert.equal(s.meta()[0][1],'1316138754003544');s.wait(2);s.links[1].emit('auxclick',{button:2});assert.equal(s.events.length,1);s.links[1].emit('auxclick',{button:1});assert.equal(s.events.length,2)});
check('All four RACINE album links report the correct platform and URL',()=>{
 const s=setup();
 for(const link of s.links)link.emit('click');
 assert.deepEqual(s.events.map(e=>[e.platform,e.link_url]),Object.entries(racine.streamingLinks));
});
check('Unknown or unsafe destinations are not conversion events',()=>{const s=setup();for(const url of ['http://open.spotify.com/track/AAAAAAAAAAAAAAAAAAAAAA','https://evil.example/track/AAAAAAAAAAAAAAAAAAAAAA']){s.links[0].href=url;s.links[0].emit('click')}assert.equal(s.events.length,0)});
check('Preview domains never send live provider requests',()=>{const s=setup(null,false);s.get('#accept').emit('click');s.links[0].emit('click');assert.equal(s.scripts.length,0);assert.equal(s.ga().length,0);assert.equal(s.meta().length,0)});
check('Lyrics and share names; no lyric event on closing',()=>{const s=setup();s.get('#lyrics').open=true;s.get('#lyrics').emit('toggle');s.get('#lyrics').open=false;s.get('#lyrics').emit('toggle');s.get('#share').emit('click');assert.deepEqual(s.events.map(e=>e.event),['lyrics_expand','share_click'])});
check('Playback error recorded once per failed attempt, retry without a false start',()=>{const s=setup();s.audio.error={code:3,message:'do not collect arbitrary text'};s.audio.emit('error');s.audio.emit('error');assert.equal(s.events.length,1);assert.equal(s.events[0].event,'audio_error');assert.equal(s.events[0].error_code,3);assert(!JSON.stringify(s.events).includes('arbitrary text'));assert.match(s.get('#status').textContent,/réessayer/);s.get('#play').emit('click');s.tick(1);assert.equal(s.events.at(-1).event,'audio_play')});
check('Page views have track attribution and sanitized campaign URL; debug is explicit',()=>{const s=setup(null,true,false,{search:'?utm_source=meta&utm_campaign=racine&utm_id=42&email=secret%40example.com&vrtg_debug=1',referrer:'https://example.com/private?email=secret'});s.get('#accept').emit('click');const page=s.ga()[0][2];assert.equal(page.track_name,'racine');assert.equal(page.send_to,'G-YKZ3LHVF9N');assert.equal(page.utm_id,'42');assert.equal(page.page_referrer,'https://example.com');assert.equal(page.debug_mode,true);assert.equal(page.analytics_consent,'granted');assert.equal(page.ads_consent,'granted');assert(!page.page_location.includes('secret'));assert(!page.page_location.includes('#'));assert(!page.page_location.includes('vrtg_debug'));const normal=setup();normal.get('#accept').emit('click');assert(!('debug_mode' in normal.ga()[0][2]))});
check('Independent consent snapshots accompany every business event',()=>{const s=setup();s.get('#lyrics').open=true;s.get('#lyrics').emit('toggle');assert.equal(s.events[0].analytics_consent,'denied');s.get('#analytics-choice').checked=true;s.get('#save-consent').emit('click');s.links[0].emit('click');assert.equal(s.events.at(-1).analytics_consent,'granted');assert.equal(s.events.at(-1).ads_consent,'denied');assert.equal(s.meta().length,0)});
check('Scroll depth follows internal scrollport and sends each milestone once',()=>{const s=setup(),port=s.get('#page-scroll');Object.assign(port,{scrollHeight:2000,clientHeight:1000,scrollTop:510});port.emit('scroll');port.emit('scroll');assert.deepEqual(s.events.map(e=>e.scroll_percent),[25,50]);port.scrollTop=950;port.emit('scroll');assert.deepEqual(s.events.map(e=>e.scroll_percent),[25,50,75,90]);port.scrollHeight=500;port.emit('scroll');assert.equal(s.events.length,4)});
check('Sections observe the actual scrollport, stop observing after first view',()=>{const s=setup();assert.equal(s.observer.config.root,s.get('#page-scroll'));s.observer.callback([{target:s.sections[1],isIntersecting:false}]);assert.equal(s.events.length,0);s.observer.callback([{target:s.sections[1],isIntersecting:true}]);assert.equal(s.events[0].section_id,'origin-title');assert(!s.observer.observed.has(s.sections[1]))});
check('Seek metadata does not claim listening time',()=>{const s=setup();s.get('#progress').value=35;s.get('#progress').emit('input');s.get('#progress').emit('change');assert.equal(s.events[0].event,'audio_seek');assert.equal(s.events[0].audio_position,35);assert.equal(s.events[0].listened_seconds,0)});
check('Diagnostics distinguish requested, loaded and error; event buffer is bounded',()=>{const s=setup();assert.equal(s.window.vrtgMeasurement.status().scripts.ga4,'not_requested');s.get('#accept').emit('click');assert.equal(s.window.vrtgMeasurement.status().scripts.ga4,'requested');s.scriptNodes[0].onerror();s.scriptNodes[1].onload();assert.equal(s.window.vrtgMeasurement.status().scripts.ga4,'error');assert.equal(s.window.vrtgMeasurement.status().scripts.meta,'loaded');for(let i=0;i<60;i++){s.get('#lyrics').open=true;s.get('#lyrics').emit('toggle')}const state=s.window.vrtgMeasurement.status();assert.equal(state.recent.length,50);assert.equal(state.counts.ga4Queued,61);assert.equal(state.settings.gtmId,'GTM-MRXZGHW3');assert.equal(state.settings.gtmStatus,'pending_audit');state.consent.analytics=false;assert.equal(s.window.vrtgMeasurement.status().consent.analytics,true)});
for(const [label,navigator,expected] of [['clipboard',{clipboard:{writeText:async()=>{}}},true],['cancelled native share',{share:async()=>{const e=Error();e.name='AbortError';throw e}},false]]){
 const s=setup(null,true,false,{navigator});await s.get('#share').emit('click');assert.equal(s.events.some(e=>e.event==='share_success'),expected);checks.push('Share success only after '+label);console.log('PASS',checks.at(-1));
}
check('End Spotify CTA appears only at completion with a valid link, tracks placement, hides on replay',()=>{
 const s=setup(null,true,false,{endSpotify:racine.streamingLinks.spotify});
 const cta=s.get('#end-spotify');assert.equal(cta.hidden,true);
 s.get('#play').emit('click');s.tick(10);assert.equal(cta.hidden,true);
 s.end();assert.equal(cta.hidden,false);cta.emit('click');
 assert.equal(s.events.at(-1).event,'streaming_click');assert.equal(s.events.at(-1).placement,'preview_end');
 s.get('#play').emit('click');assert.equal(cta.hidden,true);
 const invalid=setup(null,true,false,{endSpotify:'https://example.com/fake'});invalid.end();assert.equal(invalid.get('#end-spotify').hidden,true);
});
await writeFile(new URL('../docs/racine-unit-results.json',import.meta.url),JSON.stringify({passed:checks.length,checks},null,2));
console.log(`${checks.length} scenario groups passed.`);
