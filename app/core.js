export function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function evaluateMath(source) {
  const tokens = String(source).match(/\s*(?:\d+(?:\.\d*)?|\.\d+|(?:sqrt|abs|round|floor|ceil|sin|cos|tan|log|ln|min|max|pi|e)|[()+\-*/%^,])\s*/gi);
  if (!tokens || tokens.join('').replace(/\s/g, '') !== String(source).replace(/\s/g, '')) throw new Error('Use numbers, + − × ÷, parentheses, ^, and supported math functions.');
  const t = tokens.map(x => x.trim().toLowerCase()).filter(Boolean);
  let i = 0;
  const peek = () => t[i];
  const take = () => t[i++];
  const fn = {
    sqrt: Math.sqrt, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil,
    sin: x => Math.sin(x * Math.PI / 180), cos: x => Math.cos(x * Math.PI / 180), tan: x => Math.tan(x * Math.PI / 180),
    log: Math.log10, ln: Math.log, min: Math.min, max: Math.max
  };
  function primary() {
    const token = take();
    if (token === '+') return primary();
    if (token === '-') return -primary();
    if (token === '(') {
      const value = expression();
      if (take() !== ')') throw new Error('Missing closing parenthesis.');
      return value;
    }
    if (token === 'pi') return Math.PI;
    if (token === 'e') return Math.E;
    if (token in fn) {
      if (take() !== '(') throw new Error(`Expected ( after ${token}.`);
      const args = [expression()];
      while (peek() === ',') { take(); args.push(expression()); }
      if (take() !== ')') throw new Error('Missing closing parenthesis.');
      return fn[token](...args);
    }
    if (token === undefined || !Number.isFinite(Number(token))) throw new Error('Check the expression syntax.');
    return Number(token);
  }
  function power() {
    let value = primary();
    if (peek() === '^') { take(); value = value ** power(); }
    return value;
  }
  function term() {
    let value = power();
    while (['*','/','%'].includes(peek())) {
      const op = take(), rhs = power();
      if ((op === '/' || op === '%') && rhs === 0) throw new Error('Cannot divide by zero.');
      value = op === '*' ? value * rhs : op === '/' ? value / rhs : value % rhs;
    }
    return value;
  }
  function expression() {
    let value = term();
    while (peek() === '+' || peek() === '-') {
      const op = take(), rhs = term();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  }
  const result = expression();
  if (i !== t.length) throw new Error('Unexpected part of the expression.');
  if (!Number.isFinite(result)) throw new Error('That calculation is outside the supported range.');
  return result;
}

export function transformText(text, mode = 'count') {
  const value = String(text ?? '');
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  switch (mode) {
    case 'upper': return value.toUpperCase();
    case 'lower': return value.toLowerCase();
    case 'title': return value.toLowerCase().replace(/(^|[\s\-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
    case 'sentence': return value.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase());
    case 'dedupe': return [...new Set(lines)].join('\n');
    case 'sort': return [...lines].sort((a,b) => a.localeCompare(b, undefined, {numeric:true,sensitivity:'base'})).join('\n');
    case 'reverse': return [...value].reverse().join('');
    case 'reverse-lines': return [...lines].reverse().join('\n');
    case 'slug': return value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
    case 'clean': return value.replace(/\r\n?/g,'\n').split('\n').map(line => line.replace(/[\t ]+/g,' ').trim()).filter((line, index, arr) => line !== '' || (index > 0 && arr[index-1] !== '')).join('\n').trim();
    case 'count': return {words:(value.trim().match(/\S+/g)||[]).length,characters:value.length,charactersNoSpaces:value.replace(/\s/g,'').length,lines:value===''?0:lines.length,readingMinutes:Math.max(1,Math.ceil((value.trim().match(/\S+/g)||[]).length/220))};
    default: return value;
  }
}

export const unitGroups = {
  length: {m:1,km:1000,cm:.01,mm:.001,mi:1609.344,yd:.9144,ft:.3048,in:.0254},
  mass: {kg:1,g:.001,mg:.000001,lb:.45359237,oz:.028349523125,tonne:1000},
  volume: {l:1,ml:.001,m3:1000,gal:3.785411784,qt:.946352946,cup:.236588236,tbsp:.0147867648,tsp:.00492892159},
  speed: {'m/s':1,'km/h':1/3.6,mph:.44704,'ft/s':.3048,knot:.514444},
  data: {B:1,KB:1000,MB:1e6,GB:1e9,TB:1e12,KiB:1024,MiB:1048576,GiB:1073741824,TiB:1099511627776},
  time: {ms:.001,s:1,min:60,h:3600,day:86400,week:604800}
};
export const unitLabels = {
  length:['m','km','cm','mm','mi','yd','ft','in'], mass:['kg','g','mg','lb','oz','tonne'],
  volume:['l','ml','m3','gal','qt','cup','tbsp','tsp'], speed:['m/s','km/h','mph','ft/s','knot'],
  data:['B','KB','MB','GB','TB','KiB','MiB','GiB','TiB'], time:['ms','s','min','h','day','week'], temperature:['C','F','K']
};
export function convertUnit(value, from, to, group) {
  const n = safeNumber(value, NaN);
  if (!Number.isFinite(n)) throw new Error('Enter a valid number.');
  if (group === 'temperature') {
    let c = from === 'C' ? n : from === 'F' ? (n-32)*5/9 : n-273.15;
    const out = to === 'C' ? c : to === 'F' ? c*9/5+32 : c+273.15;
    return out;
  }
  const units = unitGroups[group];
  if (!units || !(from in units) || !(to in units)) throw new Error('Unsupported unit pair.');
  return n * units[from] / units[to];
}

export function createPassword(length = 18, options = {}) {
  const groups = [];
  if (options.lower !== false) groups.push('abcdefghijklmnopqrstuvwxyz');
  if (options.upper) groups.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  if (options.numbers) groups.push('0123456789');
  if (options.symbols) groups.push('!@#$%^&*()-_=+[]{};:,.?');
  if (!groups.length) throw new Error('Select at least one character set.');
  const size = Math.max(4, Math.min(128, Math.floor(safeNumber(length,18))));
  const pool = groups.join('');
  const random = new Uint32Array(size);
  const cryptoSource = globalThis.crypto;
  if (cryptoSource?.getRandomValues) cryptoSource.getRandomValues(random);
  else for (let i=0;i<size;i++) random[i] = Math.floor(Math.random()*0xffffffff);
  const chars = Array.from(random, x => pool[x % pool.length]);
  // Ensure the chosen sets are represented at least once.
  groups.forEach((set, index) => { if (index < size) chars[index] = set[random[index] % set.length]; });
  for (let i=chars.length-1;i>0;i--) { const j = random[i] % (i+1); [chars[i],chars[j]]=[chars[j],chars[i]]; }
  return chars.join('');
}

export function csvToJson(csv) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const input = String(csv ?? '').replace(/^\uFEFF/,'');
  for (let i=0;i<input.length;i++) {
    const c=input[i];
    if (quoted) {
      if (c === '"' && input[i+1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted=false;
      else field += c;
    } else if (c === '"') quoted=true;
    else if (c === ',') { row.push(field); field=''; }
    else if (c === '\n') { row.push(field.replace(/\r$/,'')); rows.push(row); row=[]; field=''; }
    else field += c;
  }
  if (field.length || row.length || input.endsWith(',')) { row.push(field.replace(/\r$/,'')); rows.push(row); }
  const nonEmpty = rows.filter(r => r.some(x => x.trim() !== ''));
  if (nonEmpty.length < 2) throw new Error('Add a header row and at least one data row.');
  const headers = nonEmpty[0].map((h,i) => h.trim() || `column_${i+1}`);
  return nonEmpty.slice(1).map(r => Object.fromEntries(headers.map((h,i) => [h, r[i] ?? ''])));
}

export function jsonToCsv(value) {
  const rows = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(rows) || !rows.length || rows.some(x => !x || typeof x !== 'object' || Array.isArray(x))) throw new Error('Enter a non-empty JSON array of objects.');
  const headers = [...new Set(rows.flatMap(x => Object.keys(x)))];
  const quote = v => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s; };
  return [headers.map(quote).join(','),...rows.map(r => headers.map(h => quote(r[h])).join(','))].join('\r\n');
}

export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/,'');
  if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map(x=>x+x).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error('Enter a 3- or 6-digit HEX color.');
  return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16)};
}
export function rgbToHsl({r,g,b}) {
  r/=255;g/=255;b/=255; const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min; let h=0,s=0,l=(max+min)/2;
  if(d!==0){s=d/(1-Math.abs(2*l-1));switch(max){case r:h=((g-b)/d)%6;break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;if(h<0)h+=360;}
  return {h:Math.round(h),s:Math.round(s*100),l:Math.round(l*100)};
}
export function formatDateDiff(a,b) {
  const start=new Date(`${a}T00:00:00Z`),end=new Date(`${b}T00:00:00Z`);
  if(Number.isNaN(start.getTime())||Number.isNaN(end.getTime())) throw new Error('Choose two valid dates.');
  return Math.round((end-start)/86400000);
}
export function escapeHtml(value) { return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
