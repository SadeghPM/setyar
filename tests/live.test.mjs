import test from 'node:test'
import assert from 'node:assert/strict'
import {currentSet,record} from '../app/live.mjs'

test('warmups do not advance working sets and completed exercises advance once',()=>{
 const original={startedAt:1000,list:[{sets:2,log:[{done:true,warmup:true,w:'10',r:8}]},{sets:1}]}
 const first=record(original,0,'20',10,'',7,2000)
 assert.equal(first.cursor,0)
 assert.equal(original.list[0].log.length,1)
 assert.equal(currentSet(first.next.list[0]).number,2)
 const second=record(first.next,0,'20',9,'rpe8',7,3000)
 assert.equal(second.cursor,1)
 assert.equal(second.next.list[0].effort,'rpe8')
 const last=record(second.next,1,'0',12,'',7,8000)
 assert.equal(last.cursor,-1)
 assert.equal(last.next.durationSec,7)
})
test('resume an already logged movement without duplicating its final set',()=>{
 const session={list:[{sets:1},{sets:1,log:[{w:'25',r:10,done:true}]}]}
 const {next,cursor}=record(session,1,'',10,'',7,100)
 assert.equal(cursor,0)
 assert.equal(next.list[1].log.length,1)
 assert.throws(()=>record(session,0,'',10,'',7,100))
})
