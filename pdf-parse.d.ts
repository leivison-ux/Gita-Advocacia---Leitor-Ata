declare module 'pdf-parse' {
  type PdfData={text:string; numpages:number; info?:unknown};
  function pdfParse(data:Buffer,options?:{max?:number; pagerender?:(page:{getTextContent(options?:{normalizeWhitespace?:boolean;disableCombineTextItems?:boolean}):Promise<{items:import("./lib/pdf-layout").PdfTextItem[]}>})=>Promise<string>}):Promise<PdfData>;
  export = pdfParse;
}
