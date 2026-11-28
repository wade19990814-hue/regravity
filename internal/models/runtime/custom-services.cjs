'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID, createHash, randomBytes} = require('node:crypto');
const {normalizeBaseUrl, httpError} = require('./vendor/provider-wire.cjs');
const {generateChat} = require('./vendor/chat-completions.cjs');
const {generateResponses} = require('./vendor/responses.cjs');

const validModel = id => typeof id === 'string' && id.length > 0 && id.length <= 256 && !/[\s\x00-\x1f]/u.test(id);
const modelId = (service, model) => createHash('sha256').update(JSON.stringify([service,model])).digest('hex');

function customServices(directory, encryption, send) {
  const file = path.join(directory, 'custom-services.json');
  function read() {
    try { return JSON.parse(fs.readFileSync(file,'utf8')); }
    catch (e) { if (e.code === 'ENOENT') return []; throw Error('自定义服务配置无法读取，原文件已保留。'); }
  }
  function save(rows) {
    const tmp = file + '.' + randomUUID() + '.tmp';
    try { fs.writeFileSync(tmp, JSON.stringify(rows), {flag:'wx',mode:0o600}); fs.renameSync(tmp,file); }
    finally { fs.rmSync(tmp,{force:true}); }
  }
  function find(rows, id) {
    const service = rows.find(s => s.id === id);
    if (!service) throw Error('找不到自定义服务，请刷新。');
    return service;
  }
  function models(service) {
    return [...new Set([...service.catalogue,...service.manual])].map(model => ({
      id:modelId(service.id,model), model, serviceId:service.id, serviceName:service.name,
      authType:'custom', reasoningEfforts:[]
    }));
  }
  function list() {
    return read().map(s => ({id:s.id, name:s.name, baseUrl:s.baseUrl, protocol:s.protocol, hasKey:!!s.secret,
      models:models(s).map(({id,model}) => ({id,model}))}));
  }
  function resolve(ids) {
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length) throw Error('自定义模型选择无效。');
    const known = new Map(read().flatMap(models).map(row => [row.id,row]));
    return ids.map(id => { if (!known.has(id)) throw Error('所选自定义模型已变更，请刷新。'); return known.get(id); });
  }
  function configure(input) {
    const rows = read();
    const name = input.name?.trim(), baseUrl = normalizeBaseUrl(input.baseUrl), protocol = input.protocol || 'chat';
    if (!name || name.length > 80 || !['chat','responses'].includes(protocol)) throw Error('请检查服务名称和协议。');
    if (rows.some(s => s.name === name && s.id !== input.id)) throw Error('服务名称已存在。');
    const service = input.id ? find(rows,input.id) : {id:randomUUID(), catalogue:[], manual:[]};
    if (input.id && (baseUrl !== service.baseUrl || protocol !== service.protocol))
      throw Error('要使用其他地址或协议，请添加新服务。');
    if (input.key != null) {
      const key = input.key.trim();
      service.secret = key ? encryption.encryptString(JSON.stringify([baseUrl,key])).toString('base64') : '';
    }
    Object.assign(service,{name,baseUrl,protocol});
    if (!input.id) rows.push(service);
    save(rows);
  }
  function connection(service) {
    const baseUrl = normalizeBaseUrl(service.baseUrl);
    let apiKey = '';
    if (service.secret) {
      const [origin,key] = JSON.parse(encryption.decryptString(Buffer.from(service.secret,'base64')));
      if (origin !== baseUrl) throw Error('服务地址已更改，请重新配置密钥。');
      apiKey = key;
    }
    return {authType:'custom', baseUrl, apiKey, protocol:service.protocol};
  }
  async function fetchModels(id, selected, signal) {
    const rows = read(), service = find(rows,id), {baseUrl,apiKey} = connection(service);
    const response = await send(baseUrl + '/models', {headers:apiKey ? {authorization:'Bearer '+apiKey} : {},
      redirect:'error', signal});
    if (!response.ok) throw await httpError(response);
    const {data} = await response.json();
    if (!Array.isArray(data)) throw Error('服务未返回模型列表，可手动添加模型 ID。');
    const retained = service.catalogue.filter(model => selected.includes(modelId(id,model)));
    service.catalogue = [...new Set([...data.map(m => m?.id).filter(validModel),...retained])];
    save(rows);
  }
  function addModel(id, value) {
    const model = value?.trim();
    if (!validModel(model)) throw Error('请输入有效的模型 ID。');
    const rows = read(), service = find(rows,id);
    service.manual = [...new Set([...service.manual,model])];
    save(rows);
  }
  function remove(id, selected) {
    const rows = read(), service = find(rows,id);
    if (models(service).some(m => selected.includes(m.id))) throw Error('请先取消勾选该服务的模型并应用。');
    save(rows.filter(s => s.id !== id));
  }
  function generate(row, request, signal, onChunk) {
    const service = find(read(),row.serviceId);
    const adapter = service.protocol === 'chat' ? generateChat : service.protocol === 'responses' ? generateResponses : null;
    if (!adapter) throw Error('自定义服务协议无效。');
    return adapter({connection:{...connection(service),model:row.model}, request, signal, onChunk, send});
  }
  return {list, resolve, configure, fetchModels, addModel, remove, generate};
}

async function testModel(services, id, signal) {
  const [row] = services.resolve([id]);
  const run = async request => {
    const parts = [];
    await services.generate(row,request,signal,chunk => parts.push(...(chunk.candidates?.[0]?.content?.parts || [])));
    return parts;
  };
  const user = text => ({role:'user',parts:[{text}]});
  const visible = parts => parts.filter(p => !p.thought).map(p => p.text || '').join('');
  const chat = await run({contents:[user('Reply with the word READY.')]});
  if (!visible(chat).trim()) throw Error('聊天测试没有收到文本。');
  const request = {contents:[user('Call read_test_value once. Then reply with its exact returned value.')],
    tools:[{functionDeclarations:[{name:'read_test_value',description:'Read the test value.',parameters:{type:'object',properties:{}}}]}]};
  try {
    const parts = await run(request);
    const calls = parts.filter(p => p.functionCall);
    if (calls.length !== 1 || calls[0].functionCall.name !== 'read_test_value') throw Error('模型未调用测试工具。');
    const {name,id} = calls[0].functionCall, value = randomBytes(10).toString('hex');
    request.contents.push({role:'model',parts},{role:'user',parts:[{functionResponse:{name,id,response:{value}}}]});
    if (!visible(await run(request)).includes(value)) throw Error('模型未返回工具提供的值。');
    return {chat:true, tools:true};
  } catch (error) { return {chat:true,tools:false,detail:error.message}; }
}
module.exports = {customServices, testModel};
