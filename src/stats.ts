// Admin-only integrated stats (pattern ported from clients/gosudental src/pages/stats.ts).
// Server-side fetch to the central PF dashboard; the bearer token is the Pages secret STATS_API_TOKEN
// and is never rendered, logged or sent to the browser.
import {STATS_API_URL,CLARITY_DASHBOARD_URL} from './site-config'
import {esc} from './ui'

export async function fetchSiteStats(token?:string):Promise<any|null>{
 if(!token)return null
 try{const r=await fetch(STATS_API_URL,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});if(!r.ok)return null;return await r.json()}catch{return null}
}
const fmt=(n:any)=>n==null||isNaN(Number(n))?'—':Number(n).toLocaleString('ko-KR')
const pct=(n:any)=>n==null||isNaN(Number(n))?'—':Number(n).toFixed(1)+'%'
const sec=(n:any)=>{if(n==null||isNaN(Number(n)))return '—';const s=Math.round(Number(n));return s>=60?`${Math.floor(s/60)}분 ${s%60}초`:`${s}초`}
function delta(v:any,invert=false){if(v==null||!isFinite(Number(v)))return '';const n=Number(v);if(n===0)return '<span class="stx-delta">— 0%</span>';const good=invert?n<0:n>0;return `<span class="stx-delta ${good?'good':'bad'}">${n>0?'▲':'▼'} ${Math.abs(n).toFixed(1)}%</span>`}
function spark(values:number[],color:string){if(!values||values.length<2)return '<p class="stx-empty">데이터 수집 중</p>';const w=600,h=70,max=Math.max(...values,1),step=w/(values.length-1),pts=values.map((v,i)=>[i*step,h-8-(v/max)*(h-18)]),line=pts.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="stx-svg" role="img" aria-label="추이 그래프"><path d="${line} L${w},${h} L0,${h} Z" fill="${color}" opacity="0.08"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2"/></svg>`}
const card=(label:string,value:string,foot='')=>`<div class="stx-card"><div class="stx-label">${label}</div><div class="stx-value">${value}</div><div class="stx-foot">${foot}</div></div>`
const table=(title:string,heads:string[],rows:string[][],cls='')=>`<div class="stx-table-wrap${cls?' '+cls:''}"><h3>${title}</h3>${rows.length?`<table class="stx-table"><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i?'tr':'tl'}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`:'<p class="stx-empty">데이터 수집 중입니다</p>'}</div>`
// 상위 페이지: 검색콘솔이 주는 주소는 한글이 %EC… 로 인코딩돼 읽을 수 없으므로 풀어서 제목처럼 보여 주고, 누르면 새 창에서 그 페이지가 열리게 한다 (2026-11-14 강도욱 원장 요청).
const PAGE_NAMES:Record<string,string>={'/':'홈(메인)','/blog':'대표원장 칼럼 목록','/column':'원장 칼럼','/pricing':'비용 안내','/doctors':'의료진','/contact':'오시는 길','/faq':'자주 묻는 질문','/video':'원장 설명 영상','/encyclopedia':'치과 백과사전'}
function pageCell(raw:any){
 let u:URL|null=null;try{u=new URL(String(raw??''))}catch{}
 let path=u?u.pathname:String(raw??'/')||'/';try{path=decodeURIComponent(path)}catch{}
 const blog=/^\/blog\/./.test(path),slug=blog?path.slice(6).replace(/\/$/,''):'',words=slug.replace(/-?\d+$/,'').replace(/-/g,' ').trim()
 const name=blog?(words||`칼럼 글 ${slug}`):(PAGE_NAMES[path.replace(/\/$/,'')||'/']||path)
 const sub=blog?'칼럼 글':(PAGE_NAMES[path.replace(/\/$/,'')||'/']?path:'')
 const href=u&&/^https?:$/.test(u.protocol)?u.href:''
 const label=href?`<a class="stx-page" href="${esc(href)}" target="_blank" rel="noopener noreferrer" title="${esc(path)}">${esc(name)}<span aria-hidden="true">&nbsp;↗</span></a>`:`<span class="stx-page">${esc(name)}</span>`
 return label+(sub?`<span class="stx-path">${esc(sub)}</span>`:'')
}
const WEEK=['일','월','화','수','목','금','토']
function dayLabel(iso:string){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);if(!m)return esc(iso);const w=new Date(Date.UTC(+m[1],+m[2]-1,+m[3])).getUTCDay();return `${+m[2]}/${+m[3]} <span class="stx-wd${w===0?' sun':w===6?' sat':''}">${WEEK[w]}</span>`}
// 일별 표: GA 사용자·세션 + 검색콘솔 클릭을 날짜로 합쳐 최신 날짜부터. 막대는 그날 방문자 / 28일 최대값.
function dailyTable(g:any,a:any){
 const by=new Map<string,{users?:number,sessions?:number,clicks?:number}>()
 for(const x of a?.dailyUsers??[]){const k=String(x.date);by.set(k,{...by.get(k),users:Number(x.users)||0,sessions:Number(x.sessions)||0})}
 for(const x of g?.dailyClicks??[]){const k=String(x.date);by.set(k,{...by.get(k),clicks:Number(x.clicks)||0})}
 const days=[...by.keys()].filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort().reverse()
 if(!days.length)return '<p class="stx-empty">일별 데이터 수집 중입니다</p>'
 const max=Math.max(1,...days.map(k=>by.get(k)!.users??0))
 const sum=(f:'users'|'sessions'|'clicks')=>days.reduce((t,k)=>t+(by.get(k)![f]??0),0)
 const rows=days.map(k=>{const r=by.get(k)!,w=r.users==null?0:Math.round((r.users/max)*100);return `<tr><td class="tl">${dayLabel(k)}</td><td class="tr stx-users"><span class="stx-bar" style="--w:${w}" aria-hidden="true"></span><span>${fmt(r.users)}</span></td><td class="tr">${fmt(r.sessions)}</td><td class="tr">${fmt(r.clicks)}</td></tr>`}).join('')
 return `<div class="stx-table-wrap stx-daily"><div class="stx-daily-scroll"><table class="stx-table"><thead><tr><th>날짜</th><th>방문자</th><th>방문 수</th><th>구글 검색 클릭</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td class="tl">${days.length}일 합계</td><td class="tr">${fmt(sum('users'))}</td><td class="tr">${fmt(sum('sessions'))}</td><td class="tr">${fmt(sum('clicks'))}</td></tr></tfoot></table></div><p class="stx-note">방문자·방문 수는 Google Analytics, 구글 검색 클릭은 Google Search Console 기준입니다. 두 도구 모두 1~2일 늦게 집계되어 오늘·어제 숫자는 아직 없거나 적게 보일 수 있습니다. 합계의 방문자는 날짜별 방문자를 더한 값이라 같은 분이 여러 날 오시면 중복으로 셉니다.</p></div>`
}
// 유입 경로: 중앙 대시보드 channels(GA 세션 기준, 구글 검색·네이버 검색·네이버 지도·다이렉트·AI·SNS·기타).
const CHANNEL_NOTE:Record<string,string>={'다이렉트':'주소 직접 입력·즐겨찾기·카톡/문자 링크 등 출처가 남지 않는 방문','네이버 지도·플레이스':'네이버 지도·플레이스의 홈페이지 버튼','AI':'ChatGPT·Perplexity 등 AI 답변의 링크','SNS':'인스타그램·유튜브·페이스북 등','기타':'다른 사이트의 링크 등'}
function channelTable(list:any[]){
 const rows=(list??[]).filter(x=>Number(x?.sessions)>0).sort((x,y)=>Number(y.sessions)-Number(x.sessions))
 return `<div class="stx-table-wrap"><h3>유입 경로 <small>방문 수 기준</small></h3>${rows.length?`<table class="stx-table"><thead><tr><th>어디서 왔나</th><th>방문 수</th><th>비중</th></tr></thead><tbody>${rows.map(x=>`<tr><td class="tl"><span class="stx-page">${esc(x.channel)}</span>${CHANNEL_NOTE[x.channel]?`<span class="stx-path">${esc(CHANNEL_NOTE[x.channel])}</span>`:''}</td><td class="tr">${fmt(x.sessions)}</td><td class="tr">${x.share!=null?esc(x.share)+'%':'—'}</td></tr>`).join('')}</tbody></table>`:'<p class="stx-empty">데이터 수집 중입니다</p>'}</div>`
}
function insights(d:any){
 const out:string[]=[],g=d?.gsc,a=d?.ga,ai=d?.ai
 if(!d||!d.configured)return ['중앙 대시보드 데이터 연동이 완료되면 이 자리에 자동 인사이트가 표시됩니다.','사이트맵·IndexNow·구조화데이터 등 검색 가속 세팅은 적용되어 운영 중입니다.','청량리 치과·제기동 치과 지역 안내와 진료 설명이 쌓일수록 지역+진료 검색 노출이 먼저 늘어납니다.']
 if(g){if((g.clicks??0)<100)out.push(`최근 28일 검색 클릭 ${fmt(g.clicks)}회 — 아직 색인·순위 안착 단계입니다. 지금은 노출(${fmt(g.impressions)}회) 증가 추세가 더 중요한 신호입니다.`);else if(g.delta?.clicks!=null)out.push(`최근 28일 검색 클릭 ${fmt(g.clicks)}회 — 직전 기간 대비 ${Math.abs(Number(g.delta.clicks)).toFixed(1)}% ${g.delta.clicks>=0?'증가':'감소'}했습니다.`)
  if(g.position!=null)out.push(`평균 노출 순위 ${Number(g.position).toFixed(1)}위${g.position<=10?' — 검색 1페이지에 노출되는 검색어가 생기고 있습니다.':' — 롱테일 검색어부터 순위가 형성되는 초기 흐름입니다.'}`)
  if(g.topQueries?.length)out.push(`가장 많이 유입된 검색어는 “${esc(g.topQueries[0].query)}”입니다.`)}
 if(a&&(a.leads??0)>0)out.push(`전화·예약·상담 등 전환(리드)이 최근 28일 ${fmt(a.leads)}건 발생했습니다.`)
 if(ai&&(ai.sessions??0)>0)out.push(`ChatGPT 등 AI 검색을 통한 방문이 ${fmt(ai.sessions)}회(전체 세션의 ${esc(ai.share)}%) 있었습니다.`)
 if(out.length<3)out.push('검색 순위는 개설 후 약 6개월부터 본격적인 경쟁 구간에 들어갑니다.')
 return out.slice(0,5)
}
const AI:Record<string,string>={chatgpt:'ChatGPT',perplexity:'Perplexity',claude:'Claude',gemini:'Gemini',etc:'기타 AI'}
export function statsView(d:any){
 const g=d?.gsc,a=d?.ga,ai=d?.ai,cl=d?.clarity,configured=!!d?.configured
 let s=`<section class="content-section stx-root"><div class="wrap"><div class="stx-head"><div><h2>통합 통계</h2><p class="subtle">더굿모닝치과(thegoodmorningdc.kr) 검색·방문·AI 유입 성과 · PF Web Engine 중앙 대시보드 연동</p></div>${d?.range?`<span class="subtle">${esc(d.range.start)} ~ ${esc(d.range.end)}</span>`:''}</div>`
 s+=`<div class="stx-expect"><strong>검색 순위는 시간이 필요합니다</strong><ol><li>0~1개월 · 색인</li><li>1~3개월 · 롱테일 노출</li><li>3~6개월 · 지역+진료 검색어</li><li>6개월~ · 경쟁 검색어</li></ol></div>`
 if(!configured){s+=`<div class="stx-pending"><h3>데이터 연동 대기 중</h3><p>검색콘솔·애널리틱스 데이터 연동이 준비되는 대로 지표가 자동으로 표시됩니다.</p></div>`}
 else{
  s+=`<h3 class="stx-sec">검색 성과 <small>Google Search Console · 최근 28일</small></h3>`+(g?`<div class="stx-grid">${card('검색 클릭',fmt(g.clicks),delta(g.delta?.clicks))}${card('검색 노출',fmt(g.impressions),delta(g.delta?.impressions))}${card('CTR',g.ctr!=null?(g.ctr*100).toFixed(1)+'%':'—',delta(g.delta?.ctr))}${card('평균 순위',g.position!=null?Number(g.position).toFixed(1)+'위':'—',delta(g.delta?.position,true))}</div><div class="stx-spark"><div class="stx-label">일별 검색 클릭</div>${spark((g.dailyClicks??[]).map((x:any)=>Number(x.clicks)||0),'#7d6b2a')}</div>`:'<p class="stx-empty">검색콘솔 데이터 수집 중입니다</p>')
  s+=`<h3 class="stx-sec">방문 성과 <small>Google Analytics 4 · 최근 28일</small></h3>`+(a?`<div class="stx-grid">${card('사용자',fmt(a.users),delta(a.delta?.users))}${card('세션',fmt(a.sessions),delta(a.delta?.sessions))}${card('리드(전환)',fmt(a.leads),delta(a.delta?.leads))}${card('AI 유입',ai?`${fmt(ai.sessions)} (${esc(ai.share??0)}%)`:'—',ai?delta(ai.delta):'')}</div><div class="stx-spark"><div class="stx-label">일별 사용자</div>${spark((a.dailyUsers??[]).map((x:any)=>Number(x.users)||0),'#242725')}</div>`:`<p class="stx-empty">${d.hasGa?'애널리틱스 데이터 수집 중입니다':'애널리틱스 연동 대기 중입니다'}</p>`)
  s+=`<h3 class="stx-sec" id="daily">일별 방문 <small>최근 28일 · 최신 날짜부터</small></h3>${dailyTable(g,a)}`
  s+=`<h3 class="stx-sec">행동 분석 <small>Microsoft Clarity · 최근 3일</small> <a class="text-link" href="${esc(CLARITY_DASHBOARD_URL)}" target="_blank" rel="noopener noreferrer">Clarity 대시보드</a></h3>`+(cl?`<div class="stx-grid">${card('세션',fmt(cl.sessions))}${card('평균 스크롤',pct(cl.avgScrollDepth))}${card('참여시간',sec(cl.engagementSec))}${card('레이지 클릭',cl.rageClicks!=null?fmt(cl.rageClicks)+'건':'—',pct(cl.rageClickPct))}</div>`:'<p class="stx-empty">Clarity 수집 대기 중</p>')
 }
 s+=`<div class="stx-insight"><h3>자동 인사이트</h3><ul>${insights(d).map(l=>`<li>${l}</li>`).join('')}</ul></div>`
 if(configured){s+=`<div class="stx-tables">${table('상위 검색어 TOP 10',['검색어','클릭','노출'],(g?.topQueries??[]).slice(0,10).map((q:any)=>[esc(q.query),fmt(q.clicks),fmt(q.impressions)]))}${table('상위 페이지 TOP 10 <small>구글 검색 클릭 기준</small>',['페이지 (누르면 새 창)','클릭','노출'],(g?.topPages??[]).slice(0,10).map((q:any)=>[pageCell(q.page),fmt(q.clicks),fmt(q.impressions)]),'stx-pages')}${channelTable(d?.channels)}${table('AI 소스별 유입',['AI 소스','세션'],ai?Object.entries(ai.bySource??{}).filter(([,v])=>Number(v)>0).sort((x,y)=>Number(y[1])-Number(x[1])).map(([k,v])=>[AI[k]??esc(k),fmt(v)]):[])}</div>`}
 return s+`<p class="subtle"><a href="/admin">관리자 홈으로</a></p></div></section>`
}
