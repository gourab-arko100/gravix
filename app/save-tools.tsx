'use client';
import {useRef,useState} from 'react';
import {blank,importSave,type Save} from '../game/save';

export default function SaveTools({save,onChange}:{save:Save;onChange:(next:Save)=>void}){
 const file=useRef<HTMLInputElement>(null);
 const [notice,setNotice]=useState(''),[pending,setPending]=useState<Save|null>(null),[confirmReset,setConfirmReset]=useState(false);
 function exportSave(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(save,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='gravix-save.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function load(){
  const selected=file.current?.files?.[0];if(!selected)return;
  try{
   if(selected.size>200000)throw new Error('Save exceeds the 200 KB limit.');
   setPending(importSave(await selected.text()));setConfirmReset(false);setNotice('');
  }catch(error){setNotice(error instanceof Error?error.message:'Save import failed.')}
  finally{if(file.current)file.current.value=''}
 }
 return <div className="save-tools">
  <button onClick={exportSave}>Export save</button><button onClick={()=>file.current?.click()}>Import save</button>
  <input ref={file} type="file" accept=".json,application/json" hidden onChange={()=>void load()}/>
  <button onClick={()=>{setConfirmReset(true);setPending(null);setNotice('')}}>Reset campaign save</button>
  {(pending||confirmReset)&&<><p>{pending?'Replace this browser’s campaign save with the imported file?':'Reset this browser’s campaign, daily records, and preferences?'}</p><button onClick={()=>{onChange(pending??blank);setPending(null);setConfirmReset(false);setNotice(pending?'Save imported.':'Campaign save reset.')}}>Confirm {pending?'import':'reset'}</button><button onClick={()=>{setPending(null);setConfirmReset(false)}}>Cancel</button></>}
  {notice&&<p role="status">{notice}</p>}
 </div>;
}
