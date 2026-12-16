export const MAX_ATTACHMENTS = 2;
export const MAX_IMAGE_BYTES = 450_000;
export const MAX_IMAGE_EDGE = 1280;
export const MAX_TEXT_ATTACHMENT_CHARACTERS = 6000;
export type WorkspaceAttachment =
  | {kind:"image";name:string;mime:"image/jpeg"|"image/png";dataUrl:string}
  | {kind:"text";name:string;text:string};
export type DraftAttachment = WorkspaceAttachment & {id:string;previewDataUrl?:string};
export const ATTACHMENT_ACCEPT = "image/jpeg,image/png,image/webp,.txt,.md,.csv";

export async function prepareAttachment(file: File): Promise<DraftAttachment> {
  const name = file.name.replace(/[\x00-\x1f\x7f]/g, "").slice(0,120) || "image.jpg";
  if (/\.(txt|md|csv)$/i.test(name)) {
    if (file.size > 64 * 1024) throw new Error("Text files must be under 64 KB.");
    let text: string;
    try { text = new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()); } catch { throw new Error("Choose a UTF-8 text file."); }
    if (!text.trim() || text.includes("\0")) throw new Error("Choose a non-empty text file.");
    if (text.length > MAX_TEXT_ATTACHMENT_CHARACTERS) throw new Error("Text files can contain up to 6,000 characters. Nothing was shortened.");
    return {id:crypto.randomUUID(),kind:"text",name,text};
  }
  if (!["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("Choose JPG, PNG, WebP, TXT, Markdown or CSV. PDF, Word and video files are not supported yet.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Each original image must be under 8 MB.");
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error("This image could not be opened. Choose a valid JPG, PNG or WebP."); }
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 40_000_000) throw new Error("Choose an image under 40 megapixels.");
    const ratio = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width,bitmap.height));
    const canvas = document.createElement("canvas"); canvas.width = Math.max(1,Math.round(bitmap.width * ratio)); canvas.height = Math.max(1,Math.round(bitmap.height * ratio));
    const context = canvas.getContext("2d"); if (!context) throw new Error("Your browser could not prepare this image.");
    context.fillStyle = "#fff"; context.fillRect(0,0,canvas.width,canvas.height); context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    let dataUrl = canvas.toDataURL("image/jpeg",0.88);
    for (const quality of [0.75,0.6,0.45]) {
      if ((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75 <= MAX_IMAGE_BYTES) break;
      dataUrl = canvas.toDataURL("image/jpeg",quality);
    }
    if ((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75 > MAX_IMAGE_BYTES) throw new Error("This image is still too large after resizing. Crop it and try again.");
    const preview = document.createElement("canvas"); preview.width = 144; preview.height = Math.max(1,Math.round(canvas.height * 144 / canvas.width));
    if (preview.height > 144) { preview.width = Math.max(1,Math.round(144 * canvas.width / canvas.height)); preview.height = 144; }
    preview.getContext("2d")?.drawImage(canvas,0,0,preview.width,preview.height);
    return {id:crypto.randomUUID(),kind:"image",name,mime:"image/jpeg",dataUrl,previewDataUrl:preview.toDataURL("image/jpeg",0.75)};
  } finally { bitmap.close(); }
}

export function attachmentSummary(attachments: WorkspaceAttachment[]) {
  return attachments.length ? `\n\n[Attached for this message: ${attachments.map(item=>item.name).join(", ")}. Files are not retained in history.]` : "";
}
