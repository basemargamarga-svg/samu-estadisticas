export function range(mode,month,year,start,end){
 if(mode==='Mensual'){
  if(!/^\d{4}-\d{2}$/.test(month))return null
  const date=new Date(month+'-01T00:00:00Z')
  date.setUTCMonth(date.getUTCMonth()+1,0)
  return [month+'-01',date.toISOString().slice(0,10)]
 }
 if(mode==='Anual')return /^[1-9]\d{3}$/.test(year)?[year+'-01-01',year+'-12-31']:null
 return start&&end&&start<=end?[start,end]:null
}
export const percent=(n,t)=>!t?'—':n&&n/t<.0005?'<0,1 %':n<t&&n/t>.9995?'>99,9 %':(100*n/t).toLocaleString('es-CL',{maximumFractionDigits:1})+' %'
export function summarize(rows,meds){
 const patients=rows.filter(r=>r.paciente!=='Sin paciente')
 function group(title,key,unit='salidas',source=rows){
  let counts=new Map()
  for(let r of source){
   let val=typeof key==='function'?key(r):r[key]
   for(let v of [val].flat())counts.set(v??'Sin dato',(counts.get(v??'Sin dato')||0)+1)
  }
  return {title,unit,list:[...counts].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),'es',{numeric:true}))}
 }
 const ages=r=>r.edad==null||!r.unidad_edad?'Sin dato':r.edad+' '+(r.edad===1?({'Años':'año','Meses':'mes','Días':'día'}[r.unidad_edad]):r.unidad_edad.toLowerCase())
 const drug=(r,m)=>Number(r.farmacos?.[m])||0
 let totals=meds.map(m=>[m,rows.reduce((a,r)=>a+drug(r,m),0)])
 return [
 group('Base de la salida','base'),group('Turno','turno'),group('Comuna','comuna'),group('Tipo de paciente','paciente'),
 group('Edad de pacientes',ages,'pacientes',patients),group('Género','genero','pacientes',patients),
 group('Clave',r=>'Clave '+r.clave),group('Prioridad','prioridad'),
 group('Observación diagnóstica','diagnosticos','observaciones'),group('Tipo de traslado','traslado'),
 group('Condición de traslado','condicion'),group('Destino','destinos','destinos'),
 group('Móvil','moviles','participaciones'),group('Tipo de móvil','tipos_movil','selecciones'),
 {title:'Consumo por presentación',unit:'unidades',list:totals},
 ...totals.map(([m,qty])=>{let n=rows.filter(r=>drug(r,m)>0).length;return {title:m,unit:'salidas',qty,list:[['Con uso registrado',n],['Sin uso registrado',rows.length-n]]}})
 ]
}
export function generalGroups(data,meds){
 const keys=['base','turno','comuna','paciente','edad','genero','clave','prioridad','diagnosticos','traslado','condicion','destinos','moviles','tipos_movil']
 const groups=summarize([],meds)
 for(const [key,label,n] of data.grupos){
  const i=keys.indexOf(key)
  if(i>=0)groups[i].list.push([label,n])
 }
 for(const g of groups.slice(0,keys.length))g.list.sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),'es',{numeric:true}))
 meds.forEach((name,i)=>{
  const [qty,n]=data.meds[name]||[0,0]
  groups[14].list[i][1]=qty
  groups[15+i].qty=qty
  groups[15+i].list=[['Con uso registrado',n],['Sin uso registrado',data.total-n]]
 })
 return groups
}
