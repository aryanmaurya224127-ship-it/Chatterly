import net from 'node:net';
export async function getNextAvailablePort(startPort = 5001) {
 let candidate=Number(startPort)||5001;
 while(candidate<=65535){
  const available=await new Promise(resolve=>{const server=net.createServer();server.once('error',()=>resolve(false));server.once('listening',()=>server.close(()=>resolve(true)));server.listen(candidate,'::');});
  if(available)return candidate;candidate++;
 }
 throw new Error('No available TCP port found');
}
