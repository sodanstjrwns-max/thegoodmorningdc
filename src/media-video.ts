// 의료진 소개 영상 파일(2026-12-21 원장 PDF). 큰 파일은 브라우저가 10MB 조각으로 나눠 R2 멀티파트로 올리고,
// 재생은 구간 요청(Range)에 206 으로 답한다(아이폰 사파리는 206 이 없으면 재생하지 않는다).
// 연세온(clients/yonseion src/lib/article-video.ts) 검증 구현을 이 사이트 경로·권한에 맞춘 것.
import {Hono} from 'hono'
import {loadContent} from './content'
import {getActor} from './staff'
export const VIDEO_PART=10*1024*1024
export const VIDEO_MAX=500*1024*1024
const KEY=/^[a-f0-9-]{36}\.mp4$/
const r2key=(name:string)=>'video/'+name
export const videoRoutes=new Hono<any>()
videoRoutes.post('/video/start',async c=>{
 if(!c.env.R2)return c.json({error:'영상 저장소 연결이 필요합니다.'},503)
 const p=await c.req.json().catch(()=>null),size=Number(p?.size)
 if(!Number.isFinite(size)||size<=0||size>VIDEO_MAX)return c.json({error:'500MB 이하 MP4·MOV 영상만 올릴 수 있습니다.'},400)
 const key=crypto.randomUUID()+'.mp4',up=await c.env.R2.createMultipartUpload(r2key(key),{httpMetadata:{contentType:'video/mp4'}})
 return c.json({key,id:up.uploadId,part:VIDEO_PART,max:VIDEO_MAX})
})
videoRoutes.post('/video/part',async c=>{
 const key=c.req.query('key')||'',id=c.req.query('id')||'',n=Number(c.req.query('n'))
 if(!c.env.R2||!KEY.test(key)||!id||id.length>2048||!Number.isInteger(n)||n<1||n>Math.ceil(VIDEO_MAX/VIDEO_PART))return c.json({error:'잘못된 요청입니다.'},400)
 const body=await c.req.arrayBuffer()
 if(!body.byteLength||body.byteLength>VIDEO_PART)return c.json({error:'조각 크기가 맞지 않습니다.'},400)
 if(n===1&&new TextDecoder().decode(new Uint8Array(body).slice(4,8))!=='ftyp')return c.json({error:'MP4 또는 MOV 영상만 올릴 수 있습니다.'},400)
 try{const part=await c.env.R2.resumeMultipartUpload(r2key(key),id).uploadPart(n,body);return c.json({etag:part.etag})}
 catch{return c.json({error:'영상 조각을 저장하지 못했습니다. 다시 시도해 주세요.'},400)}
})
videoRoutes.post('/video/finish',async c=>{
 const p=await c.req.json().catch(()=>null)
 const parts=Array.isArray(p?.parts)?p.parts:null
 if(!c.env.R2||!KEY.test(p?.key||'')||typeof p?.id!=='string'||!parts||!parts.length||parts.length>Math.ceil(VIDEO_MAX/VIDEO_PART)||parts.some((x:any)=>!Number.isInteger(x?.partNumber)||typeof x?.etag!=='string'))return c.json({error:'잘못된 요청입니다.'},400)
 try{await c.env.R2.resumeMultipartUpload(r2key(p.key),p.id).complete(parts.map((x:any)=>({partNumber:x.partNumber,etag:x.etag})))}
 catch{return c.json({error:'영상 조각을 합치지 못했습니다. 처음부터 다시 올려 주세요.'},400)}
 const head=await c.env.R2.head(r2key(p.key))
 if(!head||head.size>VIDEO_MAX){await c.env.R2.delete(r2key(p.key)).catch(()=>{});return c.json({error:'500MB 이하 영상만 올릴 수 있습니다.'},400)}
 return c.json({url:'/media/video/'+p.key,size:head.size})
})
videoRoutes.post('/video/abort',async c=>{
 const p=await c.req.json().catch(()=>null)
 if(c.env.R2&&KEY.test(p?.key||'')&&typeof p?.id==='string')await c.env.R2.resumeMultipartUpload(r2key(p.key),p.id).abort().catch(()=>{})
 return c.json({ok:true})
})
// 공개된 의료진 소개 영상이거나 관리자(작성·검토 포함)일 때만 내보낸다. 캐시는 사진(/media)과 같이 private.
export async function serveVideo(c:any){
 const name=c.req.param('key')||'',path='/media/video/'+name
 if(!KEY.test(name)||!c.env.R2)return c.notFound()
 const content=await loadContent(c.env.DB)
 if(!content.doctors.some(d=>d.introVideo.file===path)&&!['admin','editor','reviewer'].includes((await getActor(c))?.role||''))return c.notFound()
 const head=await c.env.R2.head(r2key(name));if(!head)return c.notFound()
 const size=head.size,headers:Record<string,string>={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Cache-Control':'private, no-store',ETag:head.httpEtag}
 const m=/^bytes=(\d*)-(\d*)$/.exec(c.req.header('range')||'')
 if(m&&(m[1]||m[2])){
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1
  if(start>=size||start>end)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}})
  headers['Content-Range']=`bytes ${start}-${end}/${size}`;headers['Content-Length']=String(end-start+1)
  if(c.req.method==='HEAD')return new Response(null,{status:206,headers})
  const part=await c.env.R2.get(r2key(name),{range:{offset:start,length:end-start+1}})
  return part?new Response(part.body,{status:206,headers}):c.notFound()
 }
 headers['Content-Length']=String(size)
 if(c.req.method==='HEAD')return new Response(null,{headers})
 const obj=await c.env.R2.get(r2key(name))
 return obj?new Response(obj.body,{headers}):c.notFound()
}
