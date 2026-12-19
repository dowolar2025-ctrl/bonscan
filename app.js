const $=id=>document.getElementById(id)
const say=text=>$('msg').textContent=text
const dialog=document.querySelector('dialog')
$('help').onclick=()=>dialog.showModal()
$('close').onclick=()=>dialog.close()
$('snap').onclick=()=>$('camera').click()
$('pick').onclick=()=>$('files').click()
let photo,blob,angle,stem,url
function reset(){
 URL.revokeObjectURL(url)
 $('preview').removeAttribute('src')
 $('note').value=$('camera').value=$('files').value=''
 $('home').hidden=false
 $('review').hidden=$('next').hidden=true
 photo=blob=null
 say('')
}
$('reset').onclick=$('next').onclick=reset
async function render(){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 const s=Math.min(1,3200/Math.max(photo.naturalWidth,photo.naturalHeight))
 const w=Math.round(photo.naturalWidth*s),h=Math.round(photo.naturalHeight*s)
 c.width=angle%2?h:w
 c.height=angle%2?w:h
 ctx.fillStyle='white'
 ctx.fillRect(0,0,c.width,c.height)
 ctx.translate(c.width/2,c.height/2)
 ctx.rotate(angle*Math.PI/2)
 ctx.drawImage(photo,-w/2,-h/2,w,h)
 const result=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94))
 c.width=c.height=1
 if(!result)throw Error()
 blob=result
 URL.revokeObjectURL(url)
 $('preview').src=url=URL.createObjectURL(blob)
}
function busy(state){
 for(const id of ['rotate','share','reset','next','pick','snap'])$(id).disabled=state
}
$('rotate').onclick=async()=>{
 busy(true)
 try{angle=(angle+1)%4;await render()}catch{angle=(angle+3)%4;say('Draaien is mislukt. Controleer de foto.')}finally{busy(false)}
}
$('files').onchange=$('camera').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 reset()
 busy(true)
 try{
 const pdf=f.type==='application/pdf'
 if(pdf){
 if(await f.slice(0,5).text()!=='%PDF-')throw Error()
 blob=f
 $('pdf').textContent=f.name
 }else{
 if(!f.type.startsWith('image/')||f.type==='image/svg+xml')throw Error()
 photo=new Image()
 photo.src=URL.createObjectURL(f)
 try{await photo.decode()}finally{URL.revokeObjectURL(photo.src)}
 angle=0
 await render()
 }
 const d=new Date()
 stem='BonScan-'+[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('')+'-'+crypto.randomUUID().slice(0,8)
 $('pdf').hidden=!pdf
 $('preview').hidden=$('rotate').hidden=pdf
 $('home').hidden=true
 $('review').hidden=false
 }catch{reset();say('Dit bestand kan ik niet openen. Kies een andere foto of pdf.')}finally{busy(false)}
}
$('share').onclick=async()=>{
 const note=$('note').value.trim().replace(/[^a-zA-Z0-9À-ÿ]+/g,'-').replace(/^-|-$/g,'')
 const name=stem+(note?'-'+note:'')+(photo?'.jpg':'.pdf')
 const file=new File([blob],name,{type:blob.type})
 const data={files:[file]}
 say('')
 if(!navigator.canShare?.(data)){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file)
 a.download=name
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 say('Delen is hier niet beschikbaar. Upload het gedownloade bestand zelf in Drive.')
 return
 }
 busy(true)
 try{
 await navigator.share(data)
 $('next').hidden=false
 say('Controleer in Drive of de bon is opgeslagen.')
 }catch(err){say(err.name==='AbortError'?'Delen afgebroken. Je kunt opnieuw delen.':'Delen lukt niet. Controleer of Drive is geïnstalleerd en probeer opnieuw.')}
 finally{busy(false)}
}
