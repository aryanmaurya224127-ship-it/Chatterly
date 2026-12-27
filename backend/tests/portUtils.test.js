import assert from 'node:assert/strict';
import net from 'node:net';
import { test } from 'node:test';
import { getNextAvailablePort } from '../utils/port.js';
test('finds the next available port when starting port is occupied',async()=>{
 const server=net.createServer();await new Promise(resolve=>server.listen(4100,resolve));
 try{const port=await getNextAvailablePort(4100);assert.equal(port,4101);}finally{await new Promise((resolve,reject)=>server.close(err=>err?reject(err):resolve()));}
});
test('rejects invalid range when no ports are available',async()=>{await assert.rejects(getNextAvailablePort(65536),/No available TCP port found/);});
