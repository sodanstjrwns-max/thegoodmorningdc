// 「보면서 고치기」(2026-12-21 원장 PDF): 관리자 미리보기에서만, 편집 칸의 글이 화면 어디에 나오는지 표시한다.
// 렌더 전에 글 값의 줄마다 보이지 않는 표식(사용자 영역 문자)을 끼워 넣고, 렌더 뒤 글 사이의 표식은 <span data-edit="경로">로,
// 태그 속성·스크립트 안의 표식은 지운다. 템플릿은 고치지 않는다. 공개 화면은 이 함수를 거치지 않으며,
// 저장값에는 표식 문자가 들어갈 수 없다(content.ts validateMedia·validate).
const S='',M='',E=''
const anyMark=/\d+|/g
// 화면에 글로 그려지는 칸만 표시한다. 주소·이미지·연결 키처럼 계산에 쓰이는 값은 건드리지 않는다.
const markable:Record<string,RegExp>={
 treatment:/^(?:name|tag|description|risk|symptoms\.\d+|details\.\d+|steps\.\d+|strengths\.\d+|faq\.\d+\.[01]|sections\.\d+\.(?:title|paragraphs\.\d+)|cases\.\d+\.(?:title|date)|videos\.\d+\.title|blocks\.\d+\.(?:title|body))$/,
 doctor:/^(?:name|role|label|text|copySource|schedule|bio\.\d+|introVideo\.title|videos\.\d+\.(?:title|category)|blocks\.\d+\.(?:title|body)|profile\.(?:bioTitle|areasTitle|note)|focus\.(?:eyebrow|title|paragraphs\.\d+|groups\.\d+\.(?:title|items\.\d+\.text)|note|links\.\d+\.text)|approach\.(?:eyebrow|title|lead|quote|quoteSource|note|stepsTitle|riskTitle|questionsTitle|questions\.\d+|columnsTitle|closing)|videosTitle|broadcast\.(?:eyebrow|title|lead|items\.\d+\.(?:publisher|title|description)|note))$/,
 faq:/^(?:question|answer)$/,
 video:/^title$/,
 site:/^(?:story\.\d+|promises\.\d+\.(?:title|text))$/
}
export const canMark=(kind:string)=>Object.hasOwn(markable,kind)
export function markValue(kind:string,value:any){
 const rule=markable[kind],paths:string[]=[]
 const walk=(v:any,path:string):any=>{
  if(typeof v==='string'){
   if(!rule||!rule.test(path)||!v.trim())return v
   const i=paths.push(path)-1
   return v.split('\n').map(line=>line.trim()?S+i+M+line+E:line).join('\n')
  }
  if(Array.isArray(v))return v.map((x,i)=>walk(x,path?path+'.'+i:String(i)))
  if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x,path?path+'.'+k:k)]))
  return v
 }
 return {value:walk(value,''),paths}
}
export const stripMarks=(s:string)=>s.replace(anyMark,'')
export function applyMarks(html:string,paths:string[]){
 // 1) 스크립트·스타일·제목·선택지 안: 표식만 지움
 let out=html.replace(/(<(script|style|title|textarea|option)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi,(_m,open,_t,body,close)=>open+stripMarks(body)+close)
 // 2) 태그(속성) 안: 표식만 지움
 out=out.replace(/<[^>]*>/g,stripMarks)
 // 3) 글 사이: 짝이 맞는 표식을 편집 표시로
 out=out.replace(/(\d+)([^<]*)/g,(_m,i,text)=>{const path=paths[Number(i)];return path&&/^[\w.]+$/.test(path)?`<span data-edit="${path}">${text}</span>`:text})
 // 4) 태그를 가로질러 짝이 깨진 표식은 지움
 return stripMarks(out)
}
