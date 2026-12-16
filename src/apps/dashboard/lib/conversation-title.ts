// Local titles keep generation costs unchanged and preserve custom names.
export function conversationTitle(message:string){
 const firstLine=message.trim().split(/\n+/).find(line=>line.trim())??"";
 const subject=firstLine.replace(/^(?:please\s+)?(?:can you\s+|could you\s+|help me\s+|i (?:want|need) (?:you )?to\s+)/i,"").replace(/\s+/g," ").replace(/^[\s\"'“”]+|[\s\"'“”]+$/g,"").trim();
 if(!subject)return "New conversation";
 let title=subject.split(" ").slice(0,8).join(" ");
 if(title.length>65){title=title.slice(0,65);const boundary=title.lastIndexOf(" ");if(boundary>30)title=title.slice(0,boundary);}
 title=title.replace(/[.,:;!?]+$/,"");
 return title.charAt(0).toLocaleUpperCase()+title.slice(1)+(title.length<subject.replace(/[.,:;!?]+$/,"").length?"…":"");
}
