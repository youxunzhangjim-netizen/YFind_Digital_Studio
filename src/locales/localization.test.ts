import {it,expect} from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import es from './es.json';
import {parseStudioLang,pick4,spanishCopy} from '../engine/studioTypes';
import {STUDIO_PRODUCTS} from '../config/studioConfig';
import {filterStudioProducts} from '../engine/productCatalog';
import {ProjectQuoteInputSchema,calculateProjectQuote,buildInquiryBriefText} from '../engine/quoteEstimator';
it('covers static product and UI Spanish strings',()=>{
 const dictionary:Record<string,string>=es;
 const strings=(n:ts.Expression)=>{if(ts.isStringLiteralLike(n)&&n.text)expect(Object.hasOwn(dictionary,n.text),n.text).toBe(true);else if(ts.isArrayLiteralExpression(n))n.elements.forEach(strings);else if(ts.isConditionalExpression(n)){strings(n.whenTrue);strings(n.whenFalse);}};
 const walk=(dir:string):void=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else if(/\.tsx?$/.test(file)&&!file.includes('.test.')){const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);const visit=(n:ts.Node):void=>{if(ts.isCallExpression(n)&&n.expression.getText(source)==='pick4')strings(n.arguments[2]);if(ts.isPropertyAssignment(n)&&['en','businessHoursEn','locationEn','labelEn'].includes(n.name.getText(source).replaceAll('"','').replaceAll("'",''))){const owner=n.parent;const alreadyTranslated=ts.isObjectLiteralExpression(owner)&&owner.properties.some(p=>ts.isPropertyAssignment(p)&&p.name.getText(source).replaceAll("'",'').replaceAll('"','')==='es');if(!alreadyTranslated)strings(n.initializer);}ts.forEachChild(n,visit);};visit(source);}}};walk('src');
});
it('uses Traditional Chinese by default and translates dynamic labels',()=>{
 expect(parseStudioLang(null)).toBe('zh-TW');expect(parseStudioLang('xx')).toBe('zh-TW');expect(parseStudioLang('zh-CN')).toBe('zh-CN');
 expect(pick4('zh-CN','產品與報價','Products','Produits','製品')).toBe('产品与报价');
 expect(pick4('zh-CN','我在台灣寫軟體，也做遊戲。','','','')).toBe('我在台湾写软件，也做游戏。');
 expect(spanishCopy('View All 8 Projects')).toBe('Ver los 8 proyectos');
 expect(spanishCopy('8 products (2 live now)')).toBe('8 productos (2 en línea)');
 expect(filterStudioProducts(STUDIO_PRODUCTS,'all','fragancias').some(p=>p.id==='flavorlab')).toBe(true);
});
it('localizes French and Spanish inquiry briefs without translating user notes',()=>{
 const input=ProjectQuoteInputSchema.parse({paymentIntegration:true}),estimate=calculateProjectQuote(input),note='客戶原文 / client text 研究';
 for(const [lang,heading] of [['fr','Demande de projet'],['es','Solicitud de proyecto'],['zh-CN','项目需求单']] as const){const text=buildInquiryBriefText(input,estimate,note,lang);expect(text).toContain(heading);expect(text).toContain(note);expect(text).toContain('NT$9,000');expect(text).not.toContain('Project Inquiry Brief');}
});
