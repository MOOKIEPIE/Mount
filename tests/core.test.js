import test from 'node:test';
import assert from 'node:assert/strict';
import { features } from '../app/features.js';
import { evaluateMath, transformText, convertUnit, createPassword, csvToJson, jsonToCsv, hexToRgb, rgbToHsl, formatDateDiff } from '../app/core.js';

test('Mount catalog contains more than 100 unique tools',()=>{
  assert.ok(features.length>100);
  assert.equal(new Set(features.map(f=>f.id)).size,features.length);
});

test('calculator respects order of operations and safe math functions',()=>{
  assert.equal(evaluateMath('(18 + 6) * 2'),48);
  assert.equal(evaluateMath('sqrt(81) + 12^2'),153);
  assert.equal(evaluateMath('2 + 3 * 4'),14);
  assert.throws(()=>evaluateMath('1/0'),/divide by zero/i);
  assert.throws(()=>evaluateMath('window.alert(1)'),/numbers|syntax|unexpected/i);
});

test('text utilities count, clean and deduplicate',()=>{
  assert.deepEqual(transformText('hello world\nhello','count'),{words:3,characters:17,charactersNoSpaces:15,lines:2,readingMinutes:1});
  assert.equal(transformText('b\na\nb','dedupe'),'b\na');
  assert.equal(transformText('  Hello   Mount  ','clean'),'Hello Mount');
  assert.equal(transformText('Mount Tools!','slug'),'mount-tools');
});

test('unit conversions cover length and temperature',()=>{
  assert.equal(convertUnit(1,'km','m','length'),1000);
  assert.ok(Math.abs(convertUnit(32,'F','C','temperature'))<1e-9);
});

test('password generator honors length and chosen character classes',()=>{
  const p=createPassword(24,{lower:true,upper:true,numbers:true,symbols:true});
  assert.equal(p.length,24);
  assert.match(p,/[a-z]/);assert.match(p,/[A-Z]/);assert.match(p,/[0-9]/);assert.match(p,/[!@#$%^&*()\-_=+\[\]{};:,.?]/);
});

test('CSV and JSON conversion retain quoted delimiters',()=>{
  const rows=csvToJson('name,note\nMount,"fast, local"\nTools,ready');
  assert.deepEqual(rows,[{name:'Mount',note:'fast, local'},{name:'Tools',note:'ready'}]);
  assert.equal(jsonToCsv(rows),'name,note\r\nMount,"fast, local"\r\nTools,ready');
});

test('color parsing returns RGB and HSL values',()=>{
  assert.deepEqual(hexToRgb('#f00'),{r:255,g:0,b:0});
  assert.deepEqual(rgbToHsl({r:255,g:0,b:0}),{h:0,s:100,l:50});
});

test('date difference is signed and day-accurate',()=>{
  assert.equal(formatDateDiff('2026-01-01','2026-01-11'),10);
  assert.equal(formatDateDiff('2026-01-11','2026-01-01'),-10);
});
