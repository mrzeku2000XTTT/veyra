import * as k from './src/lib/veyra.server.js';
import * as client from './src/lib/signer.js';
import assert from 'node:assert/strict';
const v={"pub": "03183c6526602f729405187187e47f6d9f697649c7ff7441e77b6acc67287796b1", "address": "kaspatest:qqvrcefxvqhh99q9rpcc0erldk0kjajfcllhgs080d4vceegw7ttzq2uz39u7", "message": "Veyra test vector 1 \u2014 TN10", "sig": "6d30e300ce1241f4a9567280610ff3b0f8c1476fa497a42048d3f4aed921bb21d864c724501ab323ca88429702889616c85a088768783c251bdb4823a3a4a0ae"};const publicKey=v.pub.slice(2);
for(const lib of [k,client]) assert.equal(lib.deriveAddress(publicKey),v.address);
assert(k.verifySignature({publicKey,message:v.message,signature:v.sig}));
assert(!k.verifySignature({publicKey,message:v.message+'!',signature:v.sig}));
console.log('Kaspa Python 2.3.0 interoperability passed');