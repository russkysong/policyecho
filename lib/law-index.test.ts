import { describe, expect, it } from 'vitest';
import { buildLawIndex, lawFromUrl, lawIndex } from '@/lib/law-index';

describe('Korean laws behind the All patterns filter', () => {
  it('reads the law a law.go.kr address opens', () => {
    expect(lawFromUrl('https://www.law.go.kr/법령/의료기기법')).toEqual({ kind: '법령', name: '의료기기법' });
    expect(lawFromUrl('https://www.law.go.kr/%EB%B2%95%EB%A0%B9/%EC%9D%80%ED%96%89%EB%B2%95')?.name).toBe('은행법');
    expect(lawFromUrl('https://www.law.go.kr/lsInfoP.do?lsId=014820')?.name).toBe('인공지능기본법');
    expect(lawFromUrl('https://www.law.go.kr/lsInfoP.do?lsiSeq=1')).toBeNull();
    expect(lawFromUrl('https://www.fsc.go.kr/no010101/86209')).toBeNull();
  });

  it('files spacing variants and short titles under one law', () => {
    const laws = buildLawIndex([
      { id: 'a', koreanSource: 'https://www.law.go.kr/법령/감염병의 예방 및 관리에 관한 법률' },
      { id: 'b', koreanSource: 'https://www.law.go.kr/법령/감염병의예방및관리에관한법률' },
      { id: 'c', koreanSource: 'https://www.law.go.kr/법령/탄소중립기본법' },
      { id: 'd', koreanSource: 'https://www.law.go.kr/법령/기후위기대응을위한탄소중립녹색성장기본법' },
    ]);
    expect(laws.map((l) => [l.name, l.ids])).toEqual([
      ['감염병의 예방 및 관리에 관한 법률', ['a', 'b']],
      ['기후위기대응을위한탄소중립녹색성장기본법', ['c', 'd']],
    ]);
  });

  it('holds only named laws, each with an address that opens it', () => {
    const laws = lawIndex();
    expect(laws.length).toBeGreaterThan(100);
    for (const l of laws) {
      expect(l.url, l.name).toMatch(/^https:\/\/www\.law\.go\.kr\//);
      expect(l.name, l.url).not.toMatch(/^(대통령령|시행령|기본법|특별법|보호법|방법)$/);
    }
    expect(laws.find((l) => l.key === '인공지능기본법')?.ids.length).toBe(19);
  });
});
