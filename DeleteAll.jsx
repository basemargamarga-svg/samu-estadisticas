import React,{useState} from 'react'
export default function DeleteAll({db}){
 const [review,setReview]=useState(null),[text,setText]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
 function reset(){setText('');setReview(null);setMessage('')}
 async function request(remove){
  if(busy||remove&&(!review?.total||text!=='ELIMINAR TODAS'))return
  setBusy(true);setMessage('')
  try{
   const {data,error}=await db.rpc('gestion_borrado_salidas',remove?{firma:review.firma,confirmacion:text}:{})
   reset()
   if(error){setMessage(error.message.includes('CAMBIARON_SALIDAS')?'El listado cambió. Se canceló la eliminación. Revisa el total actualizado.':error.code==='42501'?'Solo un administrador activo puede realizar esta operación.':'No se pudo confirmar el resultado. Vuelve a consultar el total.');return}
   if(remove)setMessage('Salidas eliminadas: '+data.eliminadas+'.')
   else if(data.total)setReview(data)
   else setMessage('No hay salidas guardadas.')
  }catch{reset();setMessage('No se pudo confirmar el resultado. Consulta el total antes de volver a intentar.')}
  finally{setBusy(false)}
 }
 return <section className="danger"><h2>Administrar salidas</h2>
 <p>Esta acción incluye ambas bases, todos los funcionarios y todas las fechas. Las cuentas se conservan.</p>
 {!review?<button className="warn" disabled={busy} onClick={()=>request(false)}>Eliminar todas las salidas</button>:<>
 <strong role="alert">Se {review.total===1?'eliminará 1 salida':'eliminarán '+review.total+' salidas'} de forma permanente. No se puede deshacer desde la aplicación.</strong>
 <label>Escribe <code>ELIMINAR TODAS</code> para confirmar<input autoComplete="off" value={text} disabled={busy} onChange={e=>setText(e.target.value)}/></label>
 <div className="exports"><button disabled={busy} onClick={reset}>Cancelar</button><button className="warn" disabled={busy||text!=='ELIMINAR TODAS'} onClick={()=>request(true)}>Confirmar eliminación definitiva</button></div></>}
 {busy&&<p role="status">Procesando…</p>}{message&&<output role="status">{message}</output>}</section>
}
