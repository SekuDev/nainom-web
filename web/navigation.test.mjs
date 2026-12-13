import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
test('single-element selector is never used as a collection',async()=>{const src=await readFile(new URL('./app.js',import.meta.url),'utf8');assert.doesNotMatch(src,/(?<!\$)\$\(['"][^'"]+['"]\)\.forEach\(/);});
