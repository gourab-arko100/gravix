import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';

export default async function startProductionServer(){
 const url='http://localhost:3217';
 const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','localhost','--port','3217'],{stdio:'inherit'});
 const stop=()=>{server.kill()};
 let launchError:Error|undefined;
 server.on('error',error=>{launchError=error});
 try{
  const deadline=Date.now()+60000;
  while(Date.now()<deadline){
   if(launchError)throw launchError;
   if(server.exitCode!==null)throw new Error('The production server exited. Build GRAVIX and check port 3217.');
   const response=await fetch(url,{signal:AbortSignal.timeout(1000)}).catch(()=>null);
   if(response?.ok){
    await response.body?.cancel();
    return stop;
   }
   await delay(200);
  }
  throw new Error('Timed out waiting for the GRAVIX production server.');
 }catch(error){
  stop();
  throw error;
 }
}
