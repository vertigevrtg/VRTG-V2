import {racine} from './config.mjs';
import {streamingDestination} from '../corrida/streaming-links.mjs';
import {createReleaseMeasurement} from '../shared/release-measurement.mjs';
const $=selector=>document.querySelector(selector);
const audio=$('#audio'),play=$('#play'),progress=$('#progress');
const measure=createReleaseMeasurement({track:'racine',previewStartSeconds:racine.previewStartSeconds});
let active=false,failed=false,heard=0,previousTime=0,previousClock=0;
const sent=new Set();
const once=(event,key=event,extra={})=>{if(!sent.has(key)){sent.add(key);measure(event,{listened_seconds:Math.round(heard*10)/10,...extra})}};
const time=value=>`${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;
function sample(){
  const now=performance.now(),delta=audio.currentTime-previousTime,elapsed=Math.max(0,(now-previousClock)/1000);
  if(active&&!audio.seeking&&delta>0&&delta<=elapsed*audio.playbackRate+.15){
    heard+=Math.min(delta/audio.playbackRate,elapsed);
    once('audio_play');
    for(const percent of [25,50,75])if(heard>=racine.previewSeconds*percent/100)once('audio_progress','progress_'+percent,{audio_progress:percent});
  }
  previousTime=audio.currentTime;previousClock=now;
}
function sync(){
  const valid=Number.isFinite(audio.duration)&&audio.duration>0;
  progress.disabled=!valid;progress.max=valid?audio.duration:racine.previewSeconds;progress.value=audio.currentTime;
  progress.setAttribute('aria-valuetext',`${time(audio.currentTime)} sur ${time(valid?audio.duration:racine.previewSeconds)}`);
  $('#elapsed').textContent=time(audio.currentTime);
  const playing=!audio.paused&&!audio.ended;
  play.classList.toggle('playing',playing);
  const label=playing?'Mettre en pause':failed?'Réessayer l’extrait':audio.ended?'Réécouter l’extrait':audio.currentTime>0?'Reprendre l’extrait':'Écouter l’extrait';
  $('#play-label').textContent=label;play.setAttribute('aria-label',label+' de RACINE');
}
function error(){active=false;failed=true;$('#status').textContent='L’extrait n’a pas pu démarrer. Appuie sur lecture pour réessayer.';sync()}
play.addEventListener('click',()=>{
  if(!audio.paused&&!failed){audio.pause();return}
  if(failed){failed=false;audio.load()}
  if(audio.ended)audio.currentTime=0;
  $('#status').textContent='Chargement de l’extrait…';
  // Synchronous play within the tap preserves iOS and in-app browser activation.
  audio.play()?.catch(e=>{if(e.name!=='AbortError')error()});sync();
});
progress.addEventListener('input',()=>{sample();active=false;audio.currentTime=Number(progress.value);sync()});
audio.addEventListener('playing',()=>{failed=false;active=true;previousTime=audio.currentTime;previousClock=performance.now();$('#status').textContent='';sync()});
audio.addEventListener('timeupdate',()=>{sample();sync()});
audio.addEventListener('pause',()=>{sample();active=false;sync()});
audio.addEventListener('seeking',()=>{active=false;previousTime=audio.currentTime});
audio.addEventListener('seeked',()=>{active=!audio.paused;previousTime=audio.currentTime;previousClock=performance.now();sync()});
audio.addEventListener('ratechange',()=>{previousTime=audio.currentTime;previousClock=performance.now()});
for(const event of ['waiting','stalled'])audio.addEventListener(event,()=>{sample();active=false});
audio.addEventListener('loadedmetadata',sync);audio.addEventListener('error',error);
audio.addEventListener('ended',()=>{
  sample();active=false;
  if(heard>=racine.previewSeconds-.4){once('audio_progress','progress_100',{audio_progress:100});once('audio_complete')}
  $('#status').textContent='';sync();
});
const lastClick=new Map();
for(const link of document.querySelectorAll('a[data-platform]')){
  const click=event=>{
    if(event.type==='auxclick'&&event.button!==1)return;
    const destination=streamingDestination(link);if(!destination)return;
    const now=performance.now();if(now-(lastClick.get(destination.platform)??-Infinity)<1000)return;
    lastClick.set(destination.platform,now);sample();
    // Match CORRIDA's conversion name; do not send a second platform_click alias.
    measure('streaming_click',{platform:destination.platform,link_url:destination.url,destination_url:destination.url,placement:link.dataset.placement||'main'});
    audio.pause(); // Native HTTPS link opens a new tab; no artificial navigation delay.
  };
  link.addEventListener('click',click);link.addEventListener('auxclick',click);
}
$('#lyrics').addEventListener('toggle',()=>{if($('#lyrics').open)measure('lyrics_expand')});
$('#share').hidden=false;
$('#share').addEventListener('click',async()=>{
  measure('share_click',{method:navigator.share?'native':'clipboard'});
  const url='https://vrtgmusic.ca/racine';
  try{
    if(navigator.share)await navigator.share({title:'RACINE — VRTG',text:'La colère prend racine.',url});
    else if(navigator.clipboard){await navigator.clipboard.writeText(url);$('#share-status').textContent='Lien copié.'}
    else $('#share-status').textContent='Lien à partager : '+url;
  }catch(e){if(e.name!=='AbortError')$('#share-status').textContent='Lien à partager : '+url}
});
for(const link of document.querySelectorAll('a[href="#privacy"]'))link.addEventListener('click',()=>{$('#privacy').open=true});
if(location.hash==='#privacy')$('#privacy').open=true;
audio.controls=false;audio.hidden=true;$('#controls').hidden=false;sync();
