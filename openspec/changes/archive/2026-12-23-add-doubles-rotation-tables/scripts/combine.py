import json
from itertools import combinations
g=lambda f:json.load(open(f))
src={}
for f in ('out-0,1,2,3,4.json','out-5,6,7,8,9.json','out-10,11,12,13,14.json','out-3,5.json','out-6,7.json','out-cyclic.json'): src.update(g(f))
T=[]
for k in range(15):
    t=src[str(k)]; n,c=t['players'],t['courts']
    # 依第 1 輪出場順序重新編號，第 1 輪就是 1、2 對 3、4
    order=[p for m in t['rounds'][0] for p in m]; order+=[p for p in range(1,n+1) if p not in order]; new={p:i+1 for i,p in enumerate(order)}
    rs=[]
    for r in t['rounds']:
        ms=[]
        for m in r:
            a=sorted(new[p] for p in m[:2]); b=sorted(new[p] for p in m[2:]); a,b=sorted((a,b)); ms.append(a+b)
        rs.append(sorted(ms))
    T.append(dict(players=n,courts=c,rounds=rs))
for t in T:
    n,c=t['players'],t['courts']; P={};O={};play=[0]*(n+1);prev=set();cons=0;bad=''
    for r in t['rounds']:
        fl=[p for m in r for p in m]; assert len(set(fl))==4*c==len(fl)
        for p in fl: play[p]+=1
        if max(play[1:])-min(play[1:])>1: bad='前綴不公平'
        rest=set(range(1,n+1))-set(fl); cons+=len(rest&prev); prev=rest
        for m in r:
            for x in (m[:2],m[2:]): P[tuple(sorted(x))]=P.get(tuple(sorted(x)),0)+1
            for a in m[:2]:
                for b in m[2:]: k=tuple(sorted((a,b))); O[k]=O.get(k,0)+1
    never=sum((a,b) not in P and (a,b) not in O for a,b in combinations(range(1,n+1),2))
    print(n,c,len(t['rounds']),'輪 每人',min(play[1:]),max(play[1:]),'搭檔',max(P.values()),'對手',max(O.values()),'沒遇到',never,'連休',cons,bad)
json.dump(T,open('tables.json','w'))
o=['// 雙打輪轉表。每一場的前兩個號碼一隊、後兩個一隊，場地依陣列順序為 1、2、3、4。','// 由搜尋程式產生後固定下來（方法見 openspec 的 add-doubles-rotation-tables design），品質由 tables.test.ts 逐表驗證。','export interface RotationTable {','\tplayers: number;','\tcourts: number;','\trounds: number[][][];','}','','export const ROTATION_TABLES: readonly RotationTable[] = [']
for t in T:
    o+=['\t{',f"\t\tplayers: {t['players']},",f"\t\tcourts: {t['courts']},",'\t\trounds: [']+[f'\t\t\t{json.dumps(r)},' for r in t['rounds']]+['\t\t],','\t},']
o.append('];'); open('tables.ts','w').write('\n'.join(o)+'\n')
