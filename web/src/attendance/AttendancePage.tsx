import "./attendance.css";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

type Session = { id:string; aulaId:string; fecha:string; estado:"ABIERTA"|"CERRADA"; abiertaEn:string; cerradaEn?:string|null };
type RecordItem = { id:string; sesionId:string; estudianteId:string; estado:AttendanceState; registradaEn:string };
type AttendanceState = "PRESENTE"|"ATRASO"|"FALTA_JUSTIFICADA"|"FALTA_INJUSTIFICADA"|"PERMISO";
type Member = { id:string; displayName:string; role:string };
const states: {value:AttendanceState;label:string}[] = [
 {value:"PRESENTE",label:"Present"},{value:"ATRASO",label:"Late"},{value:"FALTA_JUSTIFICADA",label:"Excused absence"},{value:"FALTA_INJUSTIFICADA",label:"Unexcused absence"},{value:"PERMISO",label:"Permission"}
];
const api = import.meta.env.VITE_ATT_API_URL ?? "/api/att";
const aul = import.meta.env.VITE_AUL_API_URL ?? "/api/aul";
async function request<T>(url:string, init?:RequestInit):Promise<T>{const r=await fetch(url,{...init,credentials:"include",headers:{"Content-Type":"application/json",Accept:"application/json",...init?.headers}});if(!r.ok)throw new Error(r.status===409?"The session has changed. Refresh and try again.":"The request failed. Check your connection and retry.");return r.status===204?undefined as T:r.json() as Promise<T>}
export function AttendancePage(){
 const {id=""}=useParams(); const qc=useQueryClient(); const [date,setDate]=useState(new Date().toISOString().slice(0,10)); const [closing,setClosing]=useState(false);
 const sessionQuery=useQuery({queryKey:["attendance","session",id,date],queryFn:({signal})=>request<Session>(api+"/v1/sesiones?classroomId="+encodeURIComponent(id)+"&date="+date,{signal})});
 const session=sessionQuery.data;
 const rosterQuery=useQuery({queryKey:["classrooms",id,"members"],queryFn:({signal})=>request<Member[]>(aul+"/"+encodeURIComponent(id)+"/members",{signal})});
 const recordsQuery=useQuery({queryKey:["attendance","records",session?.id],enabled:Boolean(session?.id),queryFn:({signal})=>request<RecordItem[]>(api+"/v1/sesiones/"+session!.id+"/asistencias",{signal})});
 const records=recordsQuery.data??[];
 const recordByStudent=useMemo(()=>new Map(records.map(r=>[r.estudianteId,r])),[records]);
 const openMutation=useMutation({mutationFn:()=>request<Session>(api+"/v1/sesiones",{method:"POST",body:JSON.stringify({aulaId:id,fecha:date})}),onSuccess:s=>{qc.setQueryData(["attendance","session",id,date],s);}});
 const markMutation=useMutation({mutationFn:(input:{sesionId:string;estudianteId:string;estado:AttendanceState})=>request<RecordItem>(api+"/v1/asistencias",{method:"POST",body:JSON.stringify(input)}),onMutate:async input=>{await qc.cancelQueries({queryKey:["attendance","records",input.sesionId]});const key=["attendance","records",input.sesionId];const previous=qc.getQueryData<RecordItem[]>(key)??[];qc.setQueryData<RecordItem[]>(key,[...previous.filter(x=>x.estudianteId!==input.estudianteId),{id:"pending-"+input.estudianteId,...input,registradaEn:new Date().toISOString()}]);return {key,previous};},onError:(_e,_v,ctx)=>{if(ctx)qc.setQueryData(ctx.key,ctx.previous);},onSettled:(_d,_e,v)=>{if(v)void qc.invalidateQueries({queryKey:["attendance","records",v.sesionId]});}});
 const closeMutation=useMutation({mutationFn:()=>request<Session>(api+"/v1/sesiones/"+session!.id+"/cierre",{method:"POST"}),onSuccess:s=>{qc.setQueryData(["attendance","session",id,date],s);setClosing(false);}});
 const teacherView=true;
 const error=sessionQuery.error??rosterQuery.error??recordsQuery.error??openMutation.error??markMutation.error??closeMutation.error;
 return <div className="attendance-page"><Link to={"/classrooms/"+encodeURIComponent(id)}>← Classroom</Link><p className="eyebrow">ATTENDANCE</p><h1>Class attendance</h1><p className="muted">Attendance timestamps are assigned by the server. The browser clock is never used to record attendance.</p>
 <div className="attendance-toolbar"><label>Class date <input type="date" value={date} onChange={e=>setDate(e.target.value)} disabled={Boolean(session?.estado==="ABIERTA")}/></label>{session&&<span className={"session-state "+(session.estado==="ABIERTA"?"is-open":"")}>{session.estado==="ABIERTA"?"Session open":"Session closed"}</span>}</div>
 {error&&<div role="alert" className="attendance-error">{error.message}<button onClick={()=>{void sessionQuery.refetch();if(session)void recordsQuery.refetch();}}>Retry</button></div>}
 {sessionQuery.isLoading?<p role="status">Loading attendance session…</p>:!session?<section className="card inside"><h2>No session found</h2><p>Open an attendance session to start taking attendance.</p><button disabled={!teacherView||openMutation.isPending} onClick={()=>openMutation.mutate()}>Open session</button></section>:<>
 <section className="card inside"><div className="attendance-toolbar"><div><h2>{session.fecha}</h2><p className="muted">Opened: <time dateTime={session.abiertaEn}>{new Date(session.abiertaEn).toLocaleString()}</time></p></div>{session.estado==="ABIERTA"&&<button disabled={closeMutation.isPending||closing} onClick={()=>setClosing(true)}>Close session</button>}</div>
 {closing&&<div role="alertdialog" aria-modal="true" aria-labelledby="close-title"><h3 id="close-title">Close attendance session?</h3><p>You will no longer be able to record attendance in this session.</p><button onClick={()=>setClosing(false)}>Cancel</button><button disabled={closeMutation.isPending} onClick={()=>closeMutation.mutate()}>Confirm close</button></div>}</section>
 <section className="card inside"><div className="attendance-toolbar"><h2>Students</h2><span>{rosterQuery.data?.length??0} students</span></div>{rosterQuery.isLoading?<p role="status">Loading classroom members…</p>:rosterQuery.data?.filter(m=>m.role!=="TEACHER").map(student=>{const record=recordByStudent.get(student.id);return <div className="attendance-row" key={student.id}><strong>{student.displayName}</strong>{session.estado==="ABIERTA"?<select aria-label={"Attendance for "+student.displayName} value={record?.estado??""} disabled={markMutation.isPending} onChange={e=>markMutation.mutate({sesionId:session.id,estudianteId:student.id,estado:e.target.value as AttendanceState})}><option value="" disabled>Not recorded</option>{states.map(s=><option value={s.value} key={s.value}>{s.label}</option>)}</select>:<span>{record?states.find(s=>s.value===record.estado)?.label:"Not recorded"}</span>}</div>})}</section>
 <p className="muted">A student without an explicit record is shown as “Not recorded”; it is not automatically marked absent.</p>
 </>}
 </div>
}
