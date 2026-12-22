/*
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 */

import {buildPath} from './build.mjs';
import {fileURLToPath} from 'node:url';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import path from 'node:path';
import {setTimeout} from 'node:timers/promises';
import {sizes} from './scenarios.mjs';
import {trimmedMean} from './report.mjs';

const worker = fileURLToPath(new URL('server-worker.mjs', import.meta.url));

// Enough for the optimizing compiler to settle. The runner's --warmup trials follow.
const warmupRenders = 300;
// Within a trial the arms take short turns, so slow periods on the machine affect both.
const turnsPerTrial = 10;
const rendersPerTurn = 3;
// Stops a render that never finishes. Warming up at the largest --scale takes about a minute.
const replyTimeout = 5 * 60 * 1000;

async function reply(child) {
  let waiting = new AbortController();
  let {signal} = waiting;
  try {
    return await Promise.race([
      once(child, 'message', {signal}).then(([message]) => message),
      once(child, 'exit', {signal}).then(([code, killedBy]) => {
        throw new Error(
          `The server rendering process exited early (${killedBy ?? code}). See its output above.`
        );
      }),
      setTimeout(replyTimeout, null, {signal}).then(() => {
        throw new Error('The server rendering process stopped responding.');
      })
    ]);
  } finally {
    waiting.abort();
  }
}

// The Node counterpart of opening pages and measuring trials in runner.mjs. Every
// block starts a new process per arm. Both stay alive while trials alternate in ABBA
// order, and only one of them renders at a time.
export async function measureServerTrials(builds, scenario, arms, block, options, samples, signal) {
  let name = scenario.id.slice(scenario.fixture.length + 1);
  let size = sizes[scenario.fixture] * options.scale;
  let children = {};
  let rendered = {};
  try {
    for (let arm of arms) {
      let file = path.join(buildPath(builds[arm].name), 'server/server.js');
      children[arm] = fork(worker, [file, name, size, warmupRenders], {
        // React is loaded from node_modules, not bundled.
        env: {...process.env, NODE_ENV: 'production'},
        signal
      });
      // Aborting reports an error on both children, but only one may be awaited.
      children[arm].on('error', () => {});
    }
    // Warming up is not measured, so both arms can do it at once.
    let ready = await Promise.all(arms.map(arm => reply(children[arm])));
    for (let [i, arm] of arms.entries()) {
      let {react, rows, ...html} = ready[i];
      if (react !== builds[arm].versions.react || rows !== size) {
        throw new Error('Server version/fixture verification failed.');
      }
      rendered[arm] = html;
    }
    for (let trial = -options.warmup; trial < options.samples; trial++) {
      let order = (trial + options.warmup) % 2 ? [...arms].reverse() : arms;
      let turns = Object.fromEntries(arms.map(arm => [arm, []]));
      for (let turn = 0; turn < turnsPerTrial; turn++) {
        for (let arm of turn % 2 ? [...order].reverse() : order) {
          children[arm].send(rendersPerTurn);
          turns[arm].push(await reply(children[arm]));
        }
      }
      for (let [position, arm] of trial < 0 ? [] : order.entries()) {
        samples.push({
          scenario: scenario.id,
          arm,
          block,
          trial,
          position,
          ...rendered[arm],
          turns: turns[arm],
          metrics: {serverCpu: trimmedMean(turns[arm])}
        });
      }
    }
  } finally {
    for (let child of Object.values(children)) {
      child.kill();
    }
  }
}
