// 2026-12-21 강도욱 원장 PDF 요청 기능 검증(로컬 전용): 진료 사례 카드(인블로그 주소)·관련 영상·글 사진 묶음,
// 의료진 소개 영상(YouTube/파일 조각 업로드·206 재생)·설명 영상·목록 순서, 「보면서 고치기」 미리보기 표시.
// 실행: TEST_URL=http://127.0.0.1:<포트> node tests/admin-pdf.mjs  (로컬 wrangler pages dev, 로컬 D1·R2)
import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {build} from 'esbuild'
const base=process.env.TEST_URL||'http://localhost:3000';assert.match(base,/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/,'Local synthetic tests only')
const bundled=await build({stdin:{contents:"export * from './src/content';export * from './src/visual-edit';export {createPages} from './src/pages';export {localizeHTML} from './src/locales'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'})
const lib=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'))

// ── 단위: 주소 해석·기본값·검증·화면·표식 ──
const id='Zz7ze1HBUC4'
for(const u of [id,'https://www.youtube.com/watch?v='+id,'https://youtube.com/watch?feature=share&v='+id,'https://youtu.be/'+id+'?si=abc','https://www.youtube.com/shorts/'+id,'https://m.youtube.com/shorts/'+id+'?feature=share','www.youtube.com/embed/'+id,'https://www.youtube.com/live/'+id])assert.equal(lib.youtubeId(u),id,u)
for(const u of ['','https://evil.example/watch?v='+id,'javascript:alert(1)','https://www.youtube.com/watch?v=short','https://www.youtube.com/channel/UCYLjg7-qpfI4ev-QkfpubFQ','https://user:pw@youtu.be/'+id])assert.equal(lib.youtubeId(u),null,u)
const post='https://thegoodmorningdc.kr/blog/%EC%88%98%EB%A9%B4-211312/'
assert.equal(lib.inblogUrl(post),post);assert.equal(lib.inblogUrl('https://www.thegoodmorningdc.kr/blog/a-1?utm_source=x#top'),'https://thegoodmorningdc.kr/blog/a-1')
assert.equal(lib.inblogUrl('https://tgm-dental.inblog.io/a-1'),'https://thegoodmorningdc.kr/blog/a-1');assert.equal(lib.inblogUrl('http://thegoodmorningdc.kr/blog/a-1'),'https://thegoodmorningdc.kr/blog/a-1')
assert.equal(lib.inblogUrl('https://thegoodmorningdc.kr/blog/수면-1'),'https://thegoodmorningdc.kr/blog/%EC%88%98%EB%A9%B4-1')
for(const u of ['https://thegoodmorningdc.kr/blog/','https://thegoodmorningdc.kr/treatments/a','https://evil.example/blog/a','javascript:alert(1)','https://thegoodmorningdc.kr:8443/blog/a','https://x@thegoodmorningdc.kr/blog/a'])assert.equal(lib.inblogUrl(u),'',u)
const content=lib.assemble(),sedation=content.treatments.find(t=>t.slug==='implant-sedation'),kang=content.doctors.find(d=>d.slug==='kang-dowook')
assert.equal(sedation.cases.length,6);assert.equal(sedation.videos.length,4);assert.deepEqual(sedation.blocks,[])
for(const t of content.treatments)for(const c of t.cases)assert.equal(lib.inblogUrl(c.url),c.url,'default card URL stays as is: '+c.url)
assert.deepEqual(kang.videos.map(v=>lib.youtubeId(v.youtube)),content.videos.filter(v=>['59WYhK9pWe0','xW7k824_a_o','DQdEDnEaN4c','Ljh4gLCFs6Y'].includes(v.id)).map(v=>v.id));assert.equal(kang.introVideo.youtube,'')
// 저장값에 칸이 없으면 기본값, 빈 목록이면 지운 것
const raw=lib.baseline('treatment','implant-sedation')
assert.equal(lib.assemble([{kind:'treatment',key:'implant-sedation',live_json:JSON.stringify(raw)}]).treatments.find(t=>t.slug==='implant-sedation').cases.length,6)
const emptied=lib.assemble([{kind:'treatment',key:'implant-sedation',live_json:JSON.stringify({...raw,cases:[],videos:[]})}])
assert.equal(emptied.treatments.find(t=>t.slug==='implant-sedation').cases.length,0)
const emptiedHtml=lib.createPages(emptied).treatmentPage(emptied.treatments.find(t=>t.slug==='implant-sedation'));assert.doesNotMatch(emptiedHtml,/id="before-after"|id="related-videos"/)
const draft=lib.normalizeEntry('treatment',structuredClone(raw))
lib.validate('treatment','implant-sedation',draft,true)
const bad=(patch,re)=>{const v=lib.normalizeEntry('treatment',{...structuredClone(draft),...patch});assert.throws(()=>lib.validate('treatment','implant-sedation',v,true),re)}
bad({cases:[{url:'https://evil.example/blog/a',title:'a',date:'2026-12-01',image:'ba-49'}]},/인블로그 글 주소/)
bad({cases:[{url:post,title:'',date:'2026-12-01',image:'ba-49'}]},/카드 제목/)
bad({cases:[{url:post,title:'a',date:'2026-13-01',image:'ba-49'}]},/YYYY-MM-DD/)
bad({cases:[{url:post,title:'a',date:'2026-12-01',image:'ba-999'}]},/썸네일/)
bad({cases:[{url:post,title:'a',date:'2026-12-01',image:'/static/images/hero.webp'}]},/썸네일/)
bad({cases:Array.from({length:61},()=>({url:post,title:'a',date:'2026-12-01',image:'ba-49'}))},/60개/)
bad({videos:[{youtube:'https://evil.example/watch?v='+id,title:'a'}]},/YouTube 주소/)
bad({videos:[{youtube:id,title:' '}]},/제목/)
bad({blocks:[{place:'top',title:'a',body:'',image:'',imageAlt:''}]},/위치/)
bad({blocks:[{place:'process',title:'',body:'',image:'',imageAlt:''}]},/제목이나 본문/)
bad({blocks:[{place:'process',title:'a',body:'',image:'https://evil.example/x.png',imageAlt:''}]},/사진/)
bad({name:'임플란트'},/특수 문자/)
bad({cases:[{url:post,title:'a',date:'2026-12-01',image:'ba-49',extra:1}]},/허용되지 않은/)
const doc=lib.normalizeEntry('doctor',structuredClone(lib.baseline('doctor','kang-dowook')))
assert.equal(doc.videos.length,4);lib.validate('doctor','kang-dowook',doc,true)
// 기본값만으로 열고 저장해도 통과해야 원장이 어느 진료·의료진이든 편집할 수 있다.
for(const kind of ['treatment','doctor'])for(const e of lib.defaults[kind])lib.validate(kind,e.slug,lib.normalizeEntry(kind,structuredClone(lib.baseline(kind,e.slug))),true)
assert.throws(()=>lib.validate('doctor','kang-dowook',{...doc,introVideo:{title:'',youtube:id,file:'/media/video/'+crypto.randomUUID()+'.mp4',poster:''}}),/하나만/)
assert.throws(()=>lib.validate('doctor','kang-dowook',{...doc,introVideo:{title:'',youtube:'',file:'/static/video/hero.mp4',poster:''}}),/영상 파일/)
// 화면: 사례·영상·묶음이 제자리에, 글은 이스케이프, 공개 화면엔 표식 없음
const xss='<img src=x onerror=alert(1)>'
const custom={...structuredClone(draft),cases:[{url:'https://thegoodmorningdc.kr/blog/new-1',title:'새 사례 '+xss,date:'2026-12-20',image:'/media/'+crypto.randomUUID()+'.webp'},...draft.cases.slice(0,1)],videos:[{youtube:'https://youtube.com/shorts/'+id,title:'쇼츠 영상'}],blocks:[{place:'explanation',title:'설명 아래 묶음',body:'첫 문단\n둘째 문단 '+xss,image:'',imageAlt:''},{place:'process',title:'과정 아래 묶음',body:'본문',image:'/media/'+crypto.randomUUID()+'.png',imageAlt:''},{place:'faq',title:'',body:'질문 위 본문',image:'',imageAlt:''}]}
lib.validate('treatment','implant-sedation',custom,true)
const withCustom=lib.assemble([{kind:'treatment',key:'implant-sedation',live_json:JSON.stringify(custom)}]),page=lib.createPages(withCustom).treatmentPage(withCustom.treatments.find(t=>t.slug==='implant-sedation'))
assert.doesNotMatch(page,/<img src=x/);assert.match(page,/새 사례 &lt;img src=x onerror=alert\(1\)&gt;/);assert.match(page,new RegExp('src="'+custom.cases[0].image+'"'));assert.match(page,/href="https:\/\/thegoodmorningdc.kr\/blog\/new-1"/)
assert.match(page,new RegExp('data-video="'+id+'"'));assert.ok(page.indexOf('설명 아래 묶음')<page.indexOf('id="process"')&&page.indexOf('id="process"')<page.indexOf('과정 아래 묶음')&&page.indexOf('과정 아래 묶음')<page.indexOf('id="before-after"')&&page.indexOf('id="related-videos"')<page.indexOf('질문 위 본문')&&page.indexOf('질문 위 본문')<page.indexOf('id="questions"'))
assert.match(page,/<p>첫 문단<\/p><p>둘째 문단 &lt;img/);assert.doesNotMatch(page,/data-edit|||/)
// 표식: 미리보기 전용 data-edit, 속성·남은 표식 없음
const marked=lib.markValue('treatment',custom);assert.ok(marked.paths.includes('name')&&marked.paths.includes('cases.0.title')&&marked.paths.includes('blocks.0.body'));assert.ok(!marked.paths.some(p=>/url|image|youtube|slug|place/.test(p)))
const mc=lib.assemble([{kind:'treatment',key:'implant-sedation',live_json:JSON.stringify(marked.value)}]),mhtml=lib.applyMarks(lib.createPages(mc).treatmentPage(mc.treatments.find(t=>t.slug==='implant-sedation')),marked.paths)
assert.doesNotMatch(mhtml,/[-]/);assert.match(mhtml,/<h1><span data-edit="name">/);assert.match(mhtml,/<span data-edit="cases\.0\.title">새 사례 &lt;img/);assert.equal((mhtml.match(/data-edit="blocks\.0\.body"/g)||[]).length,2,'each line of a body is its own target')
for(const tag of mhtml.match(/<[^>]+>/g))assert.ok(!/data-edit/.test(tag)||/^<span data-edit="[\w.]+">$/.test(tag),'markers never leak into attributes: '+tag)
assert.match(mhtml,/aria-label="새 사례 &lt;img src=x onerror=alert\(1\)&gt; — 원장 칼럼/)
// 의료진 화면: 소개 영상(YouTube/파일)·설명 영상·묶음
const dv={...structuredClone(doc),introVideo:{title:'원장 인사',youtube:'https://youtu.be/'+id,file:'',poster:''},videos:[{youtube:'https://www.youtube.com/watch?v=xW7k824_a_o',title:'바꾼 제목',category:'앞니'},{youtube:'https://youtube.com/shorts/'+id,title:'새 영상',category:''}],blocks:[{title:'소개 묶음',body:'첫 줄\n둘째 줄',image:'',imageAlt:''}]}
lib.validate('doctor','kang-dowook',dv,true)
const dc=lib.assemble([{kind:'doctor',key:'kang-dowook',live_json:JSON.stringify(dv)}]),dhtml=lib.createPages(dc).doctorPage(dc.doctors.find(d=>d.slug==='kang-dowook'))
assert.match(dhtml,/id="doctor-intro-video"><h2>원장 인사<\/h2>/);assert.match(dhtml,/바꾼 제목/);assert.match(dhtml,/data-video-thumbnail="xW7k824_a_o"/,'known video keeps self-hosted thumbnail');assert.match(dhtml,new RegExp('i.ytimg.com/vi/'+id+'/mqdefault.jpg'));assert.match(dhtml,/소개 묶음/);assert.match(dhtml,/방송에서 만나는 강도욱 원장/)
const fileHtml=(()=>{const f={...dv,introVideo:{title:'',youtube:'',file:'/media/video/'+crypto.randomUUID()+'.mp4',poster:'/media/'+crypto.randomUUID()+'.jpg'}};const c=lib.assemble([{kind:'doctor',key:'kang-dowook',live_json:JSON.stringify(f)}]);return lib.createPages(c).doctorPage(c.doctors.find(d=>d.slug==='kang-dowook'))})()
assert.match(fileHtml,/<video controls playsinline preload="metadata" src="\/media\/video\/[a-f0-9-]+\.mp4" poster="\/media\/[a-f0-9-]+\.jpg"/)
const noVideos=lib.assemble([{kind:'doctor',key:'kang-dowook',live_json:JSON.stringify({...doc,videos:[]})}]);assert.doesNotMatch(lib.createPages(noVideos).doctorPage(noVideos.doctors[0]),/병원 제공 원장 설명 영상/)
// 의료진 상세 고정 문단 → 의료진 편집 칸(2026-12-21 후속): 기본값은 지금 화면 그대로, 구역 순서·숨김, 영어판 짝 유지
const kd=lib.normalizeEntry('doctor',structuredClone(lib.baseline('doctor','kang-dowook'))),js=lib.normalizeEntry('doctor',structuredClone(lib.baseline('doctor','kang-jongseung')))
assert.deepEqual(kd.layout,['introVideo','blocks','focus','approach','videos','broadcast']);assert.equal(kd.focus.groups.length,2);assert.equal(kd.focus.groups[0].items[0].link,'/treatments/sedation');assert.equal(kd.approach.quote,'어디가 어떻게 불편하신지 끝까지 듣는 것에서 진료가 시작됩니다.');assert.equal(kd.broadcast.items.length,2)
assert.equal(js.focus.paragraphs.length,2);assert.equal(js.focus.links.length,2);assert.equal(js.broadcast.items.length,0);assert.equal(js.approach.quote,'')
const renderDoc=(slug,patch)=>{const c=lib.assemble([{kind:'doctor',key:slug,live_json:JSON.stringify({...lib.normalizeEntry('doctor',structuredClone(lib.baseline('doctor',slug))),...patch})}]);return lib.createPages(c).doctorPage(c.doctors.find(d=>d.slug===slug))}
for(const d of lib.assemble().doctors){const c0=lib.assemble();assert.equal(renderDoc(d.slug,{}),lib.createPages(c0).doctorPage(c0.doctors.find(x=>x.slug===d.slug)),'saving the defaults keeps '+d.slug+' byte-identical')}
const reordered=renderDoc('kang-dowook',{layout:['broadcast','approach','focus','videos','introVideo','blocks']});assert.ok(reordered.indexOf('id="broadcast-appearances"')<reordered.indexOf('id="doctor-approach"')&&reordered.indexOf('id="doctor-approach"')<reordered.indexOf('id="director-focus"'))
assert.doesNotMatch(renderDoc('kang-dowook',{layout:[]}),/director-focus|doctor-approach|broadcast-appearances|병원 제공 원장 설명 영상/)
const editedDoc=renderDoc('kang-dowook',{focus:{...kd.focus,title:'새 제목 <b>',groups:[kd.focus.groups[1],kd.focus.groups[0]]},approach:{...kd.approach,quote:'',title:'첫 줄\n둘째 줄'},profile:{...kd.profile,note:''}})
assert.match(editedDoc,/<h2>새 제목 &lt;b&gt;<\/h2>/);assert.ok(editedDoc.indexOf('강점으로 꼽는 분야')<editedDoc.indexOf('주요 진료'));assert.doesNotMatch(editedDoc,/doctor-source-quote/);assert.match(editedDoc,/<h2>첫 줄<br>둘째 줄<\/h2>/);assert.match(editedDoc,/진료 요일은 예약 시 확인해 주세요\.<\/p>/)
const enEdited=lib.localizeHTML(editedDoc,'en','/doctors/kang-dowook','https://x.test');assert.match(enEdited,/새 제목/,'edited paragraph stays Korean in /en');assert.match(enEdited,/Areas of particular strength/);assert.match(enEdited,/Main areas/);assert.match(enEdited,/Dental care under conscious sedation/);assert.doesNotMatch(enEdited,/강점으로 꼽는 분야/)
const vc=lib.assemble([{kind:'doctor',key:'kang-dowook',live_json:JSON.stringify({...kd,broadcast:{...kd.broadcast,title:'방송 제목 고침'}})}]);assert.match(lib.createPages(vc).videoPage(),/방송 제목 고침/,'/video shows the same broadcast panel')
const badDoc=(patch,re)=>assert.throws(()=>lib.validate('doctor','kang-dowook',{...kd,...patch},true),re)
badDoc({layout:['focus','focus']},/구역/);badDoc({layout:['hero']},/구역/)
for(const link of ['//evil.example','javascript:alert(1)','https://evil.example'])badDoc({focus:{...kd.focus,links:[{text:'a',link}]}},/홈페이지 안 주소/)
badDoc({focus:{...kd.focus,groups:[{title:'',items:[{text:'',link:''}]}]}},/글을 입력/)
badDoc({broadcast:{...kd.broadcast,items:[{publisher:'',title:'a',description:'',youtube:'https://evil.example/watch?v='+id}]}},/YouTube/)
badDoc({approach:{...kd.approach,questions:['']}},/질문/);badDoc({focus:{...kd.focus,extra:1}},/허용되지 않은/)
const mk=lib.markValue('doctor',kd);for(const p of ['focus.title','focus.groups.0.items.0.text','focus.note','approach.title','approach.quote','approach.questions.0','broadcast.items.0.title','profile.bioTitle','videosTitle'])assert.ok(mk.paths.includes(p),p);assert.ok(!mk.paths.some(p=>/link|layout|youtube/.test(p)))
const mc2=lib.assemble([{kind:'doctor',key:'kang-dowook',live_json:JSON.stringify(mk.value)}]),mh=lib.applyMarks(lib.createPages(mc2).doctorPage(mc2.doctors.find(d=>d.slug==='kang-dowook')),mk.paths)
assert.doesNotMatch(mh,/[-]/);assert.match(mh,/<a href="\/treatments\/sedation"><span data-edit="focus\.groups\.0\.items\.0\.text">/);assert.match(mh,/<h2><span data-edit="approach\.title">약력 다음에는,<\/span><br><span data-edit="approach\.title">/);assert.match(mh,/<p>“<span data-edit="approach\.quote">/)
for(const tag of mh.match(/<[^>]+>/g))assert.ok(!/data-edit/.test(tag)||/^<span data-edit="[\w.]+">$/.test(tag),'markers never leak into attributes: '+tag)
// 2026-12-23 수면임플란트: 관련 진료 칸을 추가만 하고 비워 두면 ""가 남아 미리보기가 「관련 진료가 아직 공개되지 않았습니다」로 막혔다.
{const base=lib.defaults.treatment.find(t=>t.slug==='implant-sedation'),et=lib.normalizeEntry('treatment',{...base,related:['sedation','',' ']})
assert.deepEqual(et.related,['sedation']);lib.validateReferences(lib.assemble([{kind:'treatment',key:'implant-sedation',live_json:JSON.stringify(et)}]))
const bd=lib.defaults.doctor.find(d=>d.slug==='kang-dowook');assert.deepEqual(lib.normalizeEntry('doctor',{...bd,areas:[...bd.areas,'']}).areas,bd.areas)}
console.log('unit ok')

// ── 서버(로컬): 저장·공개·사진·영상 조각 업로드·206·미리보기 표식 ──
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']})
const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),anon=await browser.newContext()
const request=(path,method='GET',data,headers={})=>context.request.fetch(base+'/api/admin/'+path,{method,headers:{Origin:base,...headers},...(data===undefined?{}:{data})})
const entries=async()=>(await (await request('content')).json()).entries
const entry=async(kind,key)=>(await entries()).find(e=>e.kind===kind&&e.key===key)
const pending=new Set(),errors=[]
const save=async(kind,key,value,action,revision,status=200)=>{const r=await request(`content/${kind}/${key}`,'POST',{value,action,revision});const text=await r.text();assert.equal(r.status(),status,text);if(status===200)pending.add(kind+'/'+key);return JSON.parse(text)}
const pub=async path=>(await anon.request.get(base+path)).text()
const before={treatment:await pub('/treatments/implant-sedation'),doctor:await pub('/doctors/kang-dowook')}
try{
 const password=fs.readFileSync('.dev.vars','utf8').match(/ADMIN_PASSWORD="([^"]+)"/)[1]
 assert.equal((await request('login','POST',{password})).status(),200)
 let t=await entry('treatment','implant-sedation');assert.equal(t.draft.cases.length,6);assert.equal(t.draft.videos.length,4);assert.deepEqual(t.draft.blocks,[]);assert.equal(t.draft.cases[0].image,'ba-49')
 const kd=await entry('doctor','kang-dowook');assert.equal(kd.draft.videos.length,4);assert.deepEqual(kd.draft.introVideo,{title:'',youtube:'',file:'',poster:''})
 const up=async(type,file)=>{const r=await context.request.post(base+'/api/admin/upload',{headers:{Origin:base,'Content-Type':type},data:fs.readFileSync(file)});assert.equal(r.status(),200,await r.text());return (await r.json()).url}
 const thumb=await up('image/webp','public/static/images/space-3.webp'),blockImg=await up('image/webp','public/static/images/space-34.webp')
 assert.equal((await context.request.post(base+'/api/admin/upload',{headers:{Origin:base,'Content-Type':'image/png'},data:Buffer.alloc(6*1024*1024,1)})).status(),413,'upload size cap (existing 5MB API limit)')
 assert.equal((await anon.request.get(base+thumb)).status(),404,'unpublished upload stays private')
 const value={...t.draft,cases:[{url:'https://tgm-dental.inblog.io/new-case-1',title:'새 사례 '+xss,date:'2026-12-20',image:thumb},...t.draft.cases],videos:[...t.draft.videos.slice(1),{youtube:'https://youtube.com/shorts/'+id+'?feature=share',title:'쇼츠 추가'}],blocks:[{place:'process',title:'원장이 붙인 묶음',body:'첫 문단\n둘째 문단',image:blockImg,imageAlt:'진료실'}]}
 await save('treatment','implant-sedation',{...value,cases:[{...value.cases[0],url:'https://evil.example/blog/x'}]},'draft',t.revision,400)
 let res=await save('treatment','implant-sedation',value,'draft',t.revision);assert.equal(res.value.cases[0].url,'https://thegoodmorningdc.kr/blog/new-case-1','inblog origin link normalized')
 assert.equal(await pub('/treatments/implant-sedation'),before.treatment,'draft does not change the public page')
 const pv=await (await request('content-preview/treatment/implant-sedation','POST',{value:res.value,mark:true})).json()
 assert.ok(pv.marked&&/data-edit="cases\.0\.title"/.test(pv.html)&&!/[-]/.test(pv.html),pv.error);assert.ok(pv.styles.some(s=>/^\/static\/style\.css\?v=/.test(s))&&pv.styles.some(s=>/^\/static\/media\.css/.test(s)))
 assert.doesNotMatch((await (await request('content-preview/treatment/implant-sedation','POST',{value:res.value})).json()).html,/data-edit/)
 // 관련 진료에 빈 칸이 남은 원고(2026-12-23 운영 초안 모양)도 미리보기·보면서 고치기가 열려야 한다.
 for(const mark of [false,true]){const r=await request('content-preview/treatment/implant-sedation','POST',{value:{...res.value,related:[...res.value.related,'']},mark});const j=await r.json();assert.equal(r.status(),200,j.error);assert.match(j.html,/수면/)}
 res=await save('treatment','implant-sedation',res.value,'publish',res.revision)
 let html=await pub('/treatments/implant-sedation')
 assert.match(html,/새 사례 &lt;img src=x/);assert.doesNotMatch(html,/<img src=x/);assert.match(html,new RegExp('src="'+thumb+'"'));assert.match(html,/원장이 붙인 묶음/);assert.match(html,new RegExp('data-video="'+id+'"'));assert.doesNotMatch(html,/data-edit|[-]/)
 assert.equal((html.match(/class="ba-card"/g)||[]).length,7);assert.match(html,/사례 1건 더 보기/)
 assert.equal((await anon.request.get(base+thumb)).status(),200,'published case thumbnail is public');assert.equal((await anon.request.get(base+blockImg)).status(),200)
 // 영상 파일: 조각 업로드(10MB+2MB)·형식 검사·206 구간 응답·공개 전 비공개
 assert.equal((await request('video/start','POST',{size:600*1024*1024})).status(),400)
 const fake=Buffer.alloc(12*1024*1024,0);fake.writeUInt32BE(24,0);fake.write('ftypisom',4,'latin1')
 const start=await (await request('video/start','POST',{size:fake.length})).json();assert.ok(start.key&&start.id)
 assert.equal((await context.request.post(base+`/api/admin/video/part?key=${start.key}&id=${encodeURIComponent(start.id)}&n=1`,{headers:{Origin:base},data:Buffer.alloc(1024,7)})).status(),400,'first part must be MP4/MOV')
 const parts=[];for(let i=0;i*start.part<fake.length;i++){const r=await context.request.post(base+`/api/admin/video/part?key=${start.key}&id=${encodeURIComponent(start.id)}&n=${i+1}`,{headers:{Origin:base},data:fake.subarray(i*start.part,(i+1)*start.part)});assert.equal(r.status(),200,await r.text());parts.push({partNumber:i+1,etag:(await r.json()).etag})}
 const fin=await (await request('video/finish','POST',{key:start.key,id:start.id,parts})).json();assert.equal(fin.size,fake.length);assert.match(fin.url,/^\/media\/video\/[a-f0-9-]+\.mp4$/)
 assert.equal((await anon.request.get(base+fin.url)).status(),404,'unpublished video private')
 const ranged=await context.request.get(base+fin.url,{headers:{Range:'bytes=0-99'}});assert.equal(ranged.status(),206);assert.equal(ranged.headers()['content-range'],'bytes 0-99/'+fake.length);assert.equal((await ranged.body()).length,100)
 assert.equal((await context.request.get(base+fin.url,{headers:{Range:'bytes='+fake.length+'-'}})).status(),416)
 const d=await entry('doctor','kang-dowook')
 await save('doctor','kang-dowook',{...d.draft,introVideo:{title:'',youtube:'https://youtu.be/'+id,file:fin.url,poster:''}},'draft',d.revision,400)
 let dres=await save('doctor','kang-dowook',{...d.draft,introVideo:{title:'원장 인사 영상',youtube:'',file:fin.url,poster:thumb},videos:[d.draft.videos[3],d.draft.videos[0],{youtube:'https://www.youtube.com/watch?v='+id,title:'새 설명 영상',category:'임플란트'}],blocks:[{title:'원장 한마디',body:'첫 줄',image:'',imageAlt:''}]},'publish',d.revision)
 const dhtml2=await pub('/doctors/kang-dowook');assert.match(dhtml2,new RegExp('<video controls playsinline preload="metadata" src="'+fin.url+'" poster="'+thumb+'"'));assert.match(dhtml2,/새 설명 영상/);assert.match(dhtml2,/원장 한마디/)
 const order=[...dhtml2.matchAll(/doctor-explanations"><h2>병원 제공 원장 설명 영상[\s\S]*?<\/section>/g)][0][0].match(/data-video="([\w-]{11})"/g).filter((x,i,a)=>a.indexOf(x)===i);assert.deepEqual(order.map(x=>x.slice(12,23)),[lib.youtubeId(d.draft.videos[3].youtube),lib.youtubeId(d.draft.videos[0].youtube),id],'reordered explainer videos')
 const anonRange=await anon.request.get(base+fin.url,{headers:{Range:'bytes=100-199'}});assert.equal(anonRange.status(),206,'published intro video streams with 206');assert.equal(anonRange.headers()['cache-control'],'private, no-store')
 // 의료진 고정 문단 편집·구역 순서(2026-12-21 후속): 잘못된 링크는 막고, 고친 글은 공개 화면·영어판(고친 문단만 한국어)에 나온다.
 let d2=await entry('doctor','kang-dowook');assert.equal(d2.draft.focus.title,'강도욱 원장이 집중하는 진료')
 const dv2={...d2.draft,layout:['focus','approach','introVideo','blocks','videos','broadcast'],focus:{...d2.draft.focus,title:'원장이 고친 집중 진료 제목',paragraphs:['새 문단']},approach:{...d2.draft.approach,quote:'원장이 고친 철학'}}
 await save('doctor','kang-dowook',{...dv2,focus:{...dv2.focus,links:[{text:'x',link:'https://evil.example'}]}},'draft',d2.revision,400)
 await save('doctor','kang-dowook',dv2,'publish',d2.revision)
 const dh3=await pub('/doctors/kang-dowook');assert.match(dh3,/<h2>원장이 고친 집중 진료 제목<\/h2><p>새 문단<\/p>/);assert.match(dh3,/“원장이 고친 철학”/);assert.ok(dh3.indexOf('id="director-focus"')<dh3.indexOf('id="doctor-approach"')&&dh3.indexOf('id="doctor-approach"')<dh3.indexOf('id="doctor-intro-video"'));assert.doesNotMatch(dh3,/data-edit|[-]/)
 const en3=await pub('/en/doctors/kang-dowook');assert.match(en3,/원장이 고친 집중 진료 제목/);assert.match(en3,/Areas of particular strength/);assert.match(en3,/Dental care under conscious sedation/)
 // 화면 편집: 보면서 고치기·순서 바꾸기
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('dialog',dlg=>dlg.accept())
 await page.goto(base+'/admin');await page.locator('[data-kind="treatment"]').click();await page.locator('[data-studio-edit="implant-sedation"]').click()
 await page.locator('.studio-live iframe').waitFor();const frame=page.frameLocator('.studio-live iframe')
 await frame.locator('[data-edit="cases.0.title"]').first().waitFor()
 assert.equal(await page.locator('#studio-visual-toggle').getAttribute('aria-pressed'),'true')
 await page.evaluate(()=>scrollTo(0,document.querySelector('.studio-split').getBoundingClientRect().top+scrollY-108))
 await frame.locator('h1 [data-edit="name"]').click();await page.locator('.studio-inline textarea').waitFor()
 await page.locator('.studio-inline textarea').fill('수면 임플란트 화면편집');assert.equal(await page.locator('[data-field="name"]').inputValue(),'수면 임플란트 화면편집','inline edit writes to the form field')
 await frame.locator('h1',{hasText:'수면 임플란트 화면편집'}).waitFor({timeout:8000})
 await page.locator('[data-field="cases.1.title"]').focus();await frame.locator('.studio-live-target[data-edit="cases.1.title"]').first().waitFor()
 const first=await page.locator('[data-field="cases.0.title"]').inputValue(),second=await page.locator('[data-field="cases.1.title"]').inputValue()
 await page.locator('[data-move="cases"][data-index="0"][data-step="1"]').click();assert.equal(await page.locator('[data-field="cases.0.title"]').inputValue(),second);assert.equal(await page.locator('[data-field="cases.1.title"]').inputValue(),first)
 await page.locator('[data-move="blocks"][data-index="0"][data-step="-1"]').isDisabled().then(x=>assert.ok(x))
 await page.locator('[data-field="videos.0.youtube"]').fill('https://youtube.com/shorts/'+id);await page.locator('[data-media="videos.0.youtube"] .studio-ok').waitFor()
 const chooser=async(button,file)=>{const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.locator(button).click()]);await fc.setFiles(file)}
 await chooser('[data-upload-image="cases.0.image"]','public/static/images/space-3.webp');await page.waitForFunction(()=>/^\/media\/[a-f0-9-]+\.webp$/.test(document.querySelector('[data-field="cases.0.image"]').value))
 const uploadedThumb=await page.locator('[data-field="cases.0.image"]').inputValue();await frame.locator(`img[src="${uploadedThumb}"]`).waitFor({timeout:8000})
 await page.locator('[data-field="cases.0.url"]').fill('https://evil.example/blog/a');await page.locator('[data-media="cases.0.url"] .studio-bad').waitFor()
 await page.locator('.studio-live-status',{hasText:'인블로그 글 주소'}).waitFor({timeout:8000})
 await page.locator('[data-live-mode="mobile"]').click();assert.equal(await page.locator('.studio-live iframe').evaluate(f=>f.style.width),'390px')
 await page.screenshot({path:'test-results/admin-pdf-visual.png'})
 await page.locator('#studio-close').click();await page.locator('#studio-editor').waitFor({state:'hidden'});assert.equal(await page.locator('.studio-split').count(),0)
 await page.locator('[data-kind="doctor"]').click();await page.locator('[data-studio-edit="kang-dowook"]').click();await page.frameLocator('.studio-live iframe').locator('[data-edit="introVideo.title"]').waitFor()
 await page.evaluate(()=>scrollTo(0,document.querySelector('.studio-split').getBoundingClientRect().top+scrollY-108))
 const dframe=page.frameLocator('.studio-live iframe')
 await dframe.locator('#director-focus h2 [data-edit="focus.title"]').click();await page.locator('.studio-inline textarea').fill('화면에서 고친 집중 진료');assert.equal(await page.locator('[data-field="focus.title"]').inputValue(),'화면에서 고친 집중 진료');await dframe.locator('#director-focus h2',{hasText:'화면에서 고친 집중 진료'}).waitFor({timeout:8000})
 await dframe.locator('[data-edit="approach.questions.0"]').first().click();assert.equal(await page.locator('.studio-inline').isVisible(),true);await page.locator('[data-inline-close]').click()
 await dframe.locator('#broadcast-appearances [data-edit="broadcast.items.0.title"]').click();assert.equal(await page.locator('.studio-inline textarea').inputValue(),await page.locator('[data-field="broadcast.items.0.title"]').inputValue());await page.locator('[data-inline-close]').click()
 const layoutOrder=()=>page.locator('[data-field^="layout."]').evaluateAll(xs=>xs.map(x=>x.value))
 assert.deepEqual((await layoutOrder()).slice(0,2),['focus','approach']);await page.locator('[data-move="layout"][data-index="1"][data-step="-1"]').click();assert.deepEqual((await layoutOrder()).slice(0,2),['approach','focus'])
 await page.waitForFunction(()=>{const d=document.querySelector('.studio-live iframe').contentDocument,a=d.getElementById('doctor-approach'),f=d.getElementById('director-focus');return !!a&&!!f&&!!(a.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING)},null,{timeout:8000})
 const lastKey=(await layoutOrder()).at(-1);await page.locator(`[data-remove="layout"][data-index="${(await layoutOrder()).length-1}"]`).click();assert.equal((await layoutOrder()).includes(lastKey),false)
 await page.locator('[data-add="layout"]').click();assert.equal((await layoutOrder()).at(-1),lastKey,'hidden section can be put back')
 await page.locator('[data-move="focus.groups"][data-index="0"][data-step="1"]').click();await page.waitForFunction(()=>{const t=document.querySelector('.studio-live iframe').contentDocument.querySelector('#director-focus .director-focus-grid h3')?.textContent||'';return t.includes('강점으로 꼽는 분야')},null,{timeout:8000})
 await page.screenshot({path:'test-results/admin-pdf-doctor-text.png'})
 // 아이폰 고효율(HEVC) 영상은 올리기 전에 막고, H.264 MP4 는 조각으로 올라가 첫 화면 사진까지 채워진다.
 const box=(type,body)=>{const h=Buffer.alloc(8);h.writeUInt32BE(8+body.length,0);h.write(type,4,'latin1');return Buffer.concat([h,body])}
 fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/hevc-sample.mov',Buffer.concat([box('ftyp',Buffer.from('qt  \0\0\0\0qt  ','latin1')),box('moov',Buffer.concat([Buffer.from('stsd','latin1'),Buffer.alloc(12),Buffer.from('hvc1','latin1'),Buffer.alloc(64)]))]))
 const prevFile=await page.locator('[data-field="introVideo.file"]').inputValue()
 await chooser('[data-upload-video="introVideo.file"]','test-results/hevc-sample.mov');await page.waitForFunction(()=>document.querySelector('#studio-message').textContent.includes('HEVC'));assert.equal(await page.locator('[data-field="introVideo.file"]').inputValue(),prevFile,'HEVC file is not uploaded')
 await page.locator('[data-field="introVideo.youtube"]').fill('https://youtu.be/'+id)
 await chooser('[data-upload-video="introVideo.file"]','public/static/video/clinic-opening-mobile.mp4');await page.waitForFunction(()=>document.querySelector('#studio-message').textContent.includes('영상을 올렸습니다'),null,{timeout:60000})
 assert.match(await page.locator('[data-field="introVideo.file"]').inputValue(),/^\/media\/video\/[a-f0-9-]+\.mp4$/);assert.notEqual(await page.locator('[data-field="introVideo.file"]').inputValue(),prevFile);assert.match(await page.locator('[data-field="introVideo.poster"]').inputValue(),/^\/media\/[a-f0-9-]+\.(?:jpg|webp)$/);assert.equal(await page.locator('[data-field="introVideo.youtube"]').inputValue(),'','file replaces YouTube link')
 await page.frameLocator('.studio-live iframe').locator('#doctor-intro-video video').waitFor({timeout:8000});assert.match(await page.locator('#studio-message').textContent(),/YouTube 주소는 비웠습니다/)
 await page.screenshot({path:'test-results/admin-pdf-doctor-video.png'});await page.locator('#studio-close').click()
 for(const width of [390,1024]){await page.setViewportSize({width,height:844});await page.locator('[data-kind="treatment"]').click();await page.locator('[data-studio-edit="implant-sedation"]').click();if(width<1100)await page.locator('#studio-visual-toggle').click();await page.frameLocator('.studio-live iframe').locator('[data-edit="name"]').first().waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'admin overflow '+width);await page.screenshot({path:`test-results/admin-pdf-visual-${width}.png`});await page.locator('#studio-close').click()}
 assert.deepEqual(errors,[])
 console.log('PASS admin-pdf: inblog case cards (normalize/validate/XSS/thumb upload/private until publish), related videos (watch/shorts/youtu.be), text+photo blocks at 3 places, doctor intro video (YouTube/file chunks/206/416/private, UI upload with HEVC block + poster), explainer videos reorder, empty list hides sections, visual edit markers (preview only) + inline edit + reorder + mobile/1024 widths, doctor page fixed text (profile/focus/approach/broadcast/videos title) editable + section order + /en pairs kept')
}finally{
 for(const path of pending){try{const [kind,key]=path.split('/'),e=await entry(kind,key);if(e?.revision){const r=await request(`content/${kind}/${key}?revision=${e.revision}`,'DELETE');assert.equal(r.status(),200,await r.text())}}catch(e){console.error('CLEANUP REQUIRED:',path,e.message)}}
 assert.equal(await pub('/treatments/implant-sedation'),before.treatment,'restored treatment page is identical');assert.equal(await pub('/doctors/kang-dowook'),before.doctor,'restored doctor page is identical')
 await browser.close()
}
