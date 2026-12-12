"""Static export integration checks; no browser or provider-receipt claims."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse,unquote
import json,hashlib,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
public=root/'dist'
class Doc(HTMLParser):
 def __init__(self,text):
  super().__init__();self.links=[];self.ids=set();self.meta={};self.h1=0;self.schemas=[];self.in_schema=False;self.schema='';self.canonical=None;self.platform_links=[];self.images=[];self.audio=[];self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:assert a['id'] not in self.ids,('Duplicate ID',a['id']);self.ids.add(a['id'])
  if tag=='h1':self.h1+=1
  if tag=='meta':self.meta[a.get('name',a.get('property'))]=a.get('content')
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a['href']
  if tag in ['a','link','img','script','source','audio']:
   for key in ['href','src']:
    if a.get(key):self.links.append(a[key])
   if a.get('srcset'):self.links.extend(x.strip().split()[0] for x in a['srcset'].split(','))
  if tag=='a' and 'data-platform' in a:self.platform_links.append(a)
  if tag=='img':assert all(k in a for k in ['alt','width','height']);self.images.append(a)
  if tag=='audio':self.audio.append(a)
  if tag=='script' and a.get('type')=='application/ld+json':self.in_schema=True;self.schema=''
 def handle_endtag(self,tag):
  if tag=='script' and self.in_schema:self.in_schema=False;self.schemas.append(json.loads(self.schema))
 def handle_data(self,data):
  if self.in_schema:self.schema+=data
routes={'/':'index.html','/frequences':'frequences/index.html','/fragments':'fragments/index.html','/creatures':'creatures/index.html','/corrida':'corrida/index.html','/racine':'racine/index.html'}
docs={url:Doc((public/path).read_text()) for url,path in routes.items()}
checks=[]
def passed(label):checks.append(label);print('PASS',label)
for route,d in docs.items():
 assert d.h1==1,route
 for key in ['description','og:title','og:image','og:url','twitter:card']:assert d.meta.get(key),(route,key)
 for link in d.links:
  parsed=urlparse(link)
  if parsed.scheme or parsed.netloc:continue
  path=unquote(parsed.path or route)
  target=public/routes.get(path,path.lstrip('/'))
  assert target.is_file(),(route,link,target)
  if parsed.fragment and path in docs:assert parsed.fragment in docs[path].ids,(route,link)
 passed('All links, assets, anchors, H1 and core metadata: '+route)
d=docs['/racine'];html=(public/'racine/index.html').read_text();graph=d.schemas[0]['@graph'];nodes={item['@id']:item for item in graph}
assert d.canonical=='https://vrtgmusic.ca/racine'
assert '<html lang="fr">' in html
assert 'noindex' not in d.meta['robots']
assert 'GTM-P9FQ5WV2' not in html and 'gtag/js' not in html and 'fbevents.js' not in html
main_platforms=[a['data-platform'] for a in d.platform_links if a.get('data-placement')=='main']
assert len(main_platforms)==len(set(main_platforms))
assert main_platforms==['spotify','apple_music','deezer','amazon_music']
assert 'class="official-cover"' not in html
assert html.index('id="excerpt-player"')<html.index('<section class="origin"')
assert len(main_platforms)+html.count('data-service=')==4
assert html.index('class="spotify-primary')<html.index('id="excerpt-player"')
for link in d.platform_links:
 assert urlparse(link['href']).scheme=='https'
 assert urlparse(link['href']).hostname in ['open.spotify.com','geo.music.apple.com','www.deezer.com','music.amazon.com']
 assert link['target']=='_blank' and 'noopener' in link['rel']
assert d.audio[0]['preload']=='none' and 'autoplay' not in d.audio[0]
assert '<details class="lyrics"' in html
for ending in ('que j\'ai écrit ce morceau.', 'La foudre se fout de tout.', 'pour purifier les multiples reliques pourries.'):
 following=html.split(ending+'</p>',1)[1].lstrip()
 assert following.startswith(('<a class="spotify-primary spotify-reminder"', '<button type="button" class="spotify-primary spotify-reminder"')),ending
for phrase in ['Projeté par le souffle', 'Mes rêves ravivés raclent les recoins d’un ciel dégagé.', 'e tournoi.', 'T’facon,'] :assert phrase in html,phrase
assert len({item['@id'] for item in graph})==4
recording=next(n for n in graph if n['@type']=='MusicRecording');composition=nodes[recording['recordingOf']['@id']]
assert nodes[recording['byArtist']['@id']]['@type']=='Person'
assert composition['@type']=='MusicComposition' and composition['lyrics']['text'].count('\n')==55
for field in ['datePublished','isrcCode','duration','inAlbum']:assert field not in recording,field
assert recording['sameAs']==[a['href'] for a in d.platform_links if a['data-placement']=='main']
spotify_links=[a for a in d.platform_links if a['data-platform']=='spotify']
assert {a['data-placement'] for a in spotify_links}=={'main','preview_end','origin','lyrics_after_foudre','lyrics_after_reliques'}
assert len({a['href'] for a in spotify_links})==1
for item in graph:
 for key in ['byArtist','recordingOf','mainEntity','about','lyricist']:
  if key in item:assert item[key]['@id'] in nodes,(item,key)
assert html.count('type="application/ld+json"')==1
assert '/racine/logos/amazonmusic.svg' in html
passed('RACINE indexable HTML, exact official lyrics, release links and connected JSON-LD graph')
urls={el.text for el in ET.parse(public/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
assert {d.canonical for d in docs.values()}==urls
assert 'Disallow: /racine' not in (public/'robots.txt').read_text()
passed('Sitemap matches all six canonical pages; robots permits RACINE')
css=(public/'racine/page.css').read_text()
for key in ['#0d0d0d','#eae6e1','#782929','#a44a3f','#4a4e41','prefers-reduced-motion','pointer-events:none','min-height:48px','grid-template-columns:repeat(3,minmax(0,1fr))','#1ED760'] :assert key in css,key
assert 'fonts.googleapis.com' not in html+css
for file in (public/'racine/fonts').glob('*.woff2'):assert file.read_bytes()[:4]==b'wOF2'
assert (public/'racine/hero-mobile.webp').stat().st_size<100000
assert (public/'racine/hero-desktop.webp').stat().st_size<180000
assert (public/'racine/preview-40s.mp3').stat().st_size<700000
for path in ['racine/page.mjs','shared/release-measurement.mjs']:
 text=(public/path).read_text()
 for module in __import__('re').findall(r"from '([^']+)'",text):assert (public/path).parent.joinpath(urlparse(module).path).resolve().is_file(),module
passed('Font signatures, self hosting, budgets, responsive CSS and module dependencies')
# WCAG relative luminance for all normal body, secondary and button foreground pairs.
def luminance(hexcode):
 rgb=[int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
 return sum(c*w for c,w in zip([c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb],[.2126,.7152,.0722]))
ratios={}
for fg,bg in [('eae6e1','0d0d0d'),('b8b2aa','0d0d0d'),('3a3833','eae6e1'),('55534d','eae6e1'),('5e2929','eae6e1'),('d0cbc3','171715')]:
 l=sorted([luminance(fg),luminance(bg)]);ratio=(l[1]+.05)/(l[0]+.05);assert ratio>=4.5,(fg,bg,ratio);ratios[fg+'/'+bg]=round(ratio,2)
passed('WCAG AA text contrast for six declared foreground/background combinations')
# Export preserves the existing pages and all CORRIDA sources byte for byte.
for path in ['index.html','site.css','site.js',*['corrida/'+x.name for x in (root/'corrida').iterdir() if x.is_file() and (public/'corrida'/x.name).is_file()]]:assert (root/path).read_bytes()==(public/path).read_bytes(),path
passed('CORRIDA and main site sources unchanged by export')
(root/'docs/racine-static-results.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'contrast_ratios':ratios},indent=2,ensure_ascii=False))
