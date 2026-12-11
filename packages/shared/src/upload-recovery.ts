export type UploadAcknowledgement = { state:string;nextPart:number;expiresAt:number;size:number };
type Recovery = { inspect:()=>Promise<UploadAcknowledgement>;pause:()=>Promise<void>;now?:()=>number };
const stopped=(s:UploadAcknowledgement,now:number)=>['failed','deleting'].includes(s.state)||s.expiresAt<=now;

// Retries never replace an acknowledged part. The server remains authoritative.
export async function sendPartWithRecovery(part:number,send:()=>Promise<unknown>,recovery:Recovery) {
  let shouldSend=true;
  for(let attempt=0;attempt<5;attempt++){
    if(shouldSend){try{await send();return;}catch{/* A response can be lost after commit. */}}
    const state=await recovery.inspect();
    if(state.state==='ready'||(state.state==='pending'&&state.nextPart===part+1))return;
    if(stopped(state,(recovery.now??Date.now)()))throw new Error('La carga falló o caducó. Limpia la carga pendiente antes de volver a intentarlo.');
    if(state.nextPart!==part||!['pending','writing'].includes(state.state))throw new Error('La carga cambió. Actualiza tu biblioteca antes de continuar.');
    shouldSend=state.state==='pending';await recovery.pause();
  }
  throw new Error('No pudimos confirmar la carga. Revisa tu conexión y actualiza la biblioteca; no se sobrescribió el archivo.');
}
export async function completeWithRecovery(complete:()=>Promise<unknown>,recovery:Recovery) {
  let shouldSend=true;
  for(let attempt=0;attempt<5;attempt++){
    if(shouldSend){try{await complete();return;}catch{/* Check durable state before repeating completion. */}}
    const state=await recovery.inspect();if(state.state==='ready')return;
    if(stopped(state,(recovery.now??Date.now)()))throw new Error('La carga no pudo completarse. Revisa las cargas pendientes de tu biblioteca.');
    shouldSend=state.state==='pending';await recovery.pause();
  }
  throw new Error('Tu archivo sigue pendiente de confirmación. Actualiza la biblioteca en un momento antes de subirlo otra vez.');
}
