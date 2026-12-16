export type AccessCode='INSPECT_PERMISSION'|'INSPECT_POLICY'|'INSPECT_RESTRICTED'|'INSPECT_TAB_CHANGED'|'INSPECT_API'|'INSPECT_SCAN';
export type AccessTarget={id?:number;url?:string};
export function pageOrigin(value?:string):string|null{
  if(!value)return null;
  try{const url=new URL(value);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return null;
    if(url.hostname==='chromewebstore.google.com'||url.hostname==='chrome.google.com'&&url.pathname.startsWith('/webstore'))return null;
    return url.origin;
  }catch{return null;}
}
export function hostPattern(origin:string){const url=new URL(origin);return `${url.protocol}//${url.hostname}/*`;}
export class PageAccessError extends Error{
  public target:AccessTarget;
  constructor(public code:AccessCode,target:AccessTarget={}){super(accessMessage(code,pageOrigin(target.url)));this.name='PageAccessError';this.target={id:target.id,...(pageOrigin(target.url)?{url:pageOrigin(target.url)!}:{})};}
}
export function accessMessage(code:AccessCode,origin:string|null=null){
  const site=origin?` for ${origin}`:'';
  switch(code){
    case 'INSPECT_PERMISSION':return `Chrome denied page access${site} [INSPECT_PERMISSION]. Use Allow this website below to request site-specific access. Opening the side panel alone does not confirm that page access succeeded.`;
    case 'INSPECT_POLICY':return `Browser or administrator policy blocked page access${site} [INSPECT_POLICY]. Oxyyra cannot override that restriction. Download the access report for your browser administrator.`;
    case 'INSPECT_RESTRICTED':return 'This is a browser-protected page [INSPECT_RESTRICTED]. Open a normal website tab; browser settings, extension pages and the Chrome Web Store cannot be inspected.';
    case 'INSPECT_TAB_CHANGED':return 'The active tab changed [INSPECT_TAB_CHANGED]. Inspect the current tab again. No scan was continued on a different website.';
    case 'INSPECT_API':return 'The browser did not provide the inspection API [INSPECT_API]. Update desktop Chrome and reload this extension. No page data was inspected.';
    default:return `The structure scan failed${site} [INSPECT_SCAN]. Download the text-free access report so we can distinguish access problems from scan problems.`;
  }
}
export function accessFailure(cause:unknown,target:AccessTarget={}):PageAccessError{
  if(cause instanceof PageAccessError)return cause;
  const text=cause instanceof Error?cause.message.toLowerCase():'';
  const code:AccessCode=/enterprise|administrator|blocked by.*policy|extensionssettings/.test(text)?'INSPECT_POLICY'
    :/chrome:\/\/|edge:\/\/|chrome-extension:\/\/|extensions gallery|web store/.test(text)?'INSPECT_RESTRICTED'
    :/no tab|no frame|removed|closed|navigat/.test(text)?'INSPECT_TAB_CHANGED'
    :/scripting.*(undefined|unavailable)|undefined.*scripting|not a function/.test(text)?'INSPECT_API'
    :/cannot access|permission|not allowed|denied|missing host/.test(text)?'INSPECT_PERMISSION':'INSPECT_SCAN';
  // Deliberately never retain the raw exception: it may include paths, tokens or URLs.
  return new PageAccessError(code,{id:target.id,...(pageOrigin(target.url)?{url:pageOrigin(target.url)!}:{})});
}
export async function sameAccessTarget(target:AccessTarget,origin?:string){
  const [current]=await chrome.tabs.query({active:true,currentWindow:true});
  if(current?.id===undefined||current.id!==target.id)return false;
  const expected=origin??pageOrigin(target.url);
  return !expected||pageOrigin(current.url)===expected;
}
type AccessRequestResult={status:'granted'|'pending'|'denied'|'changed'|'manual'|'blocked'};
// Must be called directly from the button click. No await before permissions.request:
// Chrome consumes the original user gesture for the one-site permission prompt.
export function requestPageAccess(target:AccessTarget,manualOrigin=''):Promise<AccessRequestResult>{
  if(manualOrigin.trim()&&!pageOrigin(manualOrigin))return Promise.resolve({status:'manual'});
  const origin=pageOrigin(manualOrigin)||pageOrigin(target.url);
  try{
    if(origin){
      const pending=chrome.permissions.request({origins:[hostPattern(origin)]});
      return pending.then(async granted=>!granted?{status:'denied' as const}:await sameAccessTarget(target,origin)?{status:'granted' as const}:{status:'changed' as const}).catch(()=>({status:'blocked' as const}));
    }
    // Without permission Chrome may redact tab.url. Native tab-scoped access
    // requests work without learning that URL or requesting access to every site.
    const permissions=chrome.permissions as typeof chrome.permissions&{addHostAccessRequest?:(request:{tabId:number})=>Promise<void>};
    if(target.id!==undefined&&permissions.addHostAccessRequest)return permissions.addHostAccessRequest({tabId:target.id}).then(()=>({status:'pending' as const})).catch(()=>({status:'blocked' as const}));
    return Promise.resolve({status:'manual'});
  }catch{return Promise.resolve({status:'blocked'});}
}
export async function pageAccessReport(issue:PageAccessError){
  const origin=pageOrigin(issue.target.url);let granted:boolean|null=null;
  if(origin&&chrome.permissions?.contains)try{granted=await chrome.permissions.contains({origins:[hostPattern(origin)]});}catch{/* Keep unknown, never dump all granted websites. */}
  return {format:'oxyyra-page-access-v1',extensionVersion:chrome.runtime.getManifest().version,inspectedAt:new Date().toISOString(),
    code:issue.code,site:origin,tabIdentified:issue.target.id!==undefined,sitePermission:granted,
    apis:{scripting:Boolean(chrome.scripting?.executeScript),siteRequest:Boolean(chrome.permissions?.request),tabSiteRequest:Boolean((chrome.permissions as typeof chrome.permissions&{addHostAccessRequest?:unknown})?.addHostAccessRequest)}};
}
