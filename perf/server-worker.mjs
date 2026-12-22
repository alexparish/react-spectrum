/*
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 */

// Runs in its own Node process, forked by server.mjs: loads one snapshot's server
// bundle, warms it up, then measures a turn of renders for each message.

import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {renderToPipeableStream, version} from 'react-dom/server';
import {setImmediate} from 'node:timers/promises';
import {Writable} from 'node:stream';

const [file, name, size, warmupRenders] = process.argv.slice(2);
await import(pathToFileURL(file).href);

// Returns the HTML as a list of chunks. React Router and the Next.js App Router also
// render with renderToPipeableStream in Node.
function render() {
  return new Promise((resolve, reject) => {
    let chunks = [];
    let output = new Writable({
      write(chunk, encoding, done) {
        chunks.push(chunk);
        done();
      },
      final(done) {
        resolve(chunks);
        done();
      }
    });
    let {pipe} = renderToPipeableStream(globalThis.__bench.page(name, Number(size)), {
      onShellReady: () => pipe(output),
      onError: reject
    });
  });
}

// Returns CPU milliseconds per render, for the whole process.
async function turn(renders) {
  let start = process.cpuUsage();
  for (let i = 0; i < renders; i++) {
    await render();
    // Return to the event loop, as a server does between requests.
    await setImmediate();
  }
  let {user, system} = process.cpuUsage(start);
  return (user + system) / 1000 / renders;
}

process.on('message', async renders => process.send(await turn(renders)));
process.on('disconnect', () => process.exit());

await turn(Number(warmupRenders));
let html = Buffer.concat(await render());
process.send({
  react: version,
  rows: html.toString().split('data-record=').length - 1,
  htmlBytes: html.length,
  htmlHash: createHash('sha256').update(html).digest('hex')
});
