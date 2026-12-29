import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:5173,strictPort:true}});
process.env.CLOUD_TEST='1';process.argv[2]='http://127.0.0.1:5173';
try{await import('./discovery.mjs')}finally{server.httpServer.close()}
