// A stand in for Microsoft Teams: a page at https://teams.microsoft.com that holds the Log in a frame, and answers the
// messages Microsoft's own two libraries send (assets/vendor/teams-js.min.js and msal-browser.min.js), in the shapes
// read from their source. The Log runs its real code against it: nothing in the Log is replaced.
//   host(ctx, {who, src, mode, config})  serve the page for one browser context; src is the Log's page, config the school's file
//     who   'tok-aisha', 'tok-lim'… (fixtures/graph.js): the person signed in to Teams
//     mode  'ok', 'tap' (Teams wants one tap before it signs in), 'old' (Teams cannot sign apps in), 'silent' (never answers)
// The site is served at its real address, from the files here: Chrome will not let a public page frame a local one, and
// the sign in depends on the address. Make the context with serviceWorkers:'block', so nothing reaches the live site.
const fs = require('fs'); const path = require('path');
const { USERS } = require('./graph.js');
const SITE = 'https://harmanjohll.github.io/genapp/'; const LOG = SITE + 'e21cclog/'; const ROOT = path.join(__dirname, '../../..');
const TYPES = {html:'text/html', js:'text/javascript', json:'application/json', css:'text/css', png:'image/png', jpg:'image/jpeg', woff2:'font/woff2', webmanifest:'application/manifest+json'};
const TENANT = '11111111-2222-3333-4444-555555555555';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function person(tok){
  const u = USERS[tok]; const now = Math.floor(Date.now() / 1000);
  return {token:tok, email:u.email, name:u.name, oid:u.id, id_token:[b64({alg:'none', typ:'JWT'}), b64({aud:'x', iss:`https://login.microsoftonline.com/${TENANT}/v2.0`, iat:now, exp:now + 3600, name:u.name, preferred_username:u.email, oid:u.id, sub:u.id, tid:TENANT, ver:'2.0'}), 'x'].join('.')};
}
function html(src, p, mode){
  return `<!doctype html><title>Teams</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe id="app" src="${src}" allow="clipboard-write"></iframe><script>
  const P = ${JSON.stringify(p)}, MODE = ${JSON.stringify(mode)}, TENANT = ${JSON.stringify(TENANT)};
  window.seen = []; window.opened = []; window.tapped = false;
  const runtime = JSON.stringify({apiVersion:4, hostVersionsInfo:{}, isLegacyTeams:false, isNAAChannelRecommended:MODE !== 'old', supports:{app:{lifecycle:{}}, pages:{appButton:{}, tabs:{}, config:{}, backStack:{}, fullTrust:{}}}});
  const sdk = JSON.stringify({apiVersion:4, supports:MODE === 'old' ? {} : {nestedAppAuth:{}}});
  addEventListener('message', e => {
    const m = e.data; if (!m || typeof m !== 'object' || !m.func) return; seen.push(m.func); if (MODE === 'silent') return;
    const reply = (...args) => e.source.postMessage({id:m.id, uuid:m.uuid, uuidAsString:m.uuidAsString, args}, e.origin);
    if (m.func === 'initialize') return reply('content', 'web', runtime, sdk);
    if (m.func === 'getContext') return reply({theme:'default', locale:'en-sg', tid:TENANT, loginHint:P.email, userObjectId:P.oid, frameContext:'content', hostClientType:'web'});
    if (m.func === 'executeDeepLink'){ opened.push(m.args[0]); return reply(true); }
    if (m.func === 'nestedAppAuth.execute'){
      const q = JSON.parse(typeof m.data === 'string' ? m.data : m.args[0]); seen.push(q.method); window.lastAuth = q.tokenParams || window.lastAuth;
      const back = o => e.source.postMessage({id:m.id, uuid:m.uuid, args:[null, JSON.stringify(Object.assign({messageType:'NestedAppAuthResponse', requestId:q.requestId}, o))]}, e.origin);
      if (q.method === 'GetInitContext') return back({success:true, initContext:{sdkName:'stand in', sdkVersion:'1', capabilities:{queryAccount:true}}});
      if (q.method === 'GetToken' && MODE === 'tap' && !tapped) return back({success:false, error:{status:'USER_INTERACTION_REQUIRED', code:'interaction_required', description:'A tap is needed'}});
      if (q.method === 'GetTokenPopup') tapped = true;
      return back({success:true, token:{access_token:P.token, id_token:P.id_token, expires_in:3600, scope:q.tokenParams.scope}, account:{homeAccountId:P.oid + '.' + TENANT, environment:'login.microsoftonline.com', tenantId:TENANT, username:P.email, localAccountId:P.oid, name:P.name}});
    }
  });<\/script>`;
}
const HOST = 'https://teams.microsoft.com/v2/stand-in';
async function site(ctx, config){
  await ctx.route('https://res.cdn.office.net/**', r => r.abort());   // the library then uses its own list of Microsoft's addresses
  await ctx.route(SITE + '**', r => {
    let rel = decodeURIComponent(new URL(r.request().url()).pathname.replace(/^\/genapp\//, '')); if (rel.endsWith('/')) rel += 'index.html';
    if (config && rel === 'e21cclog/school/microsoft.json') return r.fulfill({status:200, contentType:'application/json', body:config});
    const file = path.join(ROOT, rel); return file.startsWith(ROOT) && fs.existsSync(file) ? r.fulfill({status:200, contentType:TYPES[file.split('.').pop()] || 'text/plain', body:fs.readFileSync(file)}) : r.fulfill({status:404, body:''});
  });
}
async function host(ctx, {who, src, mode = 'ok', config}){
  await site(ctx, config);
  await ctx.route('https://teams.microsoft.com/**', r => r.fulfill({status:200, contentType:'text/html', body:r.request().url().startsWith(HOST) ? html(src, person(who), mode) : 'ok'}));
}
module.exports = {host, site, HOST, LOG, TENANT};
