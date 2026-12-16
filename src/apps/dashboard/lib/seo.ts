import type {Metadata} from "next";

export const siteUrl="https://chat.oxyyra.com";
export const siteName="Oxyyra Chat";
export const publicPagePaths=["/","/pricing","/how-it-works","/download","/privacy"] as const;

export function publicPageMetadata(path:typeof publicPagePaths[number],title:string,description:string):Metadata {
  return {
    title:{absolute:title},description,
    alternates:{canonical:new URL(path,siteUrl).href},
    robots:{index:true,follow:true,googleBot:{index:true,follow:true,"max-image-preview":"large"}},
    openGraph:{type:"website",locale:"en_US",siteName,url:new URL(path,siteUrl).href,title,description,images:[{url:`${siteUrl}/opengraph-image`,width:1200,height:630,alt:"Oxyyra Chat — Think less. Reply better."}]},
    twitter:{card:"summary_large_image",title,description,images:[`${siteUrl}/opengraph-image`]},
  };
}

export const brandStructuredData={
  "@context":"https://schema.org",
  "@graph":[
    {"@type":"WebSite","@id":`${siteUrl}/#website`,url:`${siteUrl}/`,name:siteName,alternateName:["Oxyyra","Chat Oxyyra"],description:"AI reply assistance for human moderators on chat moderation platforms, through the browser extension, AI workspace and Windows Mini.",publisher:{"@id":`${siteUrl}/#organization`}},
    {"@type":"Organization","@id":`${siteUrl}/#organization`,name:"Oxyyra",url:`${siteUrl}/`,logo:`${siteUrl}/oxyyra-mark.svg`,contactPoint:{"@type":"ContactPoint",contactType:"customer support",email:"support@oxyyra.com"}},
  ],
};
