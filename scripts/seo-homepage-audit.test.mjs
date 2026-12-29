import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const description = 'Find El Paso lawyers, compare legal professionals, explore local legal resources, and make informed decisions about your legal needs.';
const canonical = 'https://www.elpasosbestlawyers.com/';
function checkHead(html) {
  const head = html.split('</head>')[0];
  const tags = [...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]);
  for (const [key,name] of [['name','description'],['property','og:description'],['name','twitter:description']]) {
    const found=tags.filter(tag=>new RegExp('\\b'+key+'="'+name+'"').test(tag));
    assert.equal(found.length,1,name);
    assert.ok(found[0].includes('content="'+description+'"'),name);
  }
  const canon=[...head.matchAll(/<link\b[^>]*\brel="canonical"[^>]*>/g)];
  assert.equal(canon.length,1);
  assert.ok(canon[0][0].includes('href="'+canonical+'"'));
  assert.equal([...head.matchAll(/<link\b[^>]*\brel="apple-touch-icon"[^>]*>/g)].length,1);
  assert.match(head,/<link\s+rel="apple-touch-icon"\s+sizes="180x180"\s+href="\/apple-touch-icon\.png"\s*\/?\s*>/);
  assert.match(head,/<meta\s+name="robots"\s+content="index, follow, max-image-preview:large"/);
}
function checkImages(root) {
  const webp = readFileSync(join(root,'logo-header-168.webp'));
  assert.equal(webp.toString('ascii',0,4),'RIFF');
  assert.equal(webp.toString('ascii',8,12),'WEBP');
  // Parse the dimensions of the lossless WEBP chunk, even if an extended header precedes it.
  let chunk=12, found=false;
  while(chunk+8<=webp.length) {
    const name=webp.toString('ascii',chunk,chunk+4), bytes=webp.readUInt32LE(chunk+4);
    assert.ok(chunk+8+bytes<=webp.length,'Invalid WebP chunk');
    if(name==='VP8L') {
      assert.equal(webp[chunk+8],0x2f);
      const bits=webp.readUInt32LE(chunk+9);
      assert.equal((bits&0x3fff)+1,168);
      assert.equal(((bits>>>14)&0x3fff)+1,168);
      found=true;break;
    }
    chunk+=8+bytes+(bytes%2);
  }
  assert.ok(found,'Missing lossless WebP image');
  assert.ok(webp.length<=65*1024,'Header emblem exceeded image budget');
  const png=readFileSync(join(root,'apple-touch-icon.png'));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),180);
  assert.equal(png.readUInt32BE(20),180);
}
test('homepage audit source: accurate metadata, original hero and optimized brand assets',()=>{
  assert.ok(description.length<=150);
  checkHead(readFileSync('index.html','utf8'));
  const index=readFileSync('src/pages/Index.tsx','utf8');
  assert.ok(index.includes('description: "'+description+'"'));
  const hero=readFileSync('src/components/Hero.tsx','utf8');
  assert.match(hero,/hero-franklin-star\.webp/);
  assert.match(hero,/<img src="\/logo-header-168\.webp"[^>]*width=\{56\} height=\{56\} loading="eager"/);
  assert.ok(!hero.includes('loading="lazy"'),'Do not lazy-load the above-the-fold emblem');
  checkImages('public');
  console.log('PASS: Homepage description, social metadata, canonical, eager emblem and branded icons.');
});
test('homepage audit build: exact published assets and metadata',()=>{
  checkHead(readFileSync('dist/index.html','utf8'));
  checkImages('dist');
  for(const name of ['logo-header-168.webp','apple-touch-icon.png']) assert.deepEqual(readFileSync(join('dist',name)),readFileSync(join('public',name)));
  assert.ok(statSync('dist/logo.png').size>0,'Original logo used elsewhere must remain');
  const clients=readdirSync('dist/assets').filter(name=>name.endsWith('.js'));
  assert.ok(clients.some(name=>readFileSync(join('dist/assets',name),'utf8').includes('/logo-header-168.webp')),'Built client does not reference optimized emblem');
  const sitemap=readFileSync('dist/sitemap.xml','utf8');
  const urls=[...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(m=>m[1].trim());
  assert.ok(urls.includes(canonical),'Canonical homepage missing from sitemap');
  assert.equal(new Set(urls).size,urls.length,'Duplicate sitemap URLs');
  console.log('PASS: Built homepage metadata, public icons, optimized client reference and sitemap; '+urls.length+' URLs.');
});
