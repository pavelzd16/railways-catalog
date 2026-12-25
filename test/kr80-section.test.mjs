import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {profiles} from '../src/entities/drawings/library.ts'
import {dimensions} from '../scripts/atlas/values.mjs'
import {craneGeometry} from '../scripts/atlas/crane-section.mjs'

const profile=profiles.find(p=>p.code==='КР80')
const rows=dimensions(profile,profile.sheets[0])
const section=readFileSync(new URL('../public/drawings/full/rels-kr80.svg',import.meta.url),'utf8').split('>Параметр<')[0]
const labels=Array.from(section.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g),m=>m[1])

for(const code of ['КР70','КР80','КР100','КР120','КР140']){
  test(code+' — касания шейки, головки и подошвы в номинальных координатах',()=>{
    const p=profiles.find(item=>item.code===code)
    const g=craneGeometry(dimensions(p,p.sheets[0]))
    const {A,B,U,L,O,atA,atB,ra,rb,R,r,upper,lower,onHead,joint,heel,toe,H,b,k}=g
    const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b)
    const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b)
    near(dist(A,atA),ra);near(dist(B,atB),rb)
    near(dist(U,O),R-r);near(dist(U,upper),r)
    near(dist(L,lower),r);near(dist(L,onHead),r);near(dist(B,joint),rb)
    for(const [x,y] of [upper,lower])near(x,b+(H-y)/10)
    for(const [x,y] of [heel,toe])near(y,k-x/4)
    if(code==='КР70'){
      near(atA[0],10.5);near(atB[0],11.5)
      near(Math.tan(g.tilt)*(atB[1]-atA[1]),1)
      for(const [x,y] of [onHead,joint])near(y,82.55+x/4)
    }else{
      near(dist(B,[g.b1,g.h]),rb)
      near(dist(joint,onHead),0)
      near(A[0]-ra,g.w)
      if(code==='КР140'){
        near(dist(A,B),20);near(dist(atA,atB),0)
      }else{
        near(atA[0],g.w);near(atB[0],g.w)
        assert.ok(atB[1]>atA[1])
      }
    }
  })
}

test('КР80 — касания дуг, граней и продолжений по рисунку 2 ГОСТ Р 53866-2010',()=>{
  const {O,U,L,B,A,F,D,top,upper,lower,joint,heel,toe}=craneGeometry(rows)
  function check(actual,expected){
    assert.ok(Math.abs(actual-expected)<1e-8,actual+' ≠ '+expected)
  }
  function distance([x,y],[a,b],length){
    check(Math.hypot(x-a,y-b),length)
  }
  distance(O,U,400-8)
  distance(B,L,44+8)
  distance(B,[43.5,95],44)
  distance(B,[16,B[1]],44)
  distance(A,[16,A[1]],26)
  for(const [center,radius,start,end] of [
    [O,400,[0,130],top],[U,8,top,upper],[L,8,lower,joint],
    [B,44,joint,[16,B[1]]],[A,26,[16,A[1]],heel],
    [F,6,toe,[65,F[1]]],[D,1.5,[65,1.5],[63.5,0]],
  ]){
    distance(center,start,radius)
    distance(center,end,radius)
  }
  for(const [x,y] of [upper,lower])check(x,40+(130-y)/10)
  for(const [x,y] of [heel,toe])check(y,26-x/4)
  for(const [[a,b],[x,y],slope] of [[U,upper,-10],[L,lower,-10],[A,heel,-.25],[F,toe,-.25]]){
    check((a-x)+(b-y)*slope,0)
  }
})

test('КР80 — отметки от подошвы, хорды и углы на сечении отделены от табличных величин',()=>{
  for(const value of [
    '80','87','35','32','26','9,75','64,7','65,3','1:10','1:4','R400','R44','R26','R6','R1,5',
    '67,14*','65,8*','81,72*','85,88*','69,96*','77,66*','60*','42*','69*','71,39*','118*','120,91*','127*',
    '128,59*','121,41*','120,62*','100,59*','99,8*','92,78*','54,21*','42,3*','17,08*','10,89*','5,07*','1,5*',
    '9°37′42″*','79°28′31″*','66°57′01″*','61°14′23″*','90°*',
  ])assert.ok(labels.includes(value),value)
  for(const value of ['130','R8','75°57′50″*','49*'])assert.equal(labels.filter(v=>v===value).length,2,value)
  assert.doesNotMatch(section,/64,28|65,72/)
  assert.equal(rows.find(([k])=>k==='Отклонение высоты Б / В')[1],'±0,8 / ±1,0')
})
