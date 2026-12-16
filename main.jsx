import {Brand,Ambulance} from './Identity.jsx'
import DeleteAll from './DeleteAll.jsx'
import {download} from './reports.mjs'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {createClient} from '@supabase/supabase-js'
import options from './options.json'
import './style.css'
const url=import.meta.env.VITE_SUPABASE_URL
const key=import.meta.env.VITE_SUPABASE_ANON_KEY
const db=createClient(url,key,{auth:{persistSession:false,detectSessionInUrl:false}})
async function result(q){let {data,error}=await q;if(error)throw Error('No se pudo completar la operación. Revisa la conexión y los permisos.');return data}
function Input({name,label,opts,type='text',...props}){return <label>{label}{opts?<select required name={name} {...props}><option value="">Seleccionar…</option>{opts.map(x=><option key={x}>{x}</option>)}</select>:<input name={name} type={type} required {...props}/>}</label>}
function Form({submit,children,title}){
const [busy,B]=state(false),[msg,M]=state('')
return <form onInput={()=>M('')} onSubmit={async e=>{e.preventDefault();if(busy)return;let f=e.currentTarget;B(true);M('');try{M(await submit(Object.fromEntries(new FormData(f)),f))}catch(err){M(err instanceof TypeError?'No se pudo conectar. Comprueba tu conexión.':err.message)}finally{B(false)}}}>{children}<button className="primary" disabled={busy}>{busy?'Procesando…':title}</button>{msg&&<output role="status">{msg}</output>}</form>}
function Account({action,onLogin,onCreated,target}){
const login=action==='ingresar',profile=['crear','solicitar'].includes(action)
const [visible,V]=state(false)
return <Form title={{ingresar:'Iniciar sesión  →',solicitar:'Enviar solicitud',crear:'Crear cuenta',restablecer:'Restablecer contraseña'}[action]} submit={async({confirmar,...fields},f)=>{
if(!login&&confirmar!==fields.clave)throw Error('Las contraseñas no coinciden.')
if(target){fields.usuario=target;if(!confirm('¿Restablecer la contraseña de @'+target+'?'))return 'Sin cambios.'}
let token=(await db.auth.getSession()).data.session?.access_token||key
let res=await fetch(url+'/functions/v1/cuentas',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...fields,accion:action})})
let data=await res.json()
if(!res.ok)throw Error(data.estado==='pendiente'?'Tu solicitud está pendiente de aprobación.':data.estado==='rechazado'?'Solicitud rechazada. Consulta al administrador.':data.error||'No fue posible completar la solicitud.')
f.reset();V(false);onCreated?.()
if(login){await result(db.auth.setSession(data));let p=await result(db.from('funcionarios').select('nombre,usuario,rol,estamento').single());onLogin(p);return ''}
return action==='solicitar'?'Solicitud enviada. Espera la aprobación de un administrador o supervisor.':profile?'Cuenta activa de '+(fields.rol==='supervisor'?'supervisor':'usuario normal')+'.':'Contraseña actualizada.'
}}>
{profile&&<><Input name="nombre" label="Nombre y apellido" maxLength={100}/><Input name="estamento" label="Estamento" opts={['TENS','Enfermero']}/></>}
{action==='crear'&&<><label>Tipo de cuenta<select name="rol" defaultValue="funcionario" required><option value="funcionario">Usuario normal</option><option value="supervisor">Supervisor</option></select></label><p>El usuario normal ve sus propias estadísticas. El supervisor ve todas las estadísticas y puede gestionar cuentas, incluso crear otros supervisores. Solo el administrador puede eliminar todas las salidas.</p></>}
<Input defaultValue={target} readOnly={!!target} name="usuario" label="Usuario" placeholder="nombre.apellido" autoCapitalize="none" autoComplete="username" pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,49}" title="Entre 3 y 50 caracteres, sin espacios ni tildes"/>
<Input name="clave" label={action==='restablecer'?'Nueva contraseña':'Contraseña'} type={visible?'text':'password'} autoComplete={login?'current-password':'new-password'} minLength={4} placeholder="Mínimo 4 caracteres"/>
{!login&&<Input name="confirmar" label="Confirmar contraseña" type={visible?'text':'password'} autoComplete="new-password" minLength={4}/>}
<small>{login?'Tras 5 intentos fallidos en 15 minutos, espera a que venza el bloqueo.':'Mínimo 4 caracteres. Para mayor seguridad usa una clave larga y única.'}</small>
<label className="check"><input type="checkbox" checked={visible} onChange={()=>V(!visible)}/> Mostrar contraseña</label></Form>}

function Directory({revision,isAdmin}){
 const [list,L]=state([]),[busy,B]=state(true),[message,M]=state(''),[query,Q]=state('')
 const roles={administrador:'Administrador',supervisor:'Supervisor',funcionario:'Usuario normal'}
 const seq=React.useRef(0)
 async function refresh(note=''){
  const id=++seq.current
  B(true);M(note)
  try{
   const rows=await result(db.rpc(isAdmin?'directorio_funcionarios':'funcionarios_activos_reset'))
   if(id===seq.current)L(rows)
  }catch{if(id===seq.current){L([]);M(note+' No se pudo cargar el listado. Intenta actualizar.')}}finally{if(id===seq.current)B(false)}
 }
 useEffect(()=>{refresh();return ()=>{seq.current++}},[revision])
 async function change(a){
  const grant=a.rol==='funcionario'
  if(!confirm((grant?'¿Dar':'¿Quitar')+' permisos de supervisor a '+a.nombre+' (@'+a.usuario+')? '+(grant?'Podrá ver todas las estadísticas y gestionar cuentas.':'Volverá a ser usuario normal.')))return
  B(true)
  try{await result(db.rpc('cambiar_supervision',{cuenta:a.id,otorgar:grant}));await refresh(a.nombre+' ahora tiene el rol de '+(grant?'supervisor':'usuario normal')+'.')}
  catch{await refresh('No se confirmó el cambio. Revisa el rol actual.')}
 }
 const filtered=list.filter(a=>[a.nombre,a.usuario,a.estamento,roles[a.rol]].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 return <section><h2>Cuentas de funcionarios ({list.length})</h2>
 <label>Buscar por nombre, usuario, estamento o rol<input type="search" value={query} onChange={e=>Q(e.target.value)}/></label>
 <button disabled={busy} onClick={()=>refresh()}>{busy?'Consultando…':'Actualizar cuentas'}</button>
 {message&&<p role="status">{message}</p>}
 {!busy&&!filtered.length&&!message&&<p>Sin coincidencias.</p>}
 {filtered.map(a=><article key={a.id} style={{borderTop:'1px solid #38516a',marginTop:12,display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
 <div><strong>{a.nombre}</strong> · @{a.usuario}<br/>{a.estamento||'Sin estamento'} · <strong>{roles[a.rol]}</strong> · {a.activo?'Activa':a.estado==='pendiente'?'Pendiente':a.estado==='rechazado'?'Rechazada':'Inactiva'}</div>
 {a.activo&&a.estado==='activo'&&a.rol==='funcionario'&&<details style={{width:'100%',margin:'6px 0',padding:14}}><summary>Restablecer contraseña de @{a.usuario}</summary><Account action="restablecer" target={a.usuario}/></details>}
 {isAdmin&&a.activo&&a.estado==='activo'&&['funcionario','supervisor'].includes(a.rol)&&<button disabled={busy} onClick={()=>change(a)}>{a.rol==='supervisor'?'Quitar permisos de supervisor':'Dar permisos de supervisor'}</button>}
 </article>)}</section>
}
function Admin({isAdmin}){
const [revision,bump]=state(0),reload=()=>bump(x=>x+1)
let [rows,R]=state([]),[msg,M]=state(''),[busy,B]=state(false)
async function load(args){B(true);M('');try{if(args){await result(db.rpc('revisar_solicitud',args));reload()}R(await result(db.rpc('solicitudes_pendientes')))}catch(e){M(e.message)}finally{B(false)}}
useEffect(()=>{load()},[])
return <><section><h2>Solicitudes pendientes</h2><p>Administradores y supervisores pueden aprobar o rechazar solicitudes. Pulsa Actualizar para consultar las nuevas.</p>{msg|| (busy?'Consultando…':!rows.length?'Sin solicitudes pendientes.':rows.map(r=><article key={r.cuenta}>{r.nombre} · {r.estamento} · {r.usuario}{[true,false].map(v=><button key={String(v)} onClick={()=>{if(confirm((v?'¿Aprobar':'¿Rechazar')+' a '+r.usuario+'?'))load({cuenta:r.cuenta,aprobar:v})}}>{v?'Aprobar':'Rechazar'}</button>)}</article>))}<button disabled={busy} onClick={()=>load()}>Actualizar</button></section>
<details><summary>Crear cuenta activa</summary><Account action="crear" onCreated={reload}/></details><Directory revision={revision} isAdmin={isAdmin}/></>}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function Multi({list,label,name}){
let [q,Q]=state(''),[arr,A]=state([])
return <div className="multi"><strong>{label}</strong>{list.length>10&&<input type="search" aria-label={'Buscar '+label} placeholder="Buscar…" value={q} onChange={e=>Q(e.target.value)}/>}
<div className="choices">{list.filter(x=>arr.includes(x)||norm(x).includes(norm(q))).map(x=><label key={x} className="check"><input type="checkbox" name={name} value={x} checked={arr.includes(x)} onChange={e=>A(e.target.checked?[...arr,x]:arr.filter(y=>x!==y))}/>{x}</label>)}</div>{name!=='tipos_movil'&&<input placeholder="Otro (opcional)" aria-label={'Otro '+label} name={name+'Extra'}/>}<small>{arr.join(' · ')}</small></div>}
const bases=['Base Satélite Belloto Sur','Base Marga Marga']
const meds=['Diazepam 10 mg','Fentanilo 0,1 mg','Fentanilo 0,5 mg','Ketamina 500 mg','Midazolam 5 mg','Midazolam 50 mg','Morfina 10 mg']
function categoriaEdad(valor,unidad){
 if(valor===''||!Number.isInteger(Number(valor))||Number(valor)<0)return ''
 const n=Number(valor)
 if(unidad==='Días')return n<=28?'Neonatal':n<=365?'Pediátrico':''
 if(unidad==='Meses'&&n>0)return n<180?'Pediátrico':'Adulto'
 if(unidad==='Años'&&n>0)return n<15?'Pediátrico':'Adulto'
 return ''
}
function EdadPaciente(){
 const [sin,setSin]=state(false),[edad,setEdad]=state(''),[unidad,setUnidad]=state('Años')
 const tipo=sin?'Sin paciente':categoriaEdad(edad,unidad)
 return <>
 <div style={{gridColumn:'1 / -1'}}>
 <label className="check"><input type="checkbox" checked={sin} onChange={e=>setSin(e.target.checked)}/>Sin paciente</label>
 {!sin&&<div className="grid">
 <Input type="number" name="edad" label="Edad" min={unidad==='Días'?0:1} max={unidad==='Días'?365:undefined} step="1" value={edad} onChange={e=>setEdad(e.target.value)}/>
 <Input name="unidad_edad" label="Unidad de edad" opts={options.Unidad} value={unidad} onChange={e=>setUnidad(e.target.value)}/>
 </div>}
 <input type="hidden" name="paciente" value={tipo}/>
 <output aria-live="polite">Tipo de paciente · {tipo||(edad==='0'?'Indica la edad en días o meses':unidad==='Días'&&Number(edad)>365?'Usa meses o años':'Ingresa la edad y la unidad')}</output>
 {!sin&&<p>Hasta 28 días, usa días. Desde 29 días hasta los 14 años corresponde a pediátrico. Desde 15 años corresponde a adulto.</p>}
 </div>
 {sin?<input type="hidden" name="genero" value="No aplica"/>:<Input name="genero" label="Género" opts={options.Genero}/>}
 </>
}
function Registro({p}){
let [values,S]=state({}),[rev,K]=state(0)
let sel=(name,k,label=k)=><Input name={name} label={label} opts={options[k]}/>
async function save(d,f){
if(d.paciente!=='Sin paciente'){
 d.paciente=categoriaEdad(d.edad,d.unidad_edad)
 if(!d.paciente)throw Error('Revisa la edad y su unidad.')
}
let fd=new FormData(f);delete d.z17na;delete d.z8na
for(let k of ['diagnosticos','destinos','moviles','tipos_movil']){
let extra=d[k+'Extra']?.trim();delete d[k+'Extra'];d[k]=fd.getAll(k);if(extra&&!d[k].includes(extra))d[k].push(extra)
if(!d[k].length)throw Error('Falta seleccionar una opción en '+k.replace('_',' '))}
d.farmacos={};meds.forEach(m=>{if(+d[m])d.farmacos[m]=+d[m];delete d[m]})
if(+d.km_llegada<+d.km_salida)throw Error('Revisa el kilometraje de llegada.')
d.x8=d.x8.trim();d.motivo=d.motivo.trim().toUpperCase()
if(!d.x8||!d.motivo)throw Error('Revisa X-8 y motivo.')
if(d.destinos.includes('Sin traslado')&&d.destinos.length>1)throw Error('Revisa los destinos seleccionados.')
let same=await result(db.from('salidas').select('id').eq('fecha_turno',d.fecha_turno).eq('x8',d.x8).limit(1))
if(same.length&&!confirm('Ya registraste ese X-8 en la misma fecha. ¿Guardar otra salida?'))return 'Sin cambios.'
await result(db.from('salidas').insert(d));K(rev+1);S({});return 'Salida guardada en Supabase. Puedes registrar otra salida.'}
return <Form submit={save} title="Guardar salida"><div key={rev} onChange={e=>{let t=e.target;S({...values,[t.name]:t.type==='checkbox'?t.checked:t.value})}}>
<fieldset className="bases"><legend>Base de la salida</legend><div>{bases.map(base=><label key={base}><input type="radio" name="base" value={base} required/>{base}</label>)}</div></fieldset>
<section><h2>01　Turno y despacho</h2><div className="grid">{sel('turno','Turno')}<Input type="date" name="fecha_turno" label="Fecha de inicio del turno"/><Input name="x8" label="X-8"/>{sel('comuna','Comuna')}{sel('prioridad','Prioridad')}<Input label="Responsable" value={p.nombre} readOnly/></div><Input name="motivo" label="Motivo de despacho" placeholder="Omite datos identificatorios del paciente"/></section>
<section><h2>02　Paciente y atención</h2><div className="grid"><EdadPaciente/>{sel('clave','Clave')}{values.clave==='1'&&sel('corpuls','Corpuls','Corpuls y resultado')}</div><Multi list={options.Diagnóstico} label="Observación diagnóstica según FAP" name="diagnosticos"/></section>
<section><h2>03　Traslado</h2><div className="grid">{sel('traslado','Traslado','Tipo de traslado')}{sel('condicion','Condición')}</div><Multi list={options.Destino} label="Destino" name="destinos"/></section>
<section><h2>04　Móviles y recorrido</h2><Multi list={options.Móvil} name="moviles" label="Móvil"/><Multi list={options.Tipo} name="tipos_movil" label="Tipo de móvil"/><div className="grid">{['z17','z8'].map(k=><div key={k}><Input type="time" name={k} label={'Z-'+k.slice(1)} disabled={values[k+'na']||false}/><label className="check"><input type="checkbox" name={k+'na'} value="1"/>Sin hora registrada</label></div>)}<Input name="km_salida" type="number" min="0" step="any" label="Km de salida"/><Input name="km_llegada" type="number" min="0" step="any" label="Km de llegada"/></div>{values.km_llegada&&values.km_salida&&<p>{+(values.km_llegada-values.km_salida).toFixed(2)} km recorridos</p>}</section>
<details><summary>05　Fármacos controlados · Opcional</summary><div className="grid">{meds.map(m=><Input key={m} label={m} name={m} type="number" min="0" max="6" required={false}/>)}</div></details></div></Form>}
import {range,percent,summarize,generalGroups} from './metrics.mjs'
import './stats.css'
import './identity.css'
const colors=['#ffd133','#6aaaff','#ff8387','#7fddcf','#d5abff','#ffad61','#9ed8ff','#badc71','#9baabc']
function mileage(rows,aggregate){
 const sums=new Map()
 if(!aggregate)for(const r of rows){
  const vehicle=r.moviles[0]
  sums.set(vehicle,(sums.get(vehicle)||0)+(Number(r.km_llegada)-Number(r.km_salida)))
 }
 const list=(aggregate||[...sums]).map(([name,n])=>[name,+Number(n).toFixed(2)])
 list.sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'es',{numeric:true}))
 return {title:'Kilómetros recorridos por móvil',unit:'km',list}
}
function Pie({group}){
 const {title,list,unit,qty}=group
 const [expanded,E]=state(false)
 const total=list.reduce((a,x)=>a+x[1],0)
 const caption=(unit==='km'?total.toLocaleString('es-CL',{maximumFractionDigits:2}):total)+' '+(total===1?({salidas:'salida',pacientes:'paciente',observaciones:'observación',destinos:'destino',participaciones:'participación',selecciones:'selección',unidades:'unidad'}[unit]||unit):unit)
 const fold=list.length>9
 const slices=fold?[...list.slice(0,8),['Resto ('+(list.length-8)+')',list.slice(8).reduce((a,x)=>a+x[1],0)]]:list
 let offset=0
 function legend([name,n],i){return <div className="legend" key={i}><em style={{background:colors[Math.min(i,8)]}}/><div>{name}</div><data>{unit==='km'?n.toLocaleString('es-CL')+' km':n}</data><b>{percent(n,total)}</b></div>}
 return <section className="pie"><h3>{title}</h3>
 <div className="caption">{caption}{qty!=null?' · '+qty+(qty===1?' unidad utilizada':' unidades utilizadas'):''}</div>
 {total>0?<svg viewBox="0 0 200 200" role="img" aria-label={title+' · '+caption}>{slices.map(([label,n],i)=>{
 if(!n)return null
 const start=offset, a=n/total*2*Math.PI;offset+=a
 const xy=(angle,r)=>[100+Math.sin(angle)*r,100-Math.cos(angle)*r]
 const [x,y]=xy(start+a/2,61)
 return <g key={i}><title>{label+' · '+n+' · '+percent(n,total)}</title>{n===total?<circle cx="100" cy="100" r="98" fill={colors[i]}/>:<path d={'M100 100 L'+xy(start,98)+' A98 98 0 '+(a>Math.PI?1:0)+' 1 '+xy(offset,98)+' Z'} fill={colors[i]} stroke="#11243a" strokeWidth="1.3"/>}{n/total>=.105&&<text x={n===total?100:x} y={n===total?100:y} textAnchor="middle" dominantBaseline="central">{percent(n,total)}</text>}</g>})}</svg>:<p>{qty==null&&unit==='unidades'?'Sin consumo registrado.':'Sin datos para esta categoría.'}</p>}
 {slices.map(legend)}
 {fold&&<><button className="link" onClick={()=>E(!expanded)} aria-expanded={expanded}>{expanded?'Ocultar detalle':'Desglosar el resto'}</button><div className="remaining" hidden={!expanded}>{list.slice(8).map((v,i)=>legend(v,i+8))}</div></>}
 </section>
}
function Stats({canViewAll}){
 const [all,setAll]=state(canViewAll)
 const scope=all?'Todas las salidas':'Mis registros'
 const [excluded,exclude]=state([])
 const [exporting,busyExport]=state(''),[exportError,failExport]=state('')
 async function exportFile(format){
 busyExport(format);failExport('')
 try{await download(format,{groups:selectedGroups,totals:summaryItems.map(t=>!excluded.includes(t)),base,period,mode,scope,count,mobiles,km,colors})}
 catch(error){console.error(error);failExport('No se pudo crear el archivo. Intenta de nuevo.')}
 finally{busyExport('')}
 }
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})
 const [base,B]=state(''),[mode,F]=state('Mensual'),[month,D]=state(today.slice(0,7)),[year,Y]=state(today.slice(0,4)),[start,S]=state(today.slice(0,7)+'-01'),[end,T]=state(today)
 const [loaded,L]=state({}),period=range(mode,month,year,start,end)
 const id=JSON.stringify([base,period,all])
 useEffect(()=>{
 let live=true
 if(!period)return
 L({})
 ;(async()=>{
 if(all){
  const data=await result(db.rpc('estadisticas_con_km',{desde:period[0],hasta:period[1],sede:base||null}))
  if(live)L({id,data})
  return
 }
 let rows=[]
 while(live){
 let q=db.from('salidas').select('base,turno,comuna,prioridad,paciente,edad,unidad_edad,genero,clave,diagnosticos,traslado,condicion,destinos,moviles,tipos_movil,km_salida,km_llegada,farmacos').gte('fecha_turno',period[0]).lte('fecha_turno',period[1]).order('id').range(rows.length,rows.length+499)
 if(base)q=q.eq('base',base)
 const page=await result(q)
 rows.push(...page)
 if(page.length<500)break
 }
 if(live)L({id,rows})
 })().catch(e=>{if(live)L({id,error:e.message})})
 return()=>{live=false}
 },[id])
 const rows=loaded.id===id?loaded.rows:null
 const data=loaded.id===id?loaded.data:null
 const count=all?data?.total:rows?.length
 const message=!period?'Selecciona un período válido. La fecha de inicio debe ser anterior o igual al término.':(loaded.id===id&&loaded.error)||(count==null?'Consultando salidas…':!count?'No hay salidas registradas en este período.':'')
 const groups=count?(all?generalGroups(data,meds):summarize(rows,meds)):[]
 if(count)groups.splice(14,0,mileage(rows,all?data.km_movil:null))
 const summaryItems=['Total de salidas','Participaciones de móviles','Kilómetros']
 const items=[...summaryItems,...groups.map(g=>g.title)]
 const selectedGroups=groups.filter(g=>!excluded.includes(g.title))
 const selectedCount=items.filter(t=>!excluded.includes(t)).length
 const date=s=>s.split('-').reverse().join('/')
 const km=all?data?.km:rows?.reduce((a,r)=>a+(r.km_llegada-r.km_salida),0)
 const mobiles=all?data?.moviles:rows?.reduce((a,r)=>a+r.moviles.length,0)
 function csv(){
 const lines=[['Grupo','Categoría','Cantidad','Total de referencia','Porcentaje','Unidad'],['Total','Salidas',count],['Total','Participaciones de móviles',mobiles],['Total','Kilómetros',km.toFixed(2).replace('.',',')]]
 for(let {list,title,unit} of groups){
 const total=list.reduce((a,x)=>a+x[1],0)
 for(let [v,n] of list)lines.push([title,v,n,total,total?(100*n/total).toFixed(4).replace('.',',')+'%':'',unit])
 }
 const content=lines.map((line,i)=>[...(i?[scope,...period,base||'Todas']:['Alcance','Desde','Hasta','Base filtrada']),...line].map(v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+content],{type:'text/csv;charset=utf-8'}));a.download=(all?'general-':'personal-')+'salidas-'+period.join('_')+'-'+(base||'ambas')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 return <div className="dashboard">
 <section className="filters">{canViewAll&&<div className="modes" style={{marginBottom:16}}><button aria-pressed={all} onClick={()=>setAll(true)}>Todas las salidas</button><button aria-pressed={!all} onClick={()=>setAll(false)}>Mis salidas</button></div>}<div className="modes">{['Mensual','Anual','Entre fechas'].map(x=><button key={x} aria-pressed={mode===x} onClick={()=>F(x)}>{x}</button>)}</div>
 <div className="controls"><label>Base<select value={base} onChange={e=>B(e.target.value)}><option value="">Todas las bases</option>{bases.map(x=><option key={x}>{x}</option>)}</select></label>
 {mode==='Mensual'?<Input type="month" label="Mes" value={month} onChange={e=>D(e.target.value)}/>:mode==='Anual'?<Input type="number" min="1000" max="9999" label="Año" value={year} onChange={e=>Y(e.target.value)}/>:<><Input type="date" label="Desde" value={start} onChange={e=>S(e.target.value)}/><Input type="date" label="Hasta" value={end} onChange={e=>T(e.target.value)}/></>}</div></section>
 {message?<p role="status">{message}</p>:<>
 <h2>{base||'Todas las bases'}</h2><p>{scope} por fecha de turno · {date(period[0])} al {date(period[1])}</p>
 <div className="totals">{[[count,'Salidas'],[mobiles,'Participaciones de móviles'],[+km.toFixed(2),'Kilómetros']].map(([v,k])=><div key={k}><strong>{v.toLocaleString('es-CL')}</strong>{k}</div>)}</div>
 <p>Edad y género excluyen las salidas sin paciente. En diagnósticos, destinos, móviles y tipos de móvil, el porcentaje se calcula sobre el total de opciones marcadas.</p>
 <style>{'@media print{.reportOptions{display:none}}'}</style><details className="reportOptions"><summary>Elegir ítems para Word y PDF · {selectedCount} de {items.length}</summary>
 <div className="exports"><button onClick={()=>exclude([])}>Seleccionar todo</button><button onClick={()=>exclude(items)}>Desmarcar todo</button></div>
 {[[0,3,'Resumen'],[3,18,'Estadísticas'],[18,items.length,'Medicamentos controlados']].map(([from,to,title])=><div key={title}><h3>{title}</h3>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:10}}>
 {items.slice(from,to).map(t=><label key={t} className="check"><input type="checkbox" checked={!excluded.includes(t)} onChange={e=>exclude(e.target.checked?excluded.filter(x=>x!==t):[...excluded,t])}/>{t}</label>)}</div></div>)}
 </details>
 {!selectedCount&&<p role="status">Selecciona al menos un ítem para descargar Word o PDF.</p>}
 <div className="exports">{[['docx','Word'],['pdf','PDF']].map(([ext,name])=><button key={ext} disabled={!!exporting||!selectedCount} onClick={()=>exportFile(ext)}>{exporting===ext?'Preparando…':'Descargar '+name}</button>)}<button onClick={csv}>Descargar CSV</button><button onClick={()=>window.print()}>Imprimir</button></div>{exportError&&<output role="alert">{exportError}</output>}
 <div className="pies">{groups.slice(0,15).map(g=><Pie key={g.title+id} group={g}/>)}</div>
 <h2>Medicamentos controlados</h2><p>El consumo compara unidades registradas. Cada presentación muestra el porcentaje de salidas con y sin uso registrado.</p>
 <div className="pies">{groups.slice(15).map(g=><Pie key={g.title+id} group={g}/>)}</div></>}
 </div>
}



function SearchX8(){
 const [value,V]=state(''),[date,D]=state(''),[busy,B]=state(false),[answer,A]=state(null)
 async function search(e){
  e.preventDefault()
  if(busy||!value.trim())return
  B(true);A(null)
  try{
   const found=await result(db.rpc('existe_salida_x8',{codigo:value.trim(),fecha:date||null}))
   if(typeof found!=='boolean')throw Error()
   A({found})
  }catch{A({error:true})}finally{B(false)}
 }
 return <section><h2>Consultar una salida por X-8</h2>
 <p>Busca el código completo en ambas bases, incluidas las salidas registradas por otros funcionarios. Si el X-8 se repite, agrega la fecha de inicio del turno.</p>
 <form onSubmit={search}>
 <Input name="codigo" label="X-8" type="search" value={value} onChange={e=>{V(e.target.value);A(null)}} disabled={busy} autoComplete="off" maxLength={128}/>
 <Input name="fecha" label="Fecha de inicio del turno (opcional)" type="date" required={false} disabled={busy} value={date} onChange={e=>{D(e.target.value);A(null)}}/>
 <button className="primary" disabled={busy||!value.trim()}>{busy?'Buscando…':'Buscar salida'}</button>
 <div aria-live="polite">{answer&&(answer.error?<output>No se pudo consultar el sistema. Vuelve a intentarlo.</output>:<output>
 <strong style={{color:answer.found?'#72f5d2':'#ffda63'}}>{answer.found?'Salida registrada':'Sin coincidencias'}</strong><br/>
 {answer.found?'Ya existe al menos una salida con el X-8 ':'No se encontró ninguna salida con el X-8 '}<b>{value.trim()}</b>{date?' para el turno del '+date.split('-').reverse().join('/'):' en todo el historial'}.
 </output>)}</div>
 </form></section>
}
function MyAccount({profile}){
 const [show,toggle]=state(false)
 const type=show?'text':'password'
 return <section><h2>Cambiar contraseña</h2><p>Usuario · {profile.usuario}</p>
 <Form title="Guardar nueva contraseña" submit={async({actual,nueva,repetir},form)=>{
  if(nueva!==repetir)throw Error('Las contraseñas nuevas no coinciden.')
  if(actual===nueva)throw Error('Elige una contraseña diferente a la actual.')
  if(new TextEncoder().encode(nueva).length>72||!nueva.trim())throw Error('Usa una contraseña de hasta 72 bytes que no sea solo espacios.')
  const token=(await db.auth.getSession()).data.session?.access_token
  if(!token)throw Error('Vuelve a ingresar.')
  const res=await fetch(url+'/functions/v1/cuentas',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({accion:'cambiar',usuario:profile.usuario,clave:actual,nueva})})
  const data=await res.json()
  if(!res.ok)throw Error(data.error||'No se pudo actualizar la contraseña.')
  form.reset();toggle(false)
  const session=await db.auth.setSession(data)
  if(session.error)return 'Contraseña actualizada. Vuelve a ingresar con tu nueva clave.'
  return 'Contraseña actualizada. Usa la nueva contraseña la próxima vez que ingreses.'
 }}>
 <input hidden readOnly autoComplete="username" value={profile.usuario}/>
 <Input label="Contraseña actual" type={type} name="actual" autoComplete="current-password"/>
 <Input label="Nueva contraseña" type={type} name="nueva" minLength={4} placeholder="Mínimo 4 caracteres" autoComplete="new-password"/>
 <Input label="Confirmar nueva contraseña" type={type} name="repetir" minLength={4} autoComplete="new-password"/>
 <label className="check"><input type="checkbox" checked={show} onChange={()=>toggle(!show)}/> Mostrar contraseñas</label>
 </Form></section>
}
function App(){
let [p,P]=state(null),[page,G]=state('Nueva salida'),[signup,A]=state(false)
const canViewAll=['administrador','supervisor'].includes(p?.rol)
const statsName=canViewAll?'Estadísticas':'Mis estadísticas'
return <><header><Brand/>{p&&<button onClick={async()=>{if(confirm('¿Cerrar sesión y descartar datos sin guardar?')){P(null);G('Nueva salida');await db.auth.signOut({scope:'local'})}}}>Cerrar sesión</button>}</header>
{!p?<main><aside><small>ATENCIÓN PREHOSPITALARIA</small><h1>Estadísticas<br/>de salidas<span>.</span></h1><p>Registro de atenciones y actividad de los móviles de Marga Marga y Satélite Belloto Sur.</p><Ambulance/></aside><section><h2>{signup?'Solicitar cuenta':'Acceso de funcionarios'}</h2><p>{signup?'Un administrador o supervisor revisará tu solicitud.':'Ingresa con tu usuario de la base.'}</p><Account key={String(signup)} action={signup?'solicitar':'ingresar'} onLogin={P}/><button className="link" onClick={()=>A(!signup)}>{signup?'Volver al inicio de sesión':'Solicitar una cuenta'}</button></section></main>:<>
<h1>{page}</h1><p>{p.nombre} · {p.estamento} · {p.rol}</p><nav>{['Nueva salida','Buscar X-8',statsName,...(canViewAll?['Funcionarios']:[]),'Mi cuenta'].map(x=><button key={x} aria-pressed={x===page} onClick={()=>G(x)}>{x}</button>)}</nav>
<div hidden={page!=='Nueva salida'}><Registro p={p}/></div>{page==='Buscar X-8'&&<SearchX8/>}{page==='Mi cuenta'&&<MyAccount profile={p}/>}{page===statsName&&<Stats canViewAll={canViewAll}/>}{page==='Funcionarios'&&canViewAll&&<><Admin isAdmin={p.rol==="administrador"}/>{p.rol==='administrador'&&<DeleteAll db={db}/>}</>}</>}</>}
createRoot(document.getElementById('root')).render(<App/>)
