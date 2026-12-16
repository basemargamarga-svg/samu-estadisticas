import {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,Footer,PageNumber,AlignmentType,BorderStyle} from 'docx'
import {jsPDF} from 'jspdf'
import {percent} from './metrics.mjs'

const ink='082B56',accent='125299',muted='45617A'
const fmt=x=>x.toLocaleString('es-CL',{maximumFractionDigits:2})
const note='Los porcentajes se calculan sobre el total de referencia de cada gráfico.'
function chart(list,total,palette){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=540
 const c=canvas.getContext('2d')
 c.fillStyle='#fff';c.fillRect(0,0,540,540)
 const entries=list.length>9?[...list.slice(0,8),['Resto',list.slice(8).reduce((a,x)=>a+x[1],0)]]:list
 let angle=-Math.PI/2
 c.textAlign='center';c.textBaseline='middle';c.font='bold 31px Arial'
 entries.forEach(([,n],i)=>{
 if(!n)return
 const span=2*Math.PI*n/total,mid=angle+span/2,r=n===total?0:164
 c.beginPath();c.moveTo(270,270);c.arc(270,270,264,angle,angle+span);c.closePath()
 c.fillStyle=palette[i];c.fill();if(n!==total){c.strokeStyle='white';c.lineWidth=3;c.stroke()}
 if(n/total>=.12){c.fillStyle='#092339';c.fillText(percent(n,total),270+r*Math.cos(mid),270+r*Math.sin(mid))}
 angle+=span
 })
 return canvas.toDataURL('image/png')
}
function prepare({groups,totals=[true,true,true],base,period,mode,scope,count,mobiles,km,colors}){
 const dates=period.map(d=>d.split('-').reverse().join('/')).join(' al ')
 return {scope:scope.toUpperCase(),title:'Estadísticas de salidas',filters:[mode,base||'Todas las bases',dates].join('   /   '),
 summary:[fmt(count)+' salidas',fmt(mobiles)+' participaciones de móviles',fmt(km)+' km'].filter((_,i)=>totals[i]).join('    ·    '),
 sections:groups.map(({title,unit,qty,list})=>{
 const total=list.reduce((a,x)=>a+x[1],0)
 return {title,subtitle:'Total de '+unit+': '+fmt(total)+(qty==null?'':'   ·   Unidades utilizadas: '+fmt(qty))+(list.length>9?'   ·   Gris: resto de categorías':''),
 png:total?chart(list,total,colors):null,
 rows:list.map(([v,n],i)=>[String(v),fmt(n),percent(n,total),total?colors[Math.min(i,8)].slice(1):'EDF3F6'])}
 })}
}
function pdf(r){
 const d=new jsPDF({unit:'mm',format:'a4',compress:true})
 let y=0
 function text(v,x,top,size=10,color=ink,bold=false,align='left'){
 d.setTextColor('#'+color);d.setFont('helvetica',bold?'bold':'normal');d.setFontSize(size);d.text(v,x,top,{align})}
 function page(){
 if(y)d.addPage()
 d.setFillColor('#FFD133');d.rect(15,6,180,2,'F');text('SAMU    /    MARGA MARGA',15,15,10,accent,true)
 text(r.scope,195,15,9,muted,false,'right')
 text(r.title,15,26,20,ink,true);text(r.filters,15,34,10)
 if(r.summary){d.setFillColor('#FFF2BB');d.rect(15,39,180,11,'F');text(r.summary,18,46,11,accent,true)}
 text('Fecha de turno  ·  Uso interno',15,287,9,muted);text(String(d.getNumberOfPages()),195,287,9,muted,true,'right')
 y=r.summary?59:44
 }
 page();if(r.sections.length){d.setFontSize(9);text(d.splitTextToSize(note,177),15,y,9,muted);y+=14}
 for(const g of r.sections){
 const lines=g.rows.map(([name,n,p,c])=>{d.setFont('helvetica','normal');d.setFontSize(9);return [d.splitTextToSize(name,86),n,p,c]})
 const height=lines.reduce((a,[v])=>a+4+v.length*4,0)
 if(y+Math.min(115,26+Math.max(54,height))>277)page()
 function heading(cont){
 text(g.title+(cont?' (continuación)':''),15,y,14,ink,true)
 text(g.subtitle,15,y+6,9,accent);y+=14
 if(!cont&&g.png)d.addImage(g.png,'PNG',15,y,51,51)
 text('Categoría',73,y+2,9,muted,true);text('Cantidad',170,y+2,9,muted,true,'right');text('%',195,y+2,9,muted,true,'right');y+=6
 }
 heading(false);let start=y
 if(!g.png)text('Sin datos de uso o atención',15,y+6,9,muted)
 for(let [names,n,p,c] of lines){
 while(names.length){
 if(y+8>277){page();heading(true);start=y-55}
 const chunk=names.splice(0,Math.floor((277-y-4)/4))
 d.setFillColor('#'+c);d.rect(73,y+2,3,3,'F')
 text(chunk,78,y+5,9);text(n,170,y+5,9,ink,false,'right');text(p,195,y+5,9,accent,true,'right')
 n=p='';y+=4+4*chunk.length;d.setDrawColor('#DCE6EC');d.line(73,y,195,y)
 }}
 y=Math.max(y,start+49)+12
 }
 return d.output('blob')
}
async function word(r){
 const run=(text,size=20,color=ink,bold=false)=>new TextRun({text,size,color,bold,font:'Calibri'})
 const p=(v,size,color,bold,after=70,keepNext=false)=>new Paragraph({children:[typeof v==='string'?run(v,size,color,bold):v],spacing:{before:0,after},keepNext})
 const border={style:BorderStyle.NONE,size:0,color:'FFFFFF'}
 const borders=Object.fromEntries(['top','bottom','left','right','insideHorizontal','insideVertical'].map(k=>[k,border]))
 const table=(widths,rows)=>new Table({width:{size:widths.reduce((a,b)=>a+b),type:WidthType.DXA},columnWidths:widths,borders,rows})
 const cell=(width,children,fill='FFFFFF')=>new TableCell({width:{size:width,type:WidthType.DXA},children,shading:{fill},margins:{top:40,bottom:40,left:65,right:65}})
 const body=[p('SAMU    /    MARGA MARGA      ·      '+r.scope,20,accent,true),p(r.title,40,ink,true),p(r.filters,21),...(r.summary?[new Paragraph({shading:{fill:'FFF2BB'},children:[run(r.summary,23,ink,true)],spacing:{before:70,after:140}})]:[]),...(r.sections.length?[p(note,18,muted,false,190)]:[])]
 for(const g of r.sections){
 body.push(p(g.title,28,ink,true,50,true),p(g.subtitle,19,accent,false,90,true))
 const widths=[280,4160,1020,1040]
 const makeRow=([label,n,v,c],i)=>new TableRow({tableHeader:i===0,cantSplit:label.length<600,children:['',label,n,v].map((x,j)=>cell(widths[j],[p(x,18,i===0?'FFFFFF':j===3?accent:ink,i===0||j===3,0)],!i?ink:!j?c:i%2?'F1F6F8':'FFFFFF'))})
 const data=[['Categoría','Cantidad','%'],...g.rows]
 const image=g.png?p(new ImageRun({type:'png',data:Uint8Array.from(atob(g.png.split(',')[1]),c=>c.charCodeAt(0)),transformation:{width:172,height:172}})):p('Sin datos registrados',18,muted)
 body.push(table([3040,6700],[new TableRow({cantSplit:true,children:[cell(3040,[image]),cell(6700,[table(widths,data.slice(0,9).map(makeRow)),p('',2)])]})]))
 if(data.length>9)body.push(table(widths,[data[0],...data.slice(9)].map(makeRow)))
 body.push(p('',10,ink,false,120))
 }
 const footer=new Footer({children:[new Paragraph({alignment:AlignmentType.RIGHT,children:[run('SAMU Marga Marga    ·    Uso interno    /    ',17,muted),new TextRun({children:[PageNumber.CURRENT]})]})]})
 return Packer.toBlob(new Document({title:r.title,sections:[{properties:{page:{size:{width:11906,height:16838},margin:{left:1020,right:1020,top:950,bottom:1100}}},footers:{default:footer},children:body}]}))
}
export async function download(format,info){
 const r=prepare(info)
 const file=format==='pdf'?pdf(r):await word(r)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file)
 a.download=['SAMU',info.scope,info.base||'Todas-las-bases',...info.period].join('_').replaceAll(' ','-')+'.'+format
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
