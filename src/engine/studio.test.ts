import { describe, expect, it } from 'vitest';
import {
  buildInquiryBriefText,
  calculateProjectQuote,
} from './quoteEstimator';
import {
  countLiveProducts,
  filterStudioProducts,
  sanitizeProductUrl,
} from './productCatalog';
import { STUDIO_CONFIG, STUDIO_PRODUCTS } from '../config/studioConfig';

describe('YFind Digital Studio — Project Quote Estimator', () => {
  it('enforces the NT$3,000 starter advisory minimum and scales cleanly with complexity & add-ons', () => {
    const starter = calculateProjectQuote({
      serviceType: 'advisory_starter',
      complexity: 'starter',
      languageTier: 'single',
      paymentIntegration: false,
      urgentDelivery: false,
    });
    expect(starter.minTwd).toBe(3_000);
    expect(starter.deposit40MinTwd + starter.delivery60MinTwd).toBe(starter.minTwd);
    expect(starter.maxTwd).toBeGreaterThan(starter.minTwd);

    const proCalc = calculateProjectQuote({
      serviceType: 'calculator_system',
      complexity: 'standard',
      languageTier: 'quad_lang',
      paymentIntegration: true,
      urgentDelivery: true,
    });
    expect(proCalc.minTwd).toBeGreaterThan(60_000);
    expect(proCalc.lineItems.length).toBe(4);
    expect(proCalc.minUsd).toBeGreaterThan(1_800);

    const briefZh = buildInquiryBriefText(
      {
        serviceType: 'advisory_starter',
        complexity: 'starter',
        languageTier: 'single',
        paymentIntegration: false,
        urgentDelivery: false,
        usdToTwdRate: 32.5,
      },
      starter,
      '需要協助規劃自動化流程',
      'zh-TW'
    );
    expect(briefZh).toContain('又尋數位工作室');
    expect(briefZh).toContain('NT$3,000');
    expect(briefZh).not.toMatch(/(?<![A-Za-z])\$\d/);
  });
});

describe('YFind Digital Studio — Product Catalog & URL Safety', () => {
  it('validates live product URLs and blocks unsafe javascript: schemes', () => {
    expect(sanitizeProductUrl('https://deedmetric.yfindstudio.com/')).toBe(
      'https://deedmetric.yfindstudio.com/'
    );
    expect(sanitizeProductUrl('https://fiscatlas.yfindstudio.com/')).toBe(
      'https://fiscatlas.yfindstudio.com/'
    );
    expect(sanitizeProductUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeProductUrl('')).toBeNull();
    expect(countLiveProducts(STUDIO_PRODUCTS)).toBe(8);
    const domains = STUDIO_PRODUCTS.filter(p => p.status === 'live').map(p => new URL(p.liveUrl).hostname);
    expect(domains.sort()).toEqual([
      'deedmetric.yfindstudio.com', 'firstprinciples.yfindstudio.com', 'fiscatlas.yfindstudio.com',
      'leverlab.yfindstudio.com', 'olfactier.yfindstudio.com', 'pubfigure.yfindstudio.com', 'topoboardgame.vercel.app', 'topomosaic.yfindstudio.com',
    ]);
    expect(STUDIO_PRODUCTS).toHaveLength(9);
    expect(STUDIO_PRODUCTS.filter(p => p.status === "staging").every(p => !p.liveUrl)).toBe(true);
    expect(STUDIO_CONFIG.contactEmail).toBe('youxunzhangjim@gmail.com');
    expect(STUDIO_CONFIG.contactPhoneLocal).toBe('0928-726-969');
  });

  it('filters catalog accurately by category and search keyword', () => {
    const taxOnly = filterStudioProducts(STUDIO_PRODUCTS, 'tax_property', '');
    expect(taxOnly.length).toBe(2);
    expect(taxOnly.some((p) => p.id === 'propledger')).toBe(true);

    const searchRes = filterStudioProducts(STUDIO_PRODUCTS, 'all', 'MCP');
    expect(searchRes.length).toBe(1);
    expect(searchRes[0].id).toBe('pubfigure-clustercraft');
  });

  it('contains zero ambiguous bare dollar signs and zero internal P1-P5 codes across product copy', () => {
    const bareDollar = /(?<![A-Za-z])\$\d/;
    const internalCode = /\bP[1-5]\b/;

    const collect = (obj: unknown): string[] => {
      if (typeof obj === 'string') return [obj];
      if (Array.isArray(obj)) return obj.flatMap(collect);
      if (obj && typeof obj === 'object') return Object.values(obj).flatMap(collect);
      return [];
    };

    for (const s of collect(STUDIO_PRODUCTS)) {
      expect(s).not.toMatch(bareDollar);
      expect(s).not.toMatch(internalCode);
    }
  });
});
