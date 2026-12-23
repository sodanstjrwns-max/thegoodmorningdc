import * as source from './data'
import {readWithRetry as readQuery} from './reliability'
import {markdown,imagePath} from './markdown'
import {treatmentMedia} from './case-media-data'
import {doctorFocusDefault,type DoctorFocus} from './director'

export const nativeSections = ['hero-section','care-priorities','director-story','opening-films','sedation-story','inclusive-care','trust','philosophy','question-story','why-goodmorning','treatments','preservation-assembly','revision-story','physician-deck','clinic-space-story','language-reveal','journal','visit-story','visit','implant-scroll-story','patient-reviews','cheongnyangni-guide']
export const officialSource = 'https://thegoodmorningdental.com/'
// Official-site links, kept separate from clinic-owned player videos and RSS feeds.
// HTTPS GET follows to the same Talk account; no chat message is sent by this site.
export const officialTalkUrl = 'https://talk.naver.com/w4s3ry?frm=mnmb&frm=nmb_detail'
export const broadcastLinks = [
 {id:'EIBOfm2xcOM',publisher:'한국경제TV',title:'틀니를 오래 사용한 경우의 임플란트 · 기존 임플란트 문제 상담',description:'강도욱 원장이 출연한 건강 상담 방송입니다. 한국경제TV 공식 YouTube 채널의 원본 영상으로 연결됩니다.'},
 {id:'MPPSAHAajHc',publisher:'의학채널 비온뒤',title:'[치과] 무엇이든 물어보세요 / 굿모닝치과 강도욱',description:'강도욱 원장이 출연한 치과 질문·답변 영상입니다. 의학채널 비온뒤 공식 YouTube 채널의 원본 영상으로 연결됩니다.'}
]
// Single public clinic: Kang Do-wook, booking 1019716 / place 19524548.
export function branchPlaceUrl(b:{id:string;address:string}){const id:Record<string,string>={cheongnyangni:'19524548'};return id[b.id]?'https://map.naver.com/p/entry/place/'+id[b.id]:'https://map.naver.com/p/search/'+encodeURIComponent('더굿모닝치과 '+b.address)}
// 병원 좌표 — 네이버 플레이스 기준(2026-11-10 확인). 구조화 데이터 geo 에만 쓴다(관리자 지점 편집값과 무관한 고정값).
export const branchGeo:Record<string,{latitude:number;longitude:number}>={cheongnyangni:{latitude:37.5784193,longitude:127.0370443}}
// 병원 우편번호 — 네이버 플레이스 주소 펼침(도로명 '서울 동대문구 왕산로 123 2층', 우편번호 02570, 2026-12-09 확인). 구조화 데이터 주소에만 쓰고, 주소가 그 도로명일 때만 붙인다.
export const branchPostal:Record<string,{match:string;postalCode:string}>={cheongnyangni:{match:'왕산로 123',postalCode:'02570'}}
export const initialChannels = [
 {key:'blog-cheongnyangni',title:'공식 네이버 블로그',branch:'cheongnyangni',type:'naver',url:'https://blog.naver.com/thegoodmorningdent',feedId:'thegoodmorningdent',source:officialSource,enabled:true},
 {key:'youtube',title:'더굿모닝치과 YouTube',branch:'all',type:'youtube',url:'https://www.youtube.com/channel/UCYLjg7-qpfI4ev-QkfpubFQ',feedId:'UCYLjg7-qpfI4ev-QkfpubFQ',source:officialSource,enabled:true},
 {key:'column',title:'강도욱 원장 칼럼',branch:'cheongnyangni',type:'column',url:'https://thegoodmorningdc.kr/blog/',feedId:'',source:officialSource,enabled:true},
 // Profile name/location and indexed clinician posts match Cheongnyangni.
 // External link only: no Instagram scraping, embedded feed or inferred branch account.
 {key:'instagram-cheongnyangni',title:'더굿모닝치과 인스타그램',branch:'cheongnyangni',type:'instagram',url:'https://www.instagram.com/_thegoodmorning/',feedId:'',source:'https://www.instagram.com/_thegoodmorning/',enabled:true}
]
const schedules = [
 ['10:00-14:00','09:30-13:00,14:30-18:30','09:30-13:00,14:30-18:30','09:30-13:00,15:30-18:30','09:30-13:00,14:30-18:30','09:30-13:00,14:30-18:30','09:30-14:00'],
]
export const baseBranches = source.branches.map((b,i)=>({...b,booking:'https://booking.naver.com/booking/13/bizes/'+'1019716',kakao:'https://pf.kakao.com/'+'_npxibG',parking:'주차 위치와 지원 조건은 예약 시 병원에 확인해 주세요.',accessibility:'휠체어 이동·엘리베이터·진료실 진입 가능 여부를 내원 전에 병원에 확인해 주세요.',schedule:schedules[i],exceptions:[] as {date:string;hours:string;note:string}[]}))
export const baseDoctors = source.doctors.map((d,i)=>({...d,copySource:i===0?'원장 제공 원문':'진료 분야를 설명하는 홈페이지 소개 문구 · 원장 직접 인용 아님',doubleBoard:i<2,schedule:'진료 요일은 예약 시 확인해 주세요.'}))
// 2026-12-21 원장 PDF 요청: 진료 페이지의 치료 전후 사례 카드·관련 영상·글 사진 묶음, 의료진 페이지의 소개 영상·설명 영상·글 묶음을
// 관리자에서 편집한다. 저장값에 칸이 없으면(undefined) 지금 코드 기본값(case-media-data·고정 영상 목록)을 그대로 쓰고,
// 빈 목록([])이면 원장이 전부 지운 것으로 본다. 그래서 아무것도 바꾸지 않으면 공개 화면은 이전과 같다.
export type CaseLink={url:string;title:string;date:string;image:string}
export type VideoLink={youtube:string;title:string}
export type TreatmentBlock={place:string;title:string;body:string;image:string;imageAlt:string}
export type DoctorVideo={youtube:string;title:string;category:string}
export type DoctorBlock={title:string;body:string;image:string;imageAlt:string}
export type IntroVideo={title:string;youtube:string;file:string;poster:string}
// 2026-12-21 원장 PDF 4(c) 후속: 의료진 상세 페이지에서 코드에 고정돼 있던 글(약력 제목·집중 진료·진료 철학·방송 출연·설명 영상 제목)과
// 아래 구역 순서. 칸이 없으면 아래 기본값(지금 화면 그대로), 빈 목록이면 원장이 지운 것.
export type DoctorProfileText={bioTitle:string;areasTitle:string;note:string}
export type DoctorApproachText={eyebrow:string;title:string;lead:string;quote:string;quoteSource:string;note:string;stepsTitle:string;riskTitle:string;questionsTitle:string;questions:string[];columnsTitle:string;closing:string}
export type DoctorBroadcast={eyebrow:string;title:string;lead:string;items:{publisher:string;title:string;description:string;youtube:string}[];note:string}
export type {DoctorFocus}
export const doctorSections=['introVideo','blocks','focus','approach','videos','broadcast']
export const doctorTextLimits={paragraphs:20,groups:8,items:30,links:10,questions:10,broadcast:20}
export const doctorProfileDefault=():DoctorProfileText=>({bioTitle:'학력 · 경력',areasTitle:'관련 진료 분야',note:'제공받은 전체 프로필을 바탕으로 구성했습니다.'})
export const doctorApproachDefault=(slug:string):DoctorApproachText=>({eyebrow:'UNDERSTAND BEFORE YOU DECIDE',title:'약력 다음에는,\n진료를 이해하는 이야기.',lead:'관련 진료의 확인 과정과 한계를 먼저 살펴보고, 상담에서 질문해 보세요.',
 quote:slug==='kang-dowook'?'어디가 어떻게 불편하신지 끝까지 듣는 것에서 진료가 시작됩니다.':'',quoteSource:slug==='kang-dowook'?'강도욱 원장 · 병원 제공 사전 설문, 병원 철학 항목':'',
 note:'아래 내용은 제공 프로필에 연결된 병원 진료 안내입니다. 개별 의료진의 인터뷰나 환자별 확정 치료 계획이 아닙니다. 실제 담당 의료진·일정은 예약 시 확인해 주세요.',
 stepsTitle:'먼저 확인하는 과정',riskTitle:'선택 전에 함께 확인할 한계',questionsTitle:'상담에서 물어보세요',questions:['어떤 확인 결과를 근거로 치료 방법을 선택하나요?','다른 방법과 비교할 점이나 추가 진료·의뢰가 필요한 경우가 있나요?'],
 columnsTitle:'이 의료진의 공개 칼럼',closing:'의료진 고유의 진료 기준이나 직접 발언은 확인된 자료가 있을 때만 별도로 소개합니다.'})
export const doctorBroadcastDefault=(slug:string):DoctorBroadcast=>slug==='kang-dowook'?{eyebrow:'IN CONVERSATION / MEDIA',title:'방송에서 만나는 강도욱 원장',lead:'공식 채널에 공개된 출연 영상입니다. 선택하면 새 창에서 YouTube 원본이 열립니다.',
 items:broadcastLinks.map(v=>({publisher:v.publisher,title:v.title,description:v.description,youtube:'https://www.youtube.com/watch?v='+v.id})),note:'영상은 일반적인 의료정보입니다. 개인별 진단·치료 계획은 진료 후 결정되며, 방송 출연이 치료 결과를 보장하지 않습니다.'}:{eyebrow:'',title:'',lead:'',items:[],note:''}
export const doctorVideosTitleDefault='병원 제공 원장 설명 영상'
export const blockPlaces=['explanation','process','faq']
export const mediaLimits={cases:60,videos:30,blocks:20,title:200,body:6000,alt:300}
// 「병원 제공 원장 설명 영상」 기본 목록(원장이 편집하기 전). 순서는 설명 영상(video) 순서를 따른다.
export const doctorExplainerIds:Record<string,string[]>={'kang-dowook':['59WYhK9pWe0','xW7k824_a_o','DQdEDnEaN4c','Ljh4gLCFs6Y']}
const legacyCaseImages=new Set(Object.values(treatmentMedia).flatMap(m=>m.cases.map(c=>c.img)))
export const mediaImagePattern=/^\/media\/[a-f0-9-]+\.(?:png|jpg|webp)$/
export const mediaVideoPattern=/^\/media\/video\/[a-f0-9-]+\.mp4$/
export const caseImageSrc=(image:string)=>image.startsWith('/media/')?image:'/static/images/cases/'+image+'.webp'
const youtubeHosts=['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtube-nocookie.com','youtube-nocookie.com']
// 일반(watch?v=)·쇼츠(/shorts/)·youtu.be·embed·live 주소 또는 11자리 ID → 영상 ID. 그 밖은 null.
export function youtubeId(input:unknown):string|null{
 const raw=typeof input==='string'?input.trim():'';if(/^[\w-]{11}$/.test(raw))return raw
 let u:URL;try{u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)}catch{return null}
 if(!['https:','http:'].includes(u.protocol)||u.username||u.password||!youtubeHosts.includes(u.hostname.toLowerCase()))return null
 const id=u.hostname.toLowerCase()==='youtu.be'?u.pathname.slice(1).split('/')[0]:u.pathname==='/watch'?u.searchParams.get('v')||'':(/^\/(?:shorts|embed|live|v)\/([^/]+)/.exec(u.pathname)||[])[1]||''
 return /^[\w-]{11}$/.test(id)?id:null
}
export const youtubeWatch=(id:string)=>'https://www.youtube.com/watch?v='+id
// 인블로그 글 주소 → https://thegoodmorningdc.kr/blog/… (원래 주소 tgm-dental.inblog.io·www 도 바꿔 준다). 아니면 ''.
export function inblogUrl(input:unknown):string{
 const raw=typeof input==='string'?input.trim():'';let u:URL;try{u=new URL(raw)}catch{return ''}
 if(u.username||u.password||u.port||!['https:','http:'].includes(u.protocol))return ''
 const host=u.hostname.toLowerCase(),path=host==='tgm-dental.inblog.io'?'/blog'+(u.pathname==='/'?'':u.pathname):u.pathname
 if(!['thegoodmorningdc.kr','www.thegoodmorningdc.kr','tgm-dental.inblog.io'].includes(host)||!/^\/blog\/[^/?#\s]+/.test(path))return ''
 return 'https://thegoodmorningdc.kr'+path
}
export const emptyIntroVideo=():IntroVideo=>({title:'',youtube:'',file:'',poster:''})
const cleanText=(x:unknown)=>typeof x==='string'?x.trim():x
export function withTreatmentExtras<T extends {slug:string}>(t:T):T&{cases:CaseLink[];videos:VideoLink[];blocks:TreatmentBlock[]}{
 const m=treatmentMedia[t.slug],x=t as any
 return {...t,
  cases:Array.isArray(x.cases)?x.cases:(m?.cases||[]).map(c=>({url:c.url,title:c.title,date:c.date,image:c.img})),
  videos:Array.isArray(x.videos)?x.videos:(m?.videos||[]).map(v=>({youtube:youtubeWatch(v.id),title:v.title})),
  blocks:Array.isArray(x.blocks)?x.blocks:[]}
}
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
// 저장된 묶음 칸은 기본값 위에 덮는다(빠진 칸만 기본값, 빈 목록은 그대로 빈 목록).
const over=<V extends object>(base:V,saved:unknown):V=>plain(saved)?{...base,...saved} as V:base
export function withDoctorExtras<T extends {slug:string}>(d:T,videos:{id:string;title:string;category:string}[]):T&{introVideo:IntroVideo;videos:DoctorVideo[];blocks:DoctorBlock[];profile:DoctorProfileText;layout:string[];focus:DoctorFocus;approach:DoctorApproachText;videosTitle:string;broadcast:DoctorBroadcast}{
 const x=d as any,ids=doctorExplainerIds[d.slug]||[]
 return {...d,
  profile:over(doctorProfileDefault(),x.profile),layout:Array.isArray(x.layout)?x.layout:[...doctorSections],
  focus:over(doctorFocusDefault(d.slug),x.focus),approach:over(doctorApproachDefault(d.slug),x.approach),
  videosTitle:typeof x.videosTitle==='string'?x.videosTitle:doctorVideosTitleDefault,broadcast:over(doctorBroadcastDefault(d.slug),x.broadcast),
  introVideo:x.introVideo&&typeof x.introVideo==='object'&&!Array.isArray(x.introVideo)?x.introVideo:emptyIntroVideo(),
  videos:Array.isArray(x.videos)?x.videos:videos.filter(v=>ids.includes(v.id)).map(v=>({youtube:youtubeWatch(v.id),title:v.title,category:v.category})),
  blocks:Array.isArray(x.blocks)?x.blocks:[]}
}
// 연결 키 목록(관련 진료·관련 진료 분야)의 빈 칸은 버린다. 편집기에서 「추가」만 누르고 비워 두면 ""가 남아
// 미리보기·공개 때 「관련 진료가 아직 공개되지 않았습니다」로 막혔다(2026-12-23 수면임플란트).
const slugList=(a:unknown)=>Array.isArray(a)?a.map(s=>typeof s==='string'?s.trim():s).filter(s=>s!==''):a
// 편집기·저장·미리보기용: 빠진 칸을 채우고, 붙여 넣은 주소를 표준 모양으로 바꾼다(검증은 validate).
export function normalizeEntry(kind:string,value:any,videos?:{id:string;title:string;category:string}[]){
 if(!value||typeof value!=='object'||Array.isArray(value))return value
 if(kind==='treatment'){
  const v=withTreatmentExtras(value)
  return {...v,related:slugList(v.related),cases:Array.isArray(v.cases)?v.cases.map((c:any)=>c&&typeof c==='object'&&!Array.isArray(c)?{...c,url:inblogUrl(c.url)||cleanText(c.url),title:cleanText(c.title),date:cleanText(c.date),image:cleanText(c.image)}:c):v.cases,
   videos:Array.isArray(v.videos)?v.videos.map((x:any)=>x&&typeof x==='object'&&!Array.isArray(x)?{...x,youtube:cleanText(x.youtube),title:cleanText(x.title)}:x):v.videos}
 }
 if(kind==='doctor'){
  const v=withDoctorExtras(value,videos||[...defaults.video].sort((a,b)=>a.order-b.order))
  return {...v,areas:slugList(v.areas),videos:Array.isArray(v.videos)?v.videos.map((x:any)=>x&&typeof x==='object'&&!Array.isArray(x)?{...x,youtube:cleanText(x.youtube),title:cleanText(x.title)}:x):v.videos,
   introVideo:v.introVideo&&typeof v.introVideo==='object'&&!Array.isArray(v.introVideo)?{...v.introVideo,youtube:cleanText(v.introVideo.youtube)}:v.introVideo,
   broadcast:plain(v.broadcast)&&Array.isArray(v.broadcast.items)?{...v.broadcast,items:v.broadcast.items.map((x:any)=>plain(x)?{...x,youtube:cleanText(x.youtube)}:x)}:v.broadcast}
 }
 return normalizeEditorial(kind,value)
}
export const defaults = {
 treatment:source.treatments,
 doctor:baseDoctors,
 video:source.videos.map((v,i)=>({...v,key:v.id,order:i})),
 faq:source.generalFaq.map(([question,answer],i)=>({key:'general-'+(i+1),question,answer,order:i})),
 section:[...nativeSections.slice(0,-3).map((key,order)=>({key,title:key,body:'',enabled:true,order})),{key:'cheongnyangni-guide',title:'cheongnyangni-guide',body:'',enabled:true,order:1.7},{key:'implant-scroll-story',title:'implant-scroll-story',body:'',enabled:true,order:1.5},{key:'patient-reviews',title:'patient-reviews',body:'',enabled:true,order:17.5}],
 branch:baseBranches,
 channel:initialChannels,
 site:[{key:'mission',story:source.missionStory,promises:source.missionPromises}],
 column:[] as Column[],
 showcase:[] as Showcase[],
 vacancy:[] as Vacancy[],
 operation:[] as Operation[]
}
export type Editorial={featured:boolean;summary:string;seoTitle:string;seoDescription:string;author:string;coverImage:string;coverAlt:string;faq:[string,string][];references:{label:string;url:string}[];publishedAt:string;modifiedAt:string}
export type Column=Editorial&{key:string;category:string;title:string;treatment:string;body:string;medicalReviewed:boolean;reviewedOn:string}
export type Showcase=Partial<Editorial>&{beforeAlt?:string;afterAlt?:string;duration?:string;visits?:string;key:string;category:string;title:string;treatment:string;body:string;beforeImage:string;afterImage:string;beforeDate:string;afterDate:string;caption:string;risks:string;consentConfirmed:boolean;consentRef:string;anonymized:boolean;medicalReviewed:boolean;reviewer:string;reviewedOn:string;sourceUrl:string}
export type Vacancy={key:string;title:string;branch:string;role:string;employmentType:string;schedule:string;salary:string;qualifications:string;benefits:string;body:string;deadline:string;accepting:boolean;verified:boolean;source:string}
export type Operation = {key:string;category:string;branch:string;title:string;body:string;source:string;verified:boolean;effectiveDate:string;items:{name:string;amount:string;unit:string;note:string;hidden?:boolean}[]}
export type Kind = keyof typeof defaults
export const kinds=Object.keys(defaults) as Kind[]
export const keyOf=(kind:Kind,value:any)=>kind==='treatment'||kind==='doctor'?value.slug:kind==='branch'?value.id:value.key
export const baseline=(kind:Kind,key:string)=>(defaults[kind] as any[]).find(x=>keyOf(kind,x)===key)
const caseFields={beforeAlt:'',afterAlt:'',duration:'',visits:''}
const editorialFields={featured:false,summary:'',seoTitle:'',seoDescription:'',author:'',coverImage:'',coverAlt:'',faq:[],references:[],publishedAt:'',modifiedAt:''}
export const normalizeEditorial=(kind:string,value:any)=>['column','showcase'].includes(kind)?{...editorialFields,...(kind==='showcase'?caseFields:{}),...value}:value
export const templates:Record<Kind,any>={
 treatment:{slug:'',name:'',group:0,tag:'',description:'',symptoms:[''],details:[''],steps:[''],risk:'',doctor:'kang-dowook',faq:[['','']],sections:[{title:'',paragraphs:['']}],strengths:[''],related:[''],sourceLines:'',cases:[],videos:[],blocks:[]},
 doctor:{slug:'',name:'',role:'',image:'portrait-0',label:'MEDICAL TEAM',text:'',bio:[''],areas:[''],copySource:'홈페이지 소개 문구 · 원장 직접 인용 아님',doubleBoard:false,schedule:'진료 요일 확인 필요',profile:doctorProfileDefault(),layout:[...doctorSections],introVideo:{title:'',youtube:'',file:'',poster:''},blocks:[],focus:doctorFocusDefault(''),approach:doctorApproachDefault(''),videosTitle:doctorVideosTitleDefault,videos:[],broadcast:doctorBroadcastDefault('')},
 video:{key:'',id:'',title:'',category:'',image:'',order:10},
 faq:{key:'',question:'',answer:'',order:10},
 section:{key:'',title:'',body:'',enabled:true,order:10},
 branch:baseBranches[0],channel:initialChannels[0],site:defaults.site[0],
 column:{...editorialFields,key:'',category:'general',title:'',treatment:'',body:'',medicalReviewed:false,reviewedOn:''},
 showcase:{...editorialFields,...caseFields,key:'',category:'case',title:'',treatment:'',body:'',beforeImage:'',afterImage:'',beforeDate:'',afterDate:'',caption:'',risks:'치료 결과와 회복 기간은 개인에 따라 다릅니다.',consentConfirmed:false,consentRef:'',anonymized:false,medicalReviewed:false,reviewer:'',reviewedOn:'',sourceUrl:''},
 vacancy:{key:'',title:'',branch:'cheongnyangni',role:'',employmentType:'',schedule:'',salary:'',qualifications:'',benefits:'',body:'',deadline:'',accepting:false,verified:false,source:''},
 operation:{key:'',category:'parking',branch:'cheongnyangni',title:'',body:'',source:'',verified:false,effectiveDate:'',items:[{name:'',amount:'',unit:'',note:'',hidden:false}]}
}
// Explicit shape descriptions also drive the form editor. No HTML or executable config.
export type Shape = 'text'|'number'|'boolean'|{[key:string]:Shape}|[Shape]
const T:Shape='text', N:Shape='number', B:Shape='boolean'
const editorialShape={featured:B,summary:T,seoTitle:T,seoDescription:T,author:T,coverImage:T,coverAlt:T,faq:[[T]] as Shape,references:[{label:T,url:T}] as Shape,publishedAt:T,modifiedAt:T}
export const shapes:Record<Kind,Shape>={
 treatment:{slug:T,name:T,group:N,tag:T,description:T,symptoms:[T],details:[T],steps:[T],risk:T,doctor:T,faq:[[T]],sections:[{title:T,paragraphs:[T]}],strengths:[T],related:[T],sourceLines:T,cases:[{url:T,title:T,date:T,image:T}],videos:[{youtube:T,title:T}],blocks:[{place:T,title:T,body:T,image:T,imageAlt:T}]},
 doctor:{slug:T,name:T,role:T,image:T,label:T,text:T,bio:[T],areas:[T],copySource:T,doubleBoard:B,schedule:T,profile:{bioTitle:T,areasTitle:T,note:T},layout:[T],introVideo:{title:T,youtube:T,file:T,poster:T},blocks:[{title:T,body:T,image:T,imageAlt:T}],
  focus:{eyebrow:T,title:T,paragraphs:[T],groups:[{title:T,items:[{text:T,link:T}]}],note:T,links:[{text:T,link:T}]},
  approach:{eyebrow:T,title:T,lead:T,quote:T,quoteSource:T,note:T,stepsTitle:T,riskTitle:T,questionsTitle:T,questions:[T],columnsTitle:T,closing:T},
  videosTitle:T,videos:[{youtube:T,title:T,category:T}],broadcast:{eyebrow:T,title:T,lead:T,items:[{publisher:T,title:T,description:T,youtube:T}],note:T}},
 video:{key:T,id:T,title:T,category:T,image:T,order:N},faq:{key:T,question:T,answer:T,order:N},section:{key:T,title:T,body:T,enabled:B,order:N},
 branch:{id:T,name:T,phone:T,address:T,station:T,hours:[[T]],note:T,booking:T,kakao:T,parking:T,accessibility:T,schedule:[T],exceptions:[{date:T,hours:T,note:T}]},
 channel:{key:T,title:T,branch:T,type:T,url:T,feedId:T,source:T,enabled:B},site:{key:T,story:[T],promises:[{title:T,text:T}]},
 column:{...editorialShape,key:T,category:T,title:T,treatment:T,body:T,medicalReviewed:B,reviewedOn:T},
 showcase:{...editorialShape,beforeAlt:T,afterAlt:T,duration:T,visits:T,key:T,category:T,title:T,treatment:T,body:T,beforeImage:T,afterImage:T,beforeDate:T,afterDate:T,caption:T,risks:T,consentConfirmed:B,consentRef:T,anonymized:B,medicalReviewed:B,reviewer:T,reviewedOn:T,sourceUrl:T},
 vacancy:{key:T,title:T,branch:T,role:T,employmentType:T,schedule:T,salary:T,qualifications:T,benefits:T,body:T,deadline:T,accepting:B,verified:B,source:T},
 operation:{key:T,category:T,branch:T,title:T,body:T,source:T,verified:B,effectiveDate:T,items:[{name:T,amount:T,unit:T,note:T,hidden:B}]}
}
export function safeUrl(value:string,hosts?:string[]){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(!hosts||hosts.includes(u.hostname))}catch{return false}}
const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
function shapeCheck(value:any,shape:Shape,path='본문'):void{
 if(shape==='text'){if(typeof value!=='string'||value.length>40000||/[\u0000-\u0008]/.test(value))throw Error(path+': 텍스트 길이 또는 형식을 확인하세요.');return}
 if(shape==='number'){if(!Number.isInteger(value)||value<0||value>10000)throw Error(path+': 0~10000 정수만 가능합니다.');return}
 if(shape==='boolean'){if(typeof value!=='boolean')throw Error(path+': 선택값을 확인하세요.');return}
 if(Array.isArray(shape)){if(!Array.isArray(value)||value.length>100)throw Error(path+': 목록은 최대 100개입니다.');value.forEach((x,i)=>shapeCheck(x,shape[0],path+'.'+i));return}
 if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).some(k=>!Object.hasOwn(shape,k)))throw Error(path+': 허용되지 않은 필드입니다.')
 for(const [key,s] of Object.entries(shape))shapeCheck(value[key],s,path+'.'+key)
}
// 진료·의료진 페이지의 사례 카드·영상·글 묶음 검증(2026-12-21). 저장 HTML 은 화면에서 esc 로만 넣는다.
function validateMedia(kind:'treatment'|'doctor',v:any){
 const L=mediaLimits,len=(s:string,max:number,label:string)=>{if(s.length>max)throw Error(label+' '+max+'자 이내로 입력하세요.')}
 if(/[-]/.test(JSON.stringify(v)))throw Error('입력할 수 없는 특수 문자가 들어 있습니다. 글을 다시 붙여 넣어 주세요.')
 const block=(b:any,label:string)=>{
  if(!b.title.trim()&&!b.body.trim())throw Error(label+': 제목이나 본문을 입력하세요.')
  len(b.title,L.title,label+' 제목은');len(b.body,L.body,label+' 본문은');len(b.imageAlt,L.alt,label+' 사진 설명은')
  if(b.image&&!mediaImagePattern.test(b.image))throw Error(label+': 사진은 「사진 올리기」로 올린 파일만 쓸 수 있습니다.')
 }
 if(v.videos.length>L.videos)throw Error('영상은 '+L.videos+'개까지 넣을 수 있습니다.')
 v.videos.forEach((x:any,i:number)=>{const label='영상 '+(i+1);if(!youtubeId(x.youtube))throw Error(label+': YouTube 주소(일반·쇼츠·youtu.be)를 확인하세요.');if(!x.title.trim())throw Error(label+': 제목을 입력하세요.');len(x.title,L.title,label+' 제목은');if(x.category!==undefined)len(x.category,40,label+' 분류는')})
 if(v.blocks.length>L.blocks)throw Error('글·사진 묶음은 '+L.blocks+'개까지 넣을 수 있습니다.')
 if(kind==='treatment'){
  if(v.cases.length>L.cases)throw Error('치료 전후 사례 카드는 '+L.cases+'개까지 넣을 수 있습니다.')
  v.cases.forEach((c:any,i:number)=>{const label='사례 카드 '+(i+1)
   if(inblogUrl(c.url)!==c.url)throw Error(label+': 인블로그 글 주소(https://thegoodmorningdc.kr/blog/…)를 넣어 주세요.')
   if(!c.title.trim())throw Error(label+': 카드 제목을 입력하세요.');len(c.title,L.title,label+' 제목은')
   if(!validDate(c.date))throw Error(label+': 날짜는 YYYY-MM-DD 형식입니다.')
   if(!legacyCaseImages.has(c.image)&&!mediaImagePattern.test(c.image))throw Error(label+': 홈페이지용 썸네일 사진을 올려 주세요.')
  })
  v.blocks.forEach((b:any,i:number)=>{if(!blockPlaces.includes(b.place))throw Error('글·사진 묶음 '+(i+1)+': 넣을 위치를 고르세요.');block(b,'글·사진 묶음 '+(i+1))})
 }else{
  const iv=v.introVideo;len(iv.title,L.title,'소개 영상 제목은')
  if(iv.youtube&&!youtubeId(iv.youtube))throw Error('소개 영상: YouTube 주소(일반·쇼츠·youtu.be)를 확인하세요.')
  if(iv.file&&!mediaVideoPattern.test(iv.file))throw Error('소개 영상: 영상 파일은 「영상 파일 올리기」로 올린 것만 쓸 수 있습니다.')
  if(iv.poster&&!mediaImagePattern.test(iv.poster))throw Error('소개 영상: 첫 화면 사진 경로를 확인하세요.')
  if(iv.youtube&&iv.file)throw Error('소개 영상은 YouTube 주소와 영상 파일 중 하나만 넣어 주세요.')
  v.blocks.forEach((b:any,i:number)=>block(b,'글 묶음 '+(i+1)))
  validateDoctorText(v)
 }
}
// 의료진 상세 페이지 고정 문단(2026-12-21 후속): 길이·개수, 홈페이지 안 주소만 링크, 구역 키는 정해진 것만 한 번씩.
const internalLink=/^\/(?!\/)[\w\-/]*$/
function validateDoctorText(v:any){
 const L=doctorTextLimits,len=(s:string,max:number,label:string)=>{if(s.length>max)throw Error(label+' '+max+'자 이내로 입력하세요.')}
 const short=(s:string,label:string)=>len(s,mediaLimits.title,label),long=(s:string,label:string)=>len(s,mediaLimits.body,label)
 const p=v.profile;short(p.bioTitle,'약력 제목은');short(p.areasTitle,'관련 진료 분야 제목은');long(p.note,'프로필 안내 문구는')
 if(v.layout.length>doctorSections.length||v.layout.some((k:string)=>!doctorSections.includes(k))||new Set(v.layout).size!==v.layout.length)throw Error('구역 순서: 구역은 목록에 있는 것만 한 번씩 넣을 수 있습니다.')
 const f=v.focus;short(f.eyebrow,'집중 진료 작은 제목은');short(f.title,'집중 진료 제목은');long(f.note,'집중 진료 안내 문구는')
 if(f.paragraphs.length>L.paragraphs)throw Error('집중 진료 문단은 '+L.paragraphs+'개까지 넣을 수 있습니다.')
 f.paragraphs.forEach((x:string,i:number)=>long(x,'집중 진료 문단 '+(i+1)+'은'))
 if(f.groups.length>L.groups)throw Error('집중 진료 묶음은 '+L.groups+'개까지 넣을 수 있습니다.')
 const linkCheck=(x:any,label:string,need:boolean)=>{short(x.text,label+' 글은');if(!x.text.trim())throw Error(label+': 글을 입력하세요.');if((need||x.link)&&!internalLink.test(x.link))throw Error(label+': 연결 주소는 홈페이지 안 주소(예: /treatments/sedation)만 넣을 수 있습니다.')}
 f.groups.forEach((g:any,i:number)=>{short(g.title,'집중 진료 묶음 '+(i+1)+' 제목은');if(g.items.length>L.items)throw Error('집중 진료 묶음 '+(i+1)+': 항목은 '+L.items+'개까지 넣을 수 있습니다.');g.items.forEach((x:any,j:number)=>linkCheck(x,'집중 진료 묶음 '+(i+1)+'의 항목 '+(j+1),false))})
 if(f.links.length>L.links)throw Error('집중 진료 아래 링크는 '+L.links+'개까지 넣을 수 있습니다.')
 f.links.forEach((x:any,i:number)=>linkCheck(x,'집중 진료 아래 링크 '+(i+1),true))
 const a=v.approach
 for(const [k,label] of [['eyebrow','진료 이야기 작은 제목은'],['title','진료 이야기 제목은'],['quoteSource','인용 출처는'],['stepsTitle','확인 과정 제목은'],['riskTitle','한계 제목은'],['questionsTitle','질문 제목은'],['columnsTitle','칼럼 제목은']] as const)short(a[k],label)
 for(const [k,label] of [['lead','진료 이야기 소개 문구는'],['quote','진료 철학 인용은'],['note','진료 이야기 안내 문구는'],['closing','진료 이야기 끝 문구는']] as const)long(a[k],label)
 if(a.questions.length>L.questions)throw Error('상담 질문은 '+L.questions+'개까지 넣을 수 있습니다.')
 a.questions.forEach((x:string,i:number)=>{if(!x.trim())throw Error('상담 질문 '+(i+1)+': 질문을 입력하세요.');short(x,'상담 질문 '+(i+1)+'은')})
 short(v.videosTitle,'설명 영상 제목은')
 const b=v.broadcast;short(b.eyebrow,'방송 출연 작은 제목은');short(b.title,'방송 출연 제목은');long(b.lead,'방송 출연 소개 문구는');long(b.note,'방송 출연 안내 문구는')
 if(b.items.length>L.broadcast)throw Error('방송 출연 영상은 '+L.broadcast+'개까지 넣을 수 있습니다.')
 b.items.forEach((x:any,i:number)=>{const label='방송 출연 '+(i+1);if(!youtubeId(x.youtube))throw Error(label+': YouTube 주소(일반·쇼츠·youtu.be)를 확인하세요.');if(!x.title.trim())throw Error(label+': 제목을 입력하세요.');short(x.title,label+' 제목은');short(x.publisher,label+' 방송사는');long(x.description,label+' 설명은')})
 if(b.items.length&&!b.title.trim())throw Error('방송 출연: 영상이 있으면 구역 제목을 입력하세요.')
}
// 공개 전 R2 에 실제 파일이 있는지 확인할 업로드 경로(사진·영상).
export function mediaUploads(kind:string,v:any):string[]{
 if(kind==='treatment')return [...(v.cases||[]).map((c:any)=>c.image),...(v.blocks||[]).map((b:any)=>b.image)].filter((x:string)=>typeof x==='string'&&x.startsWith('/media/'))
 if(kind==='doctor')return [...(v.blocks||[]).map((b:any)=>b.image),v.introVideo?.file,v.introVideo?.poster].filter((x:string)=>typeof x==='string'&&x.startsWith('/media/'))
 return []
}
export function validate(kind:Kind,key:string,value:any,publishing=false){
 if(!kinds.includes(kind)||!/^[-a-zA-Z0-9_]{1,75}$/.test(key))throw Error('콘텐츠 종류와 주소를 확인하세요.')
 if(['column','showcase'].includes(kind))Object.assign(value,normalizeEditorial(kind,value))
 if(kind==='operation')normalizeFeeItems(value)
 shapeCheck(value,shapes[kind]);if(publishing&&typeof value.body==='string'&&value.body.includes('[작성 필요]'))throw Error('작성 틀의 미입력 항목을 확인하세요.');if(JSON.stringify(value).length>160000)throw Error('콘텐츠가 너무 큽니다.')
 if(keyOf(kind,value)!==key)throw Error('저장한 주소는 변경할 수 없습니다. 새 항목을 추가하세요.')
 if(['treatment','doctor'].includes(kind)&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key))throw Error('주소는 영문 소문자·숫자·하이픈만 가능합니다.')
 if(value.image&&!/^(?:[a-z0-9-]+|\/media\/[a-f0-9-]+\.(?:png|jpg|webp))$/.test(value.image))throw Error('이미지는 제공 사진 이름 또는 업로드 경로만 가능합니다.')
 if(kind==='treatment'){
  if(value.group>3||!value.name.trim()||!value.description.trim()||!value.risk.trim()||value.faq.some((x:any)=>x.length!==2||x.some((s:string)=>!s.trim())))throw Error('진료명·설명·주의사항·FAQ 질문/답변을 확인하세요.')
  if(['sedation','natural-tooth'].includes(key)&&value.steps.length!==4)throw Error('메인 과정에 연결된 이 진료는 4단계를 유지해 주세요.')
 }
 if(kind==='doctor'&&(!value.name.trim()||!value.role.trim()||!value.bio.length))throw Error('이름·자격·약력이 필요합니다.')
 if(kind==='treatment'||kind==='doctor')validateMedia(kind,value)
 if(kind==='video'&&(!/^[\w-]{11}$/.test(value.id)||!value.title.trim()))throw Error('YouTube 영상 ID 11자리와 제목이 필요합니다.')
 if(kind==='faq'&&(!value.question.trim()||!value.answer.trim()))throw Error('질문과 답변을 입력하세요.')
 if(kind==='section'&&key==='hero-section'&&(!value.enabled||value.order!==0||value.title!=='hero-section'||value.body!==''))throw Error('첫 화면 영상은 원본 구성·첫 번째 순서로 유지합니다. 다른 메인 섹션은 자유롭게 편집할 수 있습니다.')
 if(kind==='section'&&!nativeSections.includes(key)&&(!key.startsWith('custom-')||!value.title.trim()))throw Error('새 섹션 주소는 custom-으로 시작하고 제목이 필요합니다.')
 if(kind==='branch'){
  if(!source.branches.some(b=>b.id===key)||!/^0[0-9-]{8,14}$/.test(value.phone)||value.schedule.length!==7||value.hours.some((x:any)=>x.length!==2))throw Error('전화·7일 일정·시간표를 확인하세요.')
  const period=/^(?:|(?:[01]\d|2[0-3]):[0-5]\d-(?:[01]\d|2[0-3]):[0-5]\d(?:,(?:[01]\d|2[0-3]):[0-5]\d-(?:[01]\d|2[0-3]):[0-5]\d)*)$/
  for(const s of [...value.schedule,...value.exceptions.map((x:any)=>x.hours)])if(!period.test(s)||s.split(',').some((p:string)=>p&&p.split('-')[0]>=p.split('-')[1]))throw Error('일정은 09:30-13:00,14:00-18:30 형식입니다. 휴진은 빈칸입니다.')
  if(value.exceptions.some((x:any)=>!validDate(x.date))||new Set(value.exceptions.map((x:any)=>x.date)).size!==value.exceptions.length)throw Error('휴진/변경 날짜는 중복 없는 YYYY-MM-DD 형식입니다.')
  if(value.booking&&!safeUrl(value.booking,['booking.naver.com','m.booking.naver.com']))throw Error('공식 네이버 예약 주소를 입력하세요.')
  if(value.kakao&&!safeUrl(value.kakao,['pf.kakao.com']))throw Error('공식 카카오 채널 주소를 입력하세요.')
 }
 if(kind==='channel'){
  if(!['naver','youtube','column','instagram'].includes(value.type)||!['all',...source.branches.map(b=>b.id)].includes(value.branch))throw Error('채널 종류와 지점을 확인하세요.')
  const hosts:Record<string,string[]>={naver:['blog.naver.com'],youtube:['www.youtube.com'],column:['thegoodmorningdc.kr','thegoodmorningdental.com'],instagram:['www.instagram.com']}
  if(!safeUrl(value.url,hosts[value.type])||!safeUrl(value.source))throw Error('공식 채널 URL과 확인 출처가 필요합니다.')
  if(value.type==='naver'&&!/^[a-zA-Z0-9_-]{1,50}$/.test(value.feedId))throw Error('네이버 블로그 ID를 확인하세요.')
  if(value.type==='youtube'&&!/^UC[\w-]{22}$/.test(value.feedId))throw Error('YouTube 채널 ID를 확인하세요.')
 }
 if(kind==='site'&&(key!=='mission'||value.promises.length!==3||!value.story.length))throw Error('미션은 세 가지 약속과 개원 스토리로 구성합니다.')
 if(['column','showcase'].includes(kind)){
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key))throw Error('게시물 주소는 영문 소문자·숫자·하이픈만 사용하세요.')
  if(value.title.length>120||value.summary.length>500||value.seoTitle.length>100||value.seoDescription.length>220||value.faq.length>12||value.references.length>10)throw Error('제목120자·요약500자·검색제목100자·검색설명220자·FAQ12개·출처10개 이내로 작성하세요.')
  if(value.coverImage&&!imagePath(value.coverImage))throw Error('표지는 업로드 이미지 또는 병원 정적 이미지 경로만 사용하세요.')
  if(value.faq.some((x:any)=>x.length!==2||!x[0].trim()||!x[1].trim())||value.references.some((r:any)=>!r.label.trim()||!safeUrl(r.url)))throw Error('FAQ 질문/답변과 출처 제목/HTTPS 주소를 확인하세요.')
  if(publishing){
   if(value.body.includes('[작성 필요]'))throw Error('작성 틀의 미입력 항목을 실제 확인 내용으로 바꾸세요.')
   if(value.coverImage&&!value.coverAlt.trim())throw Error('표지의 대체 텍스트가 필요합니다.')
   if(markdown(value.body).images.some(i=>!imagePath(i.src)||!i.alt.trim()))throw Error('본문 이미지는 병원 이미지 경로와 대체 텍스트가 필요합니다.')
  }
 }
 if(kind==='column'){
  if(!['general','implant','sedation','prevention','clinic'].includes(value.category)||!value.title.trim()||!value.body.trim())throw Error('칼럼의 제목·본문·분류를 확인하세요.')
  if(publishing&&(!value.summary.trim()||!value.author||!value.medicalReviewed||!validDate(value.reviewedOn)))throw Error('칼럼 공개 전 핵심 요약·작성 의료진·의료진 검토와 검토일을 입력하세요.')
 }
 if(kind==='showcase'){
  if(!['case','review'].includes(value.category)||!value.title.trim()||!value.body.trim())throw Error('사례/후기 분류·제목·본문을 입력하세요.')
  for(const field of ['beforeImage','afterImage'])if(value[field]&&!/^\/media\/[a-f0-9-]+\.(png|jpg|webp)$/.test(value[field]))throw Error('사례 이미지는 비식별 처리한 업로드 파일만 사용할 수 있습니다.')
  if(value.sourceUrl&&!safeUrl(value.sourceUrl))throw Error('출처 URL을 확인하세요.')
  if(publishing){
   if(!value.consentConfirmed||!value.consentRef.trim()||!value.anonymized||!value.medicalReviewed||!value.reviewer.trim()||!validDate(value.reviewedOn)||!value.risks.trim())throw Error('공개 동의 관리번호·비식별 확인·의료진 검토자/검토일·주의사항이 필요합니다. 동의서나 환자 이름은 입력하지 마세요.')
   if(value.category==='case'&&(!value.beforeImage||!value.afterImage||!validDate(value.beforeDate)||!validDate(value.afterDate)||value.beforeDate>value.afterDate||!value.caption.trim()))throw Error('전후 사진·촬영일·촬영 조건 및 치료 기간 설명을 확인하세요.')
  }
 }
 if(kind==='vacancy'){
  if(!['all',...source.branches.map(b=>b.id)].includes(value.branch)||!value.title.trim()||!value.role.trim())throw Error('채용 제목·직무·지점을 확인하세요.')
  if(value.deadline&&!validDate(value.deadline))throw Error('지원 마감일을 확인하세요.')
  if(publishing&&(!value.verified||!value.source.trim()||!value.employmentType.trim()||!value.schedule.trim()||!value.salary.trim()||!value.qualifications.trim()||!value.body.trim()))throw Error('확인된 고용형태·근무시간·급여·자격·내용 및 근거를 입력하세요.')
 }
 if(kind==='operation'){
  if(!['pricing','parking','accessibility','equipment','careers','legal','sedation','case','approval'].includes(value.category)||!['all',...source.branches.map(b=>b.id)].includes(value.branch))throw Error('운영정보 분류와 지점을 확인하세요.')
  if(publishing&&(!value.verified||!value.source.trim()))throw Error('공개 전 확인 체크와 승인 근거를 입력하세요.')
  if(publishing&&((value.effectiveDate&&!validDate(value.effectiveDate))||(!value.effectiveDate&&value.category!=='pricing')))throw Error('유효한 적용일을 입력하세요. 원본에 날짜가 없는 수가표만 빈칸을 허용합니다.')
  if(publishing&&['case','approval'].includes(value.category))throw Error('환자 사례와 원문 승인 자료는 현재 비공개 검토 전용입니다.')
  if(publishing&&value.category==='pricing'&&(!value.items.length||value.items.some((x:any)=>!x.name.trim()||!x.amount.trim())))throw Error('공개 수가표에 항목과 금액이 필요합니다.')
  if(value.category==='pricing'&&value.items.some((x:any)=>promotionalFee.test([x.name,x.amount,x.unit,x.note].join(' '))))throw Error('의료법상 할인·이벤트·특가 등 가격 홍보 문구는 수가표에 게시하지 않습니다.')
 }
}
// Medical-advertising guard: fee tables state plain prices only (no discount/event/promotion wording).
export const promotionalFee=/할인|이벤트|특가|프로모션|무료|선착순|정가|원가|%|→|\b(?:sale|discount|event|free)\b/i
export function normalizeFeeItems(value:any){if(Array.isArray(value?.items))value.items=value.items.map((i:any)=>i&&typeof i==='object'&&!Array.isArray(i)?{...i,hidden:i.hidden===true}:i);return value}
export type Content = ReturnType<typeof assemble>
export type TreatmentEntry=source.Treatment&{cases:CaseLink[];videos:VideoLink[];blocks:TreatmentBlock[]}
export type DoctorEntry=typeof baseDoctors[number]&{introVideo:IntroVideo;videos:DoctorVideo[];blocks:DoctorBlock[];profile:DoctorProfileText;layout:string[];focus:DoctorFocus;approach:DoctorApproachText;videosTitle:string;broadcast:DoctorBroadcast}
// feePageEnabled=false (admin '수가 공개' OFF) removes public fee tables; hidden items never render publicly.
export function assemble(rows:any[]=[],options:{feePageEnabled?:boolean}={}){const feePageEnabled=options.feePageEnabled!==false
 const sets:Record<string,any[]>=structuredClone(defaults)
 for(const row of rows){if(!row.live_json||!kinds.includes(row.kind))continue;const value=normalizeEditorial(row.kind,JSON.parse(row.live_json));const a=sets[row.kind];const i=a.findIndex(x=>keyOf(row.kind,x)===row.key);if(i<0)a.push(value);else a[i]=value}
 // Keep historical DB rows without exposing retired locations in public content.
 sets.branch=sets.branch.filter(b=>b.id==='cheongnyangni').map(b=>({...b,name:'더굿모닝치과'}));
 for(const kind of ['channel','operation','vacancy'])sets[kind]=sets[kind].filter(v=>!v.branch||['all','cheongnyangni'].includes(v.branch));
 sets.operation=sets.operation.filter(o=>o.category!=='pricing'||feePageEnabled).map(o=>o.category==='pricing'?{...o,items:(o.items||[]).filter((i:any)=>!i.hidden)}:o);
 const sort=(a:any[])=>a.sort((x,y)=>(x.order||0)-(y.order||0))
 const sortedVideos=sort(sets.video) as typeof defaults.video;sets.treatment=sets.treatment.map(t=>withTreatmentExtras(t));sets.doctor=sets.doctor.map(d=>withDoctorExtras(d,sortedVideos))
 const generalFaq=sort(sets.faq).map(x=>[x.question,x.answer] as [string,string]);const treatments=sets.treatment as TreatmentEntry[]
 return {treatments,doctors:sets.doctor as DoctorEntry[],videos:sort(sets.video) as typeof defaults.video,branches:sets.branch as typeof baseBranches,generalFaq,allFaq:[...generalFaq,...treatments.flatMap(t=>t.faq)],sections:sort(sets.section) as typeof defaults.section,channels:sets.channel as typeof initialChannels,operations:sets.operation as Operation[],columns:sets.column as Column[],showcases:sets.showcase as Showcase[],vacancies:sets.vacancy as Vacancy[],missionStory:sets.site[0].story as string[],missionPromises:sets.site[0].promises as typeof source.missionPromises,feePageEnabled}
}
// Fee-page switch lives in operation_settings('fee_page'); unreadable/missing means ON (the published default).
export async function feePageEnabled(db:any){try{const r=await db.prepare("SELECT value_json FROM operation_settings WHERE key='fee_page'").first();return r?JSON.parse(r.value_json).enabled!==false:true}catch{return true}}
export async function loadContent(db:any){if(!db)return assemble();const [r,feePage]=await Promise.all([readQuery<any>(()=>db.prepare('SELECT kind,key,live_json FROM content_entries WHERE live_json IS NOT NULL').all(),'content_load'),feePageEnabled(db)]);return assemble(r.results||[],{feePageEnabled:feePage})}
export function validateReferences(content:Content){
 const ts=new Set(content.treatments.map(t=>t.slug)),ds=new Set(content.doctors.map(d=>d.slug))
 for(const t of content.treatments)if(!ds.has(t.doctor)||t.related.some(s=>!ts.has(s)))throw Error('담당 의료진 또는 관련 진료가 아직 공개되지 않았습니다.')
 for(const s of [...content.showcases,...content.columns]){
  if(s.treatment&&!ts.has(s.treatment))throw Error('게시물의 관련 진료가 공개되지 않았습니다.')
  if(s.author&&!ds.has(s.author))throw Error('작성 의료진이 공개되어 있지 않습니다.')
 }
 for(const d of content.doctors)if(d.areas.some(s=>!ts.has(s)))throw Error('의료진의 관련 진료가 아직 공개되지 않았습니다.')
}
