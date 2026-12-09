import {branchGeo,branchPostal,branchPlaceUrl,type Content} from './content'
import {textSummary} from './markdown'
import {hubs} from './area'
import {topics,topicPath,topicByPath,OG_SIZE} from './area-topics'
import {groups as treatmentGroups} from './data'
export const snippet=(text:string,max=180)=>{const value=textSummary(text);return value.length>max?value.slice(0,max-1).trimEnd()+'…':value}
export function listingQuery(search:URLSearchParams){const q=(search.get('q')||'').trim().slice(0,100),raw=search.get('page')||'1',page=Number(raw);return {q,page,valid:/^[1-9]\d*$/.test(raw)&&Number.isSafeInteger(page)}}
export function listingPath(base:string,q:string,page:number){const params=new URLSearchParams();if(q)params.set('q',q);if(page>1)params.set('page',String(page));return base+(params.size?'?'+params:'')}

// Indexing is enabled only on the explicitly configured production origin.
export function productionOrigin(value?:string){
 try { const u=new URL(value||'');return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/'?u.origin:'' } catch { return '' }
}
export const siteOrigin=(configured:string|undefined,requestUrl:string)=>productionOrigin(configured)||new URL(requestUrl).origin
export const launchIndexable=(configured:string|undefined,requestUrl:string)=>!!productionOrigin(configured)&&productionOrigin(configured)===new URL(requestUrl).origin
export const privatePath=(path:string)=>/^\/(?:admin|api|media|handover)(?:\/|$)/.test(path)
export const plain=(text:string)=>text.replace(/\s+/g,' ').trim()
const labels:Record<string,string>={'/':'홈','/treatments':'진료 안내','/doctors':'의료진','/mission':'더굿모닝 약속','/tour':'공간·장비','/directions':'오시는 길','/reservation':'상담·예약','/contents':'치과 콘텐츠','/video':'원장 설명 영상','/faq':'자주 묻는 질문','/symptom-checker':'증상별 정보','/cases':'치료사례 안내','/pricing':'비급여 진료비','/careers':'채용 안내','/privacy':'개인정보 안내','/terms':'이용 안내','/blog':'건강정보','/notice':'병원 소식','/encyclopedia':'치과 백과사전','/visiting':'해외·타지역 내원','/column':'원장 칼럼','/area/cheongnyangni':'청량리 치과','/area/jegi-dong':'제기동 치과',...Object.fromEntries(topics.map(t=>[topicPath(t),t.keyword]))}
export function breadcrumbs(path:string,title:string){
 const items=[{name:'홈',path:'/'}];if(path==='/')return items
 const parent=topicByPath(path)?'/area/cheongnyangni':'/'+path.split('/')[1];if(parent!==path&&labels[parent])items.push({name:labels[parent],path:parent})
 items.push({name:labels[path]||title,path});return items
}
export function pageDescription(path:string,title:string,c:Content,override=''){
 const treatment=c.treatments.find(t=>path==='/treatments/'+t.slug),doctor=c.doctors.find(d=>path==='/doctors/'+d.slug)
 const descriptions:Record<string,string>={
  '/':'청량리 치과 더굿모닝치과의원. 1호선 제기동역 2번 출구 85m(동대문구 왕산로 123, 2층), 일요일 10–14시 진료. 1990년부터 2대째, 수면치료·임플란트 재수술·앞니 치료·장애인 진료. 02-969-3776',
  ...Object.fromEntries(hubs.map(h=>['/area/'+h.slug,h.description])),
  ...Object.fromEntries(topics.map(t=>[topicPath(t),t.description])),
  '/treatments':'임플란트·수면센터·일반 보존·잇몸 구강외과 진료를 증상별로 찾아보세요. 각 진료의 과정, 주의사항, 관련 의료진과 질문답변을 안내합니다.',
  '/doctors':'더굿모닝치과 의료진 '+c.doctors.map(d=>d.name).join('·')+' 원장을 소개합니다. 원장별 전문과목, 전체 학력과 경력, 담당하는 진료 분야를 확인하세요.',
  '/mission':'아버지가 시작한 치과를 이어온 강도욱 원장의 이야기. 충분히 듣는 진료, 지역 내 폭넓은 치료, 치과 공포를 덜어내는 세 가지 약속입니다.',
  '/directions':c.branches.map(b=>b.name+' 오시는 길: '+b.address+' · '+b.station+'. 진료시간 '+b.hours.slice(0,3).map(([d,h])=>d+' '+h.replace(/\s*—\s*/g,'–')).join(', ')+'. 전화 '+b.phone+'.').join(' / '),
  '/reservation':'더굿모닝치과의 전화 상담'+(c.branches[0]?'('+c.branches[0].phone+')':'')+', 공식 네이버 예약, 카카오 상담, 홈페이지 예약 상담 신청 방법을 안내합니다. 진료시간과 내원 전 준비사항도 함께 확인하세요.',
  '/pricing':'더굿모닝치과가 제공한 비급여 수가표입니다. 레진·인레이·크라운·임플란트·틀니·미백·제증명 항목별 금액과 원본 PDF를 확인하세요. 정확한 치료 계획과 총비용은 진료 후 안내합니다.',
  '/video':'강도욱 원장이 설명하는 수면치료·앞니·임플란트 재수술·장애인 진료·상악동·치료비 영상과 방송 출연 영상, 공식 YouTube 채널의 최신 목록을 주제별로 모았습니다.',
  '/faq':'더굿모닝치과 자주 묻는 질문. 예약·내원 준비와 진료별 질문답변을 모았습니다. 수면치료, 임플란트, 보존치료, 잇몸치료의 과정과 한계를 읽고 관련 진료 안내로 이동하세요.',
  '/encyclopedia':'치과에서 들은 말이 무슨 뜻인지 찾아보는 더굿모닝치과 백과사전. 치은·치조골·교합·지대주 등 치과 용어를 가나다 색인과 검색으로 찾고, 쉬운 설명과 관련 진료를 확인하세요.',
  '/visiting':'해외·타지역에서 더굿모닝치과를 방문하기 전 예약, 이전 진료기록, 복용 약, 회복 일정과 귀국 후 관리 준비를 안내합니다. 항공권이나 숙소를 예약하기 전에 먼저 연락해 주세요.',
  '/tour':'더굿모닝치과의 실제 공간 사진과 CT·구강스캐너·원내 기공소, 환자 상태 관찰 장비를 소개합니다. 오시기 전에 진료 공간과 장비를 미리 살펴보세요.',
  '/contents':'더굿모닝치과의 원장 칼럼·설명 영상·건강정보·치과 백과사전·증상별 안내·자주 묻는 질문을 한곳에서 찾아보세요. 진료실에서 다 나누지 못한 궁금증을 원장의 설명으로 차근차근 알아볼 수 있습니다.',
  '/blog':'병원이 게시한 건강정보와 공식 네이버 블로그의 최신 글을 구분하여 안내합니다.',
  '/column':'더굿모닝치과의 공개 칼럼과 대표원장 칼럼 원문을 출처·주제별로 검색하세요. 진료 과정, 주의사항과 의료진의 설명을 읽어보세요.',
  '/notice':'더굿모닝치과 병원 소식입니다. 진료시간 변경과 휴진 일정처럼 내원 전에 확인할 진료·내원 안내를 게시합니다.'+(c.branches[0]?' 문의 '+c.branches[0].phone+', '+c.branches[0].station.replace(/에서\s*/,' ')+'.':''),
  '/symptom-checker':'어디가 불편하신지 4단계 선택형 안내로 고르면 증상에 맞는 진료 정보를 보여드립니다. 의료 진단이 아니며 응답은 서버에 저장하지 않습니다. 정확한 상태는 진료 후 안내합니다.',
  '/cases':'더굿모닝치과 치료사례 안내. 치료사례의 환자 동의·비식별화·개인차 고지 기준을 안내합니다. 승인되지 않은 환자사진은 공개하지 않으며, 치료 결과는 개인마다 다를 수 있습니다.',
  '/careers':'더굿모닝치과 채용 안내. 치과위생사·진료 지원·데스크·치과기공 관련 채용 문의 방법과 온라인 지원서를 안내합니다. 모집 여부와 근무 조건은 병원에서 안내합니다.',
  '/privacy':'사이트 정보 입력, 관리자 보안 세션, 방문 통계 도구(Google Analytics 4·Microsoft Clarity) 및 외부 서비스에 관한 개인정보처리방침입니다.',
  '/terms':'더굿모닝치과 홈페이지 이용 안내입니다. 홈페이지 의료정보의 이용 범위, 예약 및 진료시간 안내, 저작권과 콘텐츠 이용 기준을 확인하세요. 의료정보는 개인의 진단을 대신하지 않습니다.'
 }
 const text=override||(treatment?`${treatment.name}: ${treatment.description} 치료 과정·주의사항·자주 묻는 질문과 관련 의료진을 확인하세요.`:doctor?`${doctor.name} 원장 · ${doctor.role}. ${doctor.bio.slice(0,2).join(' · ')}. 전체 약력과 진료 분야를 확인하세요.`:descriptions[path]||title)
 return snippet(text,155)
}
// Region/locality are read from the published street address itself. Postal code and coordinates: Naver Place values only (branchPostal, branchGeo).
const addressParts=(a:string)=>{const m=/^(서울특별시)\s+(\S+구)\s/.exec(a);return m?{addressRegion:m[1],addressLocality:m[2]}:{}}
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
// services=true(홈): 진료 분야 묶음별 진료명 목록(화면 메뉴와 같은 이름·주소)을 hasOfferCatalog 로 덧붙인다. 다른 페이지는 medicalSpecialty 만.
export function clinicSchemas(c:Content,origin:string,services=false){
 const org=origin+'/#organization'
 return [
  {'@context':'https://schema.org','@type':'MedicalOrganization','@id':org,name:'더굿모닝치과의원',legalName:'더굿모닝치과의원',alternateName:['더굿모닝치과','더굿모닝치과의원 청량리','THE GOOD MORNING DENTAL'],taxID:'204-96-61655',foundingDate:'1990',url:origin+'/',logo:origin+'/static/images/logo-mark.png',sameAs:c.channels.filter(x=>x.enabled).map(x=>x.url),location:c.branches.map(b=>({'@id':origin+'/#'+b.id}))},
  ...c.branches.map(b=>({'@context':'https://schema.org','@type':['Dentist','LocalBusiness'],'@id':origin+'/#'+b.id,name:'더굿모닝치과의원',alternateName:[b.name,'더굿모닝치과의원 청량리'],url:origin+'/directions',telephone:b.phone,image:origin+'/static/images/hero.webp',parentOrganization:{'@id':org},address:{'@type':'PostalAddress',streetAddress:b.address,...addressParts(b.address),...(branchPostal[b.id]&&b.address.includes(branchPostal[b.id].match)?{postalCode:branchPostal[b.id].postalCode}:{}),addressCountry:'KR'},medicalSpecialty:'https://schema.org/Dentistry',...(services&&c.treatments.length?{hasOfferCatalog:{'@type':'OfferCatalog',name:'진료 안내',url:origin+'/treatments',itemListElement:treatmentGroups.map((g,n)=>({'@type':'OfferCatalog',name:g,itemListElement:c.treatments.filter(t=>t.group===n).map(t=>({'@type':'Offer',itemOffered:{'@type':'Service',name:t.name,url:origin+'/treatments/'+t.slug}}))})).filter(g=>g.itemListElement.length)}}:{}),...(branchGeo[b.id]?{geo:{'@type':'GeoCoordinates',...branchGeo[b.id]}}:{}),hasMap:branchPlaceUrl(b),sameAs:[branchPlaceUrl(b),b.booking,b.kakao,...c.channels.filter(x=>x.enabled&&x.branch===b.id).map(x=>x.url)].filter(Boolean),openingHoursSpecification:b.schedule.flatMap((s,i)=>s.split(',').filter(Boolean).map(period=>{const [opens,closes]=period.split('-');return {'@type':'OpeningHoursSpecification',dayOfWeek:'https://schema.org/'+days[i],opens,closes}})),...(b.exceptions.length?{specialOpeningHoursSpecification:b.exceptions.flatMap(e=>(e.hours||'00:00-00:00').split(',').map(period=>{const [opens,closes]=period.split('-');return {'@type':'OpeningHoursSpecification',validFrom:e.date,validThrough:e.date,opens,closes}}))}:{})})),
  {'@context':'https://schema.org','@type':'WebSite','@id':origin+'/#website',name:'더굿모닝치과',alternateName:['더굿모닝치과의원','THE GOOD MORNING DENTAL'],url:origin+'/',inLanguage:'ko-KR',publisher:{'@id':org}}
 ]
}
// Home summary read aloud by assistants: the visible hero heading and its lead paragraph.
export const HOME_SPEAKABLE=['#hero-section h1','#hero-section .hero-copy > p']
// Fee table date: only the '적용일' printed on the public /pricing panel (verified record with a real date).
export const feeEffectiveDate=(c:Content)=>c.operations.filter(o=>o.category==='pricing'&&o.verified&&/^\d{4}-\d{2}-\d{2}$/.test(o.effectiveDate||'')).map(o=>o.effectiveDate).sort().pop()||''
export function pageSchemas(c:Content,origin:string,path:string,title:string,description:string,extra:object[]){
 const url=origin+path,topic=topicByPath(path.split('?')[0]),medical=path.startsWith('/treatments/')||!!topic,doctorPath=c.doctors.some(d=>path==='/doctors/'+d.slug),feeDate=feeEffectiveDate(c)
 return [...clinicSchemas(c,origin,path==='/'),{'@context':'https://schema.org','@type':medical?'MedicalWebPage':'WebPage','@id':url+'#webpage',url,name:title,description,inLanguage:'ko-KR',isPartOf:{'@id':origin+'/#website'},publisher:{'@id':origin+'/#organization'},...(medical?{about:{'@type':'MedicalProcedure',name:c.treatments.find(t=>path.endsWith('/'+t.slug))?.name}}:{}),...(path==='/'?{speakable:{'@type':'SpeakableSpecification',cssSelector:HOME_SPEAKABLE}}:{}),...(doctorPath?{mainEntity:{'@id':url+'#physician'}}:{}),...(path==='/pricing'&&feeDate?{dateModified:feeDate,lastReviewed:feeDate}:{}),...(path.startsWith('/area/')?{about:{'@id':origin+'/#'+(c.branches[0]?.id||'cheongnyangni')},mainEntity:{'@id':origin+'/#'+(c.branches[0]?.id||'cheongnyangni')}}:{}),...(topic?{image:{'@type':'ImageObject',url:origin+topic.image.og,width:OG_SIZE.width,height:OG_SIZE.height,caption:topic.image.alt},primaryImageOfPage:{'@type':'ImageObject',url:origin+topic.image.og},dateModified:topic.updated,specialty:'https://schema.org/Dentistry',relatedLink:topic.treatments.map(s=>origin+'/treatments/'+s)}:{})},
 {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:breadcrumbs(path.split('?')[0],title).map((b,i,a)=>({'@type':'ListItem',position:i+1,name:b.name,item:i===a.length-1?url:origin+b.path}))},...extra]
}
// Fee rows quoted in the footer summary and llms.txt: the same six published items, in table order.
export const FEE_HIGHLIGHTS=['레진 코어','인레이 · Gold','크라운 · 지르코니아 (구치)','임플란트 · 보증 4년','비보험 부분틀니','미백']
const weekdays=['일','월','화','수','목','금','토']
// One line per distinct timetable, Monday first: "월·화·목·금 09:30–18:30 (점심 13:00–14:30)".
function hoursLine(schedule:string[]){
 const text=(s:string)=>{const p=s.split(',').filter(Boolean);if(!p.length)return '휴진';const open=p[0].split('-')[0],close=p[p.length-1].split('-')[1],breaks=p.slice(1).map((x,i)=>p[i].split('-')[1]+'–'+x.split('-')[0]);return open+'–'+close+(breaks.length?' (점심 '+breaks.join(', ')+')':'')}
 const order=[1,2,3,4,5,6,0],seen:string[]=[];for(const i of order){const t=text(schedule[i]||'');if(!seen.includes(t))seen.push(t)}
 return seen.map(t=>order.filter(i=>text(schedule[i]||'')===t).map(i=>weekdays[i]).join('·')+' '+t).join(' / ')
}
// Standard fact block at the top of llms.txt / llms-full.txt. Every value comes from published content (CMS or source data).
export function clinicFacts(c:Content,origin:string){
 const b=c.branches[0],groups=[...new Set(c.treatments.map(t=>t.group))].sort().map(g=>treatmentGroups[g]).filter(Boolean)
 const fees=c.feePageEnabled?c.operations.filter(o=>o.category==='pricing'&&o.verified).flatMap(o=>o.items).filter(i=>FEE_HIGHLIGHTS.includes(i.name)):[],feeDate=feeEffectiveDate(c)
 const closed=b?b.schedule.map((s,i)=>s?'':weekdays[i]).filter(Boolean):[]
 return ['## 병원 정보','- 이름: 더굿모닝치과의원 (표시명 더굿모닝치과 · THE GOOD MORNING DENTAL)',
  groups.length?'- 진료 분야: 치과 — '+groups.join(', '):'',
  ...(b?[`- 주소: ${b.address} / 가까운 역·출구: ${b.station}`,`- 전화: ${b.phone}`,`- 진료 시간: ${hoursLine(b.schedule)}${closed.length?' / 휴진: '+closed.join('·')+'요일':''}${b.note?' · '+plain(b.note):''}`,...b.exceptions.map(e=>`- 진료 일정 변경: ${e.date} ${e.hours||'휴진'}${e.note?' ('+plain(e.note)+')':''}`)]:[]),
  c.doctors.length?'- 의료진: '+c.doctors.map(d=>`${d.name} 원장(${d.role})`).join(', '):'',
  `- 예약: ${origin}/reservation${b?.booking?' · 네이버 예약 '+b.booking:''}${b?.kakao?' · 카카오톡 상담 '+b.kakao:''}`,
  `- 진료 안내: ${origin}/treatments${c.feePageEnabled?` / 비용 안내: ${origin}/pricing`:''} / 의료진: ${origin}/doctors / 지역 안내(허브): ${origin}${hubs[0]?'/area/'+hubs[0].slug:'/directions'} / 자주 묻는 질문: ${origin}/faq`,
  ...(fees.length?[`- 주요 비급여 진료비 (병원 제공 수가표${feeDate?' · 적용일 '+feeDate:''}, 치료 범위와 추가 항목에 따라 총비용은 달라질 수 있음):`,...fees.map(f=>`  - ${f.name}: ${f.amount}${f.unit?' / '+f.unit:''}${f.note?' ('+plain(f.note)+')':''}`)]:[])
 ].filter(Boolean).join('\n')
}
export function llmIndex(c:Content,origin:string,preview:boolean){
 return `# 더굿모닝치과\n\n> 환자의 불편함을 한 번 더 듣는 치과. 1990년부터 이어온 진료의 마음.\n\n${clinicFacts(c,origin)}\n\n${preview?'제작 미리보기이며 검색 색인 대상이 아닙니다.\n\n':''}의료정보는 개인의 진단을 대신하지 않습니다. 상담·검사 후 치료 적합성과 비용을 안내합니다.\n\n## 공식 안내\n`+
 Object.entries(labels).filter(([p])=>!['/','/privacy','/terms','/cases','/careers'].includes(p)).map(([p,n])=>`- [${n}](${origin+p})`).join('\n')+'\n\n## 병원 위치\n'+c.branches.map(b=>`- [${b.name}](${origin}/directions): ${b.address} · ${b.phone} · ${b.station}`).join('\n')+'\n\n## 진료별 설명·과정·FAQ\n'+c.treatments.map(t=>`- [${t.name}](${origin}/treatments/${t.slug}): ${plain(t.description)}`).join('\n')+'\n\n## 의료진 제공 프로필\n'+c.doctors.map(d=>`- [${d.name} 원장](${origin}/doctors/${d.slug}): ${d.role}`).join('\n')+'\n\n## 공식 외부 채널\n'+c.channels.filter(x=>x.enabled).map(x=>`- [${x.title}](${x.url})`).join('\n')+'\n'
}

// Doctor pages: Person + Physician with credentials stated in the published profile only.
const alumni:Record<string,string[]>={'kang-dowook':['경희대학교 치과대학'],'lee-sanghoon':['서울대학교 치과대학'],'kang-jongseung':['경희대학교 의료경영대학원'],'lee-kyungyeon':['뉴욕대학교 치의학대학원','뉴욕주립대학교 빙엄턴'],'shin-hyunsook':['연세대학교','뉴욕대학교 치과대학원']}
// Memberships are read from the published profile lines themselves ("… 정회원", "… 회원", "… member").
const memberships=(bio:string[])=>[...new Set(bio.map(line=>/^(.+?)\s+(?:정회원|회원|member)(?=\s|,|$)/i.exec(plain(line))?.[1]).filter((x):x is string=>!!x))]
// brief=true: the fields printed on a doctor card (list page); the full profile lives on the doctor's own page.
export function physicianSchema(d:Content['doctors'][number],origin:string,brief=false){
 const specialties=[...d.role.matchAll(/([가-힣]+과)(?= · | 전문의|$)/g)].map(m=>m[1]).filter(x=>/전문의/.test(d.role)),member=brief?[]:memberships(d.bio)
 return {'@context':'https://schema.org','@type':['Person','Physician'],'@id':origin+'/doctors/'+d.slug+'#physician',url:origin+'/doctors/'+d.slug,name:d.name,jobTitle:d.role,image:origin+(d.image.startsWith('/media/')?d.image:'/static/images/'+d.image+'.webp'),medicalSpecialty:['https://schema.org/Dentistry',...specialties],worksFor:{'@id':origin+'/#organization'},...(brief?{}:{...(specialties.length?{hasCredential:specialties.map(name=>({'@type':'EducationalOccupationalCredential',credentialCategory:'전문의',name:name+' 전문의',recognizedBy:{'@type':'Organization',name:'보건복지부'}}))}:{}),...(alumni[d.slug]?{alumniOf:alumni[d.slug].map(name=>({'@type':'CollegeOrUniversity',name}))}:{}),...(member.length?{memberOf:member.map(name=>({'@type':'Organization',name}))}:{})})}
}
// Sitemap lastmod: the date each page's content last changed in source (git history), never request time.
// Update the matching entry when page content changes. Treatments/doctors default to data.ts history.
export const contentDates:Record<string,string>={default:'2026-10-11','/':'2026-10-12','/mission':'2026-10-12','/privacy':'2026-10-13','/reservation':'2026-10-13','/blog':'2026-10-12','/encyclopedia':'2026-09-30','/doctors/kang-dowook':'2026-10-12','/doctors/kang-jongseung':'2026-10-12','/treatments/sedation':'2026-10-12','/treatments/implant-sedation':'2026-10-12','/treatments/sedation-disabled':'2026-10-12','/treatments/sedation-systemic':'2026-10-12','/treatments/implant-disabled':'2026-10-12','/treatments/implant-systemic':'2026-10-12','/treatments/implant-front':'2026-10-12','/treatments/prosthesis':'2026-10-12','/treatments/gum-contouring':'2026-10-12','/treatments/laminate':'2026-10-12','/treatments/sinus-lift':'2026-10-12',...Object.fromEntries(hubs.map(h=>['/area/'+h.slug,h.updated])),...Object.fromEntries(topics.map(t=>[topicPath(t),t.updated]))}
export const contentDate=(path:string)=>contentDates[path]||contentDates.default
