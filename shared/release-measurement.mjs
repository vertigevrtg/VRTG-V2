// Single delivery owner. Keep direct delivery until the new GTM container has
// been audited/published, then replace direct delivery rather than adding a second tag.
export const measurementSettings = Object.freeze({
  ga4Id:'G-J7VT42778D', metaPixelId:'1316138754003544',
  gtmId:'GTM-MRXZGHW3', delivery:'direct', gtmStatus:'pending_audit', version:'racine-3'
});
export function createReleaseMeasurement({track, previewStartSeconds = 0}) {
  const {ga4Id,metaPixelId}=measurementSettings;
  const $=selector=>document.querySelector(selector);
  const production=/^(www\.)?vrtgmusic\.ca$/.test(location.hostname) && location.pathname.replace(/\/$/,'')==='/'+track;
  // CORRIDA's consent was page-scoped; do not silently broaden its scope.
  const consentKey=`vrtg:${track}:consent:v2`, age=180*86400000;
  const session=globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let consent={analytics:false,ads:false}, gaReady=false,metaReady=false,gaPage=false,metaPage=false,sequence=0;
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
  window['ga-disable-'+ga4Id]=true;
  window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  const campaign={}, query=new URLSearchParams(location.search), debug=query.get('vrtg_debug')==='1';
  for(const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','utm_source_platform']) if(query.has(key))campaign[key]=query.get(key).replace(/[\u0000-\u001f\u007f]/g,'').slice(0,100);
  const pageURL=new URL(location.href);pageURL.search='';pageURL.hash='';
  for(const [key,value] of Object.entries(campaign))pageURL.searchParams.set(key,value);
  let referrer='';try{referrer=new URL(document.referrer).origin}catch{/* Direct visit. */}
  const health={ga4:'not_requested',meta:'not_requested'}, counts={local:0,ga4Queued:0,metaQueued:0},recent=[];
  const context=()=>({track,track_name:track,page_path:location.pathname,preview_start_seconds:previewStartSeconds,
    measurement_version:measurementSettings.version,analytics_consent:consent.analytics?'granted':'denied',
    ads_consent:consent.ads?'granted':'denied',...campaign});
  // Local, bounded diagnostics: "queued" and "loaded" are not receipt confirmations.
  window.vrtgMeasurement=Object.freeze({status:()=>({settings:{...measurementSettings},production,debug,
    consent:{...consent},scripts:{...health},counts:{...counts},recent:recent.map(item=>({...item}))})});
  function script(src,provider){const tag=document.createElement('script');tag.async=true;tag.src=src;
    tag.dataset.vrtgProvider=provider;tag.dataset.vrtgState='requested';
    health[provider]='requested';tag.onload=()=>{health[provider]='loaded';tag.dataset.vrtgState='loaded'};tag.onerror=()=>{health[provider]='error';tag.dataset.vrtgState='error'};document.head.append(tag)}
  function clearCookies(pattern){
    let cookies;try{cookies=document.cookie}catch{return}
    for(const part of cookies.split(';')){
      const name=part.trim().split('=')[0];if(!pattern.test(name))continue;
      for(const path of ['/',`/${track}`])for(const domain of ['',location.hostname,'.vrtgmusic.ca']){
        try{document.cookie=`${name}=; Max-Age=0; path=${path};${domain?` domain=${domain};`:''} SameSite=Lax; Secure`}catch{/* A browser may deny cookie writes; consent still applies. */}
      }
    }
  }
  function apply(next){
    consent={analytics:next.analytics===true,ads:next.ads===true};
    window['ga-disable-'+ga4Id]=!consent.analytics;
    window.gtag('consent','update',{analytics_storage:consent.analytics?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    if(production&&consent.analytics){
      if(!gaReady){gaReady=true;window.gtag('js',new Date());window.gtag('config',ga4Id,{send_page_view:false,page_location:pageURL.href,page_referrer:referrer,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_prefix:track,cookie_expires:15552000});script('https://www.googletagmanager.com/gtag/js?id='+ga4Id,'ga4')}
      if(!gaPage){gaPage=true;window.gtag('event','page_view',{send_to:ga4Id,page_location:pageURL.href,page_referrer:referrer,...context(),event_id:session+'-page',...(debug?{debug_mode:true}:{})});counts.ga4Queued++}
    }else clearCookies(new RegExp('^'+track+'_ga(?:_|$)'));
    if(production&&consent.ads){
      if(!window.fbq){
        const fbq=window.fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments)};
        window._fbq=fbq;fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[];
        script('https://connect.facebook.net/en_US/fbevents.js','meta');
      }
      window.fbq('consent','grant');
      if(!metaReady){metaReady=true;window.fbq('set','autoConfig',false,metaPixelId);window.fbq('init',metaPixelId)}
      if(!metaPage){metaPage=true;window.fbq('trackSingle',metaPixelId,'PageView',{track_name:track}, {eventID:session+'-page'});counts.metaQueued++}
    }else{if(metaReady)window.fbq('consent','revoke');clearCookies(/^_fb[cp]$/)}
    $('#analytics-choice').checked=consent.analytics;$('#ads-choice').checked=consent.ads;
  }
  let returnFocus=null;
  function save(next){
    try{localStorage.setItem(consentKey,JSON.stringify({...next,expires:Date.now()+age}))}catch{/* Memory-only choice remains functional. */}
    apply(next);$('#consent').hidden=true;$('#preferences').hidden=true;$('#customize').setAttribute('aria-expanded','false');
    // Do not scroll a new visitor to the footer after accepting or refusing.
    (returnFocus||$('#play')).focus({preventScroll:true});returnFocus=null;
  }
  function open(){
    if($('#consent').hidden)returnFocus=document.activeElement;
    $('#consent').hidden=false;$('#preferences').hidden=false;$('#customize').setAttribute('aria-expanded','true');$('#analytics-choice').focus({preventScroll:true});
  }
  $('#accept').addEventListener('click',()=>save({analytics:true,ads:true}));
  $('#reject').addEventListener('click',()=>save({analytics:false,ads:false}));
  $('#save-consent').addEventListener('click',()=>save({analytics:$('#analytics-choice').checked,ads:$('#ads-choice').checked}));
  $('#customize').addEventListener('click',open);$('#cookies').addEventListener('click',open);$('#cookies').hidden=false;
  let saved;try{saved=JSON.parse(localStorage.getItem(consentKey))}catch{/* Default denied. */}
  const valid=value=>value?.expires>Date.now()&&typeof value.analytics==='boolean'&&typeof value.ads==='boolean';
  if(valid(saved))apply(saved);else $('#consent').hidden=false;
  window.addEventListener('storage',event=>{
    if(event.key!==consentKey&&event.key!==null)return;
    let value;try{value=JSON.parse(event.newValue)}catch{/* Treat invalid storage as withdrawn. */}
    apply(valid(value)?value:{analytics:false,ads:false});
  });
  return function measure(event,extra={}){
    const detail={...extra,...context(),event_id:`${session}-${++sequence}`};
    // Local diagnostics do not load providers, send requests or replay old events.
    window.dataLayer.push({event,...detail});
    window.dispatchEvent(new CustomEvent('vrtg:analytics',{detail:{event,...detail}}));
    counts.local++;recent.push({event,event_id:detail.event_id,analytics:production&&consent.analytics,ads:production&&consent.ads});if(recent.length>50)recent.shift();
    if(!production)return;
    if(consent.analytics){window.gtag('event',event,{send_to:ga4Id,transport_type:'beacon',...detail,...(debug?{debug_mode:true}:{})});counts.ga4Queued++}
    if(consent.ads){window.fbq('trackSingleCustom',metaPixelId,event,detail,{eventID:detail.event_id});counts.metaQueued++}
  };
}
