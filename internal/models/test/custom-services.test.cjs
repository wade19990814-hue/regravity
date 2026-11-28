'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {customServices} = require('../runtime/custom-services.cjs');
const {groupId, resolveVariant} = require('../runtime/vendor/native-models.cjs');

test('same model ID on two services retains separate routes, selections and credentials after restart', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'regravity-custom-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const encryption = {encryptString:s => Buffer.from(s),decryptString:b => b.toString()};
  const urls = [];
  const send = async (url,options) => {
    urls.push(url);
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.authorization,url.startsWith('https://one.test/') ? 'Bearer one-key' : 'Bearer two-key');
    if (url.endsWith('/models')) return Response.json({data:[{id:'sample'}]});
    const event = url.endsWith('/responses') ? {type:'response.completed',response:{status:'completed',output:[]}} :
      {choices:[{index:0,delta:{content:'OK'},finish_reason:'stop'}]};
    return new Response('data: '+JSON.stringify(event)+'\n\n');
  };
  const store = customServices(dir,encryption,send);
  store.configure({name:'One',baseUrl:'https://one.test/v1',key:'one-key'});
  store.configure({name:'Two',baseUrl:'https://two.test/v1',protocol:'responses',key:'two-key'});
  const [one,two] = store.list();
  assert.equal(one.protocol,'chat');
  await store.fetchModels(one.id,[]);
  store.addModel(two.id,'sample');
  const services = store.list(), ids = services.map(s => s.models[0].id);
  assert.notEqual(ids[0],ids[1]);
  assert.doesNotMatch(JSON.stringify(services),/one-key|two-key|secret/);
  const reopened = customServices(dir,encryption,send);
  const rows = reopened.resolve(ids);
  for (const row of rows) {
    assert.equal(resolveVariant(groupId(row),rows).connectionId,row.id);
    await reopened.generate(row,{contents:[{role:'user',parts:[{text:'hello'}]}]},undefined,() => {});
  }
  assert.deepEqual(urls,['https://one.test/v1/models','https://one.test/v1/chat/completions','https://two.test/v1/responses']);
  assert.throws(() => reopened.remove(one.id,ids),/取消勾选/);
  reopened.remove(one.id,[]);
  assert.throws(() => reopened.resolve(ids),/已变更/);
});
