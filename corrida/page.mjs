import { streamingDestination } from './streaming-links.mjs';

// CORRIDA V2 only. Do not load GTM alongside this direct adapter: the published
// GTM container targets another property and uses legacy click-based triggers.
export const settings = { ga4Id: 'G-J7VT42778D', metaPixelId: '1316138754003544', previewStartSeconds: 90, previewSeconds: 40 };
const $ = selector => document.querySelector(selector);
const audio = $('#audio');
const play = $('#play');
const progress = $('#progress');
const production = /^(www\.)?vrtgmusic\.ca$/.test(location.hostname) && /^\/corrida\/?$/.test(location.pathname);
const consentKey = 'vrtg:corrida:consent:v2';
const consentAge = 180 * 86400000;
let consent = { analytics:false, ads:false };
let gaInitialized = false, metaInitialized = false;
let gaPageSent = false, metaPageSent = false;
let heard = 0, active = false, failed = false, previousTime = 0, previousClock = 0;
const sent = new Set();
const sessionId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
let sequence = 0;
window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
window['ga-disable-' + settings.ga4Id] = true;
window.gtag('consent', 'default', {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
const campaign = {};
const query = new URLSearchParams(location.search);
for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
  if (query.has(key)) campaign[key] = query.get(key).slice(0,200);
}
function addScript(src) { const script = document.createElement('script'); script.async = true; script.src = src; document.head.append(script); }
function clearCookies(pattern) {
  // Only this page's configured Google tag cookie and Meta cookies. Leave
  // cookies belonging to the other GA4 property untouched.
  for (const part of document.cookie.split(';')) {
    const name = part.trim().split('=')[0];
    if (!pattern.test(name)) continue;
    for (const path of ['/', '/corrida']) for (const domain of ['', location.hostname, '.vrtgmusic.ca']) {
      document.cookie = `${name}=; Max-Age=0; path=${path};${domain ? ` domain=${domain};` : ''} SameSite=Lax; Secure`;
    }
  }
}
function applyConsent(next) {
  consent = {analytics:next.analytics === true, ads:next.ads === true};
  window['ga-disable-' + settings.ga4Id] = !consent.analytics;
  // Basic consent mode: no Google library or cookieless ping before opt-in.
  if (production && consent.analytics) {
    window.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    if (!gaInitialized) {
      gaInitialized = true;
      window.gtag('js',new Date());
      window.gtag('config',settings.ga4Id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_prefix:'corrida',cookie_expires:15552000});
      addScript('https://www.googletagmanager.com/gtag/js?id=' + settings.ga4Id);
    }
    if (!gaPageSent) { gaPageSent = true; window.gtag('event','page_view',{send_to:settings.ga4Id,page_location:location.href,...campaign}); }
  } else {
    window.gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    clearCookies(/^corrida_ga(?:_|$)/);
  }
  if (production && consent.ads) {
    if (!window.fbq) {
      const fbq = window.fbq = function () { fbq.callMethod ? fbq.callMethod.apply(fbq,arguments) : fbq.queue.push(arguments); };
      window._fbq = fbq; fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
      addScript('https://connect.facebook.net/en_US/fbevents.js');
    }
    window.fbq('consent','grant');
    if (!metaInitialized) {
      metaInitialized = true;
      window.fbq('set','autoConfig',false,settings.metaPixelId);
      window.fbq('init',settings.metaPixelId);
    }
    if (!metaPageSent) { metaPageSent = true; window.fbq('trackSingle',settings.metaPixelId,'PageView',{}, {eventID:sessionId + '-page'}); }
  } else {
    if (metaInitialized) window.fbq('consent','revoke');
    clearCookies(/^_fb[cp]$/);
  }
  $('#analytics-choice').checked = consent.analytics;
  $('#ads-choice').checked = consent.ads;
}
function saveConsent(next) {
  try { localStorage.setItem(consentKey,JSON.stringify({...next,expires:Date.now()+consentAge})); } catch { /* Memory-only choice remains functional. */ }
  applyConsent(next);
  $('#consent').hidden = true;
  updateConsentSpace();
  $('#cookies').focus({preventScroll:true});
}
function openPreferences() {
  $('#consent').hidden = false;
  $('#preferences').hidden = false;
  $('#customize').setAttribute('aria-expanded','true');
  $('#analytics-choice').focus({preventScroll:true});
  updateConsentSpace();
}
function updateConsentSpace() {
  const height = $('#consent').hidden ? 0 : $('#consent').getBoundingClientRect().height;
  document.documentElement.style.setProperty('--consent-height', `${Math.ceil(height)}px`);
}
if ('ResizeObserver' in window) new ResizeObserver(updateConsentSpace).observe($('#consent'));
window.addEventListener('resize', updateConsentSpace);
$('#accept').addEventListener('click',()=>saveConsent({analytics:true,ads:true}));
$('#reject').addEventListener('click',()=>saveConsent({analytics:false,ads:false}));
$('#save-consent').addEventListener('click',()=>saveConsent({analytics:$('#analytics-choice').checked,ads:$('#ads-choice').checked}));
$('#customize').addEventListener('click',openPreferences);
$('#cookies').addEventListener('click',openPreferences);
$('#cookies').hidden = false;
let saved;
try { saved = JSON.parse(localStorage.getItem(consentKey)); } catch { /* All denied. */ }
if (saved?.expires > Date.now() && typeof saved.analytics === 'boolean' && typeof saved.ads === 'boolean') applyConsent(saved);
else $('#consent').hidden = false;
updateConsentSpace();
// Apply a withdrawal made in another tab; never recover or replay old events.
window.addEventListener('storage',event=>{
  if (event.key !== consentKey) return;
  let value; try { value = JSON.parse(event.newValue); } catch { /* Treat invalid storage as revoked. */ }
  applyConsent(value?.expires > Date.now() ? value : {analytics:false,ads:false});
});
function measure(event, extra = {}, unique = true) {
  if (unique && sent.has(event)) return;
  if (unique) sent.add(event);
  const detail = {track:'corrida',track_name:'CORRIDA',page_path:location.pathname,preview_start_seconds:settings.previewStartSeconds,listened_seconds:Math.round(heard*10)/10,...campaign,...extra,event_id:`${sessionId}-${++sequence}`};
  // Diagnostic dataLayer records cause no network activity and are never replayed.
  window.dataLayer.push({event,...detail});
  window.dispatchEvent(new CustomEvent('vrtg:analytics',{detail:{event,...detail}}));
  if (!production) return;
  if (consent.analytics) window.gtag('event',event,{send_to:settings.ga4Id,transport_type:'beacon',...detail});
  if (consent.ads) window.fbq('trackSingleCustom',settings.metaPixelId,event,detail,{eventID:detail.event_id});
}
const time = value => `${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;
function sample() {
  const now = performance.now(), delta = audio.currentTime - previousTime;
  const elapsed = Math.max(0,(now-previousClock)/1000);
  if (active && !audio.seeking && delta > 0 && delta <= elapsed * audio.playbackRate + 0.15) {
    heard += Math.min(delta/audio.playbackRate,elapsed);
    measure('play_corrida');
    if (heard >= 10) measure('corrida_listen_10s');
    if (heard >= 30) measure('corrida_listen_30s');
  }
  previousTime = audio.currentTime; previousClock = now;
}
function sync() {
  const duration = Number.isFinite(audio.duration) ? audio.duration : settings.previewSeconds;
  progress.disabled = !Number.isFinite(audio.duration);
  progress.max = duration; progress.value = audio.currentTime;
  progress.setAttribute('aria-valuetext',`${time(audio.currentTime)} sur ${time(duration)}`);
  $('#elapsed').textContent = time(audio.currentTime);
  const playing = !audio.paused && !audio.ended;
  play.classList.toggle('playing',playing);
  const label = playing ? 'Mettre en pause' : failed ? 'Réessayer l’extrait' : audio.ended ? 'Réécouter l’extrait' : audio.currentTime > 0 ? 'Reprendre l’extrait' : 'Écouter un extrait';
  $('#play-label').textContent = label;
  play.setAttribute('aria-label',label);
}
function error() { active=false; failed=true; $('#status').textContent='L’extrait n’a pas pu démarrer. Réessaie ou choisis directement ta plateforme.'; sync(); }
play.addEventListener('click',()=>{
  if (!audio.paused && !failed) { audio.pause(); return; }
  if (failed) { failed=false; audio.load(); }
  if (audio.ended) audio.currentTime=0;
  $('#status').textContent='Chargement de l’extrait…';
  // Keep play synchronous in the tap for Safari and Meta's in-app browser.
  audio.play()?.catch(e=>{ if (e.name !== 'AbortError') error(); });
  sync();
});
progress.addEventListener('input',()=>{ sample(); active=false; audio.currentTime=Number(progress.value); sync(); });
audio.addEventListener('playing',()=>{ failed=false; active=true; previousTime=audio.currentTime; previousClock=performance.now(); $('#status').textContent=''; sync(); });
audio.addEventListener('timeupdate',()=>{sample();sync();});
audio.addEventListener('pause',()=>{sample();active=false;sync();});
audio.addEventListener('seeking',()=>{active=false;previousTime=audio.currentTime;});
audio.addEventListener('seeked',()=>{active=!audio.paused;previousTime=audio.currentTime;previousClock=performance.now();sync();});
audio.addEventListener('ratechange',()=>{previousTime=audio.currentTime;previousClock=performance.now();});
for (const event of ['waiting','stalled']) audio.addEventListener(event,()=>{sample();active=false;});
audio.addEventListener('loadedmetadata',sync);
audio.addEventListener('error',error);
audio.addEventListener('ended',()=>{
  sample();active=false;
  // Scrubbing to the end must not qualify as listening to the preview.
  if (heard >= settings.previewSeconds - 0.4) measure('corrida_preview_complete');
  $('#streaming-prompt').textContent='Écouter la suite sur ta plateforme';
  $('.streaming').classList.add('complete');
  $('#status').textContent=''; sync();
});
const lastClick = new Map();
for (const link of document.querySelectorAll('[data-platform]')) {
  function click(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const destination = streamingDestination(link);
    if (!destination) return;
    const { platform } = destination, now=performance.now();
    if (now-(lastClick.get(platform) ?? -Infinity) < 1000) return;
    lastClick.set(platform,now);sample();
    measure('streaming_click',{platform,link_url:destination.url,destination_url:destination.url,placement:link.dataset.placement || 'main'},false);
    audio.pause(); // The original tab stays open so pending signals can finish.
  }
  link.addEventListener('click',click);link.addEventListener('auxclick',click);
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries=>{
    if (entries.some(entry=>entry.isIntersecting && entry.intersectionRatio>=0.5)) {measure('artist_section_view');observer.disconnect();}
  },{threshold:0.5});
  observer.observe($('#artist'));
}
for (const link of document.querySelectorAll('a[href="#privacy"]')) link.addEventListener('click',()=>{$('#privacy').open=true;});
if (location.hash === '#privacy') $('#privacy').open=true;
audio.controls=false;audio.hidden=true;$('#controls').hidden=false;sync();
