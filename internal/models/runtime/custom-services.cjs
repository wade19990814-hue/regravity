'use strict';
const {providerError, atomicWrite} = require('./diagnostics.cjs');
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID, createHash, randomBytes} = require('node:crypto');
const {normalizeBaseUrl, httpError} = require('./vendor/provider-wire.cjs');
const {generateChat} = require('./vendor/chat-completions.cjs');
const {generateResponses} = require('./vendor/responses.cjs');
const {generateAnthropic, ANTHROPIC_VERSION} = require('./vendor/anthropic.cjs');
const {contextTokensOf, CUSTOM_CONTEXT_TOKENS, MIN_CONTEXT_TOKENS, MAX_CONTEXT_TOKENS} = require('./vendor/native-models.cjs');
const {customEfforts, validEffort} = require('./vendor/reasoning.cjs');

const PROTOCOLS = ['chat', 'responses', 'anthropic'];

const validModel = id => typeof id === 'string' && id.length > 0 && id.length <= 256 && !/[\s\x00-\x1f]/u.test(id);
const modelId = (service, model) => createHash('sha256').update(JSON.stringify([service,model])).digest('hex');

function reportedEfforts(model) {
  const reasoning = model.capabilities?.reasoning;
  const levels = model.supported_reasoning_levels ?? reasoning?.effort;
  if (reasoning?.supported === false) return [];
  if (!Array.isArray(levels)) return undefined;
  const efforts = levels.map(level => typeof level === 'string' ? level : level?.effort);
  if (efforts.every(validEffort)) return [...new Set(efforts.filter(effort => effort !== 'default'))];
}

function modelPresentation(service, model) {
  const saved = Object.hasOwn(service.presentation || {}, model) ? service.presentation[model] : null;
  const alias = typeof saved?.alias === 'string' ? saved.alias : '';
  const showProvider = typeof saved?.showProvider === 'boolean' ? saved.showProvider : null;
  const separator = model.indexOf('/');
  const provider = separator > 0 && separator < model.length - 1 ? model.slice(0, separator) : '';
  const name = alias || (provider ? model.slice(separator + 1) : model);
  const displayName = provider && showProvider !== false ? provider + '/' + name
    : showProvider === true ? name + ' · ' + service.name : name;
  return {alias, showProvider, displayName};
}

function customServices(directory, encryption, send) {
  const file = path.join(directory, 'custom-services.json');
  function sendRequest(url, options) {
    return send(url, {...options, headers:{...options.headers, 'user-agent':'Regravity'}});
  }
  function read() {
    try {
      const rows = JSON.parse(fs.readFileSync(file,'utf8'));
      if (!Array.isArray(rows) || !rows.every(s => s && typeof s.id === 'string' &&
          typeof s.name === 'string' && typeof s.baseUrl === 'string' && PROTOCOLS.includes(s.protocol) &&
          Array.isArray(s.catalogue) && s.catalogue.every(validModel) && Array.isArray(s.manual) && s.manual.every(validModel))) {
        throw Error('Invalid service data');
      }
      return rows;
    }
    catch (e) { if (e.code === 'ENOENT') return []; throw Error('自定义服务配置无法读取，原文件已保留。'); }
  }
  function save(rows) {
    atomicWrite(file, JSON.stringify(rows), { mode: 0o600 });
  }
  function find(rows, id) {
    const service = rows.find(s => s.id === id);
    if (!service) throw providerError('service_changed');
    return service;
  }
  function models(service) {
    return [...new Set([...service.catalogue,...service.manual])].map(model => ({
      id:modelId(service.id,model), model, serviceId:service.id, serviceName:service.name, baseUrl:service.baseUrl,
      authType:'custom',
      reasoningEfforts: Object.hasOwn(service.reasoning || {}, model) ? service.reasoning[model] : customEfforts(model),
      defaultEffort: Object.hasOwn(service.reasoningDefaults || {}, model) ? service.reasoningDefaults[model] : undefined,
      ...modelPresentation(service, model),
      contextTokens: contextTokensOf(service.overrides?.[model]) || contextTokensOf(service.windows?.[model]) || CUSTOM_CONTEXT_TOKENS
    }));
  }
  function list() {
    return read().map(s => ({id:s.id, name:s.name, baseUrl:s.baseUrl, protocol:s.protocol, hasKey:!!s.secret,
      models:models(s).map(({id,model,contextTokens,alias,showProvider,displayName,reasoningEfforts,defaultEffort}) => ({id,model,contextTokens,alias,showProvider,displayName,reasoningEfforts,defaultEffort,
        automaticContext: contextTokensOf(s.windows?.[model]) || CUSTOM_CONTEXT_TOKENS,
        overrideContext: contextTokensOf(s.overrides?.[model])}))}));
  }
  function resolve(ids, previouslySelected = []) {
    if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length) throw providerError('model_selection');
    const known = new Map(read().flatMap(models).map(row => [row.id,row]));
    if (ids.some(id => !known.has(id) && !previouslySelected.includes(id))) throw providerError('model_selection');
    return ids.filter(id => known.has(id)).map(id => known.get(id));
  }
  function configure(input) {
    const rows = read();
    const name = input.name?.trim(), baseUrl = normalizeBaseUrl(input.baseUrl), protocol = input.protocol || 'chat';
    if (!name || name.length > 80 || !PROTOCOLS.includes(protocol)) throw providerError('service_settings');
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
      if (origin !== baseUrl) throw providerError('service_address');
      apiKey = key;
    }
    return {authType:'custom', baseUrl, apiKey, protocol:service.protocol};
  }
  async function fetchModels(id, selected, signal) {
    const rows = read(), service = find(rows,id), {baseUrl,apiKey} = connection(service);
    const headers = service.protocol === 'anthropic'
      ? { 'anthropic-version': ANTHROPIC_VERSION, ...(apiKey ? { 'x-api-key': apiKey } : {}) }
      : (apiKey ? { authorization: 'Bearer ' + apiKey } : {});
    const response = await sendRequest(baseUrl + '/models', {headers,
      redirect:'error', signal});
    if (!response.ok) throw await httpError(response);
    const {data} = await response.json();
    if (!Array.isArray(data)) throw Error('服务未返回模型列表，可手动添加模型 ID。');
    const retained = service.catalogue.filter(model => selected.includes(modelId(id,model)));
    service.catalogue = [...new Set([...data.map(m => m?.id).filter(validModel),...retained])];
    const windows = new Map(Object.entries(service.windows || {}));
    const reasoning = new Map(Object.entries(service.reasoning || {}));
    const defaults = new Map(Object.entries(service.reasoningDefaults || {}));
    for (const m of data) {
      if (!validModel(m?.id)) continue;
      const tokens = contextTokensOf(m.context_window) || contextTokensOf(m.context_length) || contextTokensOf(m.max_model_len);
      if (tokens) windows.set(m.id,tokens);
      const efforts = reportedEfforts(m);
      if (efforts !== undefined) reasoning.set(m.id,efforts);
      if (validEffort(m.default_reasoning_level)) defaults.set(m.id,m.default_reasoning_level);
      else if (efforts !== undefined || m.default_reasoning_level === null) defaults.delete(m.id);
    }
    service.windows = Object.fromEntries(service.catalogue.filter(model => windows.has(model)).map(model => [model,windows.get(model)]));
    const known = new Set([...service.catalogue,...service.manual]);
    service.reasoning = Object.fromEntries([...reasoning].filter(([model]) => known.has(model)));
    service.reasoningDefaults = Object.fromEntries([...defaults].filter(([model]) => known.has(model)));
    save(rows);
  }
  function updateModel(service, model, {contextTokens:context, alias, showProvider}) {
    if (context !== undefined) {
      if (context === null) {
        if (service.overrides) delete service.overrides[model];
      } else {
        const tokens = contextTokensOf(context);
        if (!tokens) throw providerError('context_length', {params:{min:MIN_CONTEXT_TOKENS, max:MAX_CONTEXT_TOKENS}});
        service.overrides = {...service.overrides, [model]:tokens};
      }
    }
    if (alias !== undefined || showProvider !== undefined) {
      const current = modelPresentation(service,model);
      const name = alias === undefined ? current.alias : typeof alias === 'string' ? alias.trim() : null;
      const show = showProvider === undefined ? current.showProvider : showProvider;
      if (name === null || name.length > 80 || /[\x00-\x1f\x7f]/u.test(name) || (show !== null && typeof show !== 'boolean')) {
        throw providerError('model_selection');
      }
      if (name || show !== null) service.presentation = {...service.presentation,[model]:{alias:name,showProvider:show}};
      else if (service.presentation) delete service.presentation[model];
    }
  }
  function addModel(id, value, contextTokens, {alias, showProvider} = {}) {
    const model = value?.trim();
    if (!validModel(model)) throw Error('请输入有效的模型 ID。');
    const rows = read(), service = find(rows,id);
    updateModel(service,model,{contextTokens,alias,showProvider});
    if (!service.catalogue.includes(model) && !service.manual.includes(model)) service.manual.push(model);
    save(rows);
  }
  function configureModels(id, changes) {
    const rows = read(), service = find(rows,id);
    const known = new Set([...service.catalogue,...service.manual]);
    if (!Array.isArray(changes) || !changes.length) throw providerError('model_selection');
    for (const change of changes) {
      if (!known.delete(change?.model)) throw providerError('model_selection');
      updateModel(service,change.model,change);
    }
    save(rows);
  }
  function remove(id) {
    const rows = read();
    if (rows.some(service => service.id === id)) save(rows.filter(service => service.id !== id));
  }
  function generate(row, request, signal, onChunk, reasoningEffort) {
    const service = find(read(),row.serviceId);
    const adapter = service.protocol === 'chat' ? generateChat
      : service.protocol === 'responses' ? generateResponses
      : service.protocol === 'anthropic' ? generateAnthropic
      : null;
    if (!adapter) throw providerError('service_settings');
    const conn = { ...connection(service), model: row.model };
    if (row.contextTokens != null) conn.contextTokens = row.contextTokens;
    if (row.maxOutputTokens != null) conn.maxOutputTokens = row.maxOutputTokens;
    return adapter({connection: conn, request, signal, onChunk, reasoningEffort, send:sendRequest});
  }
  return {list, resolve, configure, fetchModels, addModel, configureModels, remove, generate};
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
  if (!visible(chat).trim()) throw providerError('test_empty');
  const request = {contents:[user('Call read_test_value once. Then reply with its exact returned value.')],
    tools:[{functionDeclarations:[{name:'read_test_value',description:'Read the test value.',parameters:{type:'object',properties:{}}}]}]};
  try {
    const parts = await run(request);
    const calls = parts.filter(p => p.functionCall);
    if (calls.length !== 1 || calls[0].functionCall.name !== 'read_test_value') throw providerError('test_tool');
    const {name,id} = calls[0].functionCall, value = randomBytes(10).toString('hex');
    request.contents.push({role:'model',parts},{role:'user',parts:[{functionResponse:{name,id,response:{value}}}]});
    if (!visible(await run(request)).includes(value)) throw providerError('test_value');
    return {chat:true, tools:true};
  } catch (error) {
    return {chat:true, tools:false, detail:error.message, diagnostic:error.diagnostic};
  }
}
module.exports = {customServices, testModel};
