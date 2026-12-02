import { useEffect, useState } from 'react'
import { topicIndex, topics } from './content/spec'
import { quizByTopic, quizQuestions } from './content/questions'
import { examIndex } from './content/exam'

export type Attempt = { id:string; topic:string; correct:boolean; time:number; source:'quiz'|'exam'|'diagram' }
export type QuizResult = { id:string; topic:string; time:number; correct:number; total:number; answers?:{id:string;text:string;correct:boolean}[] }
export type ExamRun = { id:string; title:string; ids:string[]; responses:Record<string,string>; scores:Record<string,number>; created:number; deadline:number|null; finished?:number }
export type CardRecord = { due:number; interval:number; history:number; confidence:string }
export type Progress = {
  version:1; notes:Record<string,number>; attempts:Attempt[]; quizzes:QuizResult[];
  exams:ExamRun[]; draft:ExamRun|null; cards:Record<string,CardRecord>; bookmarks:string[]; flags:string[];
  checked:string[]; activity:{name:string; time:number; link:string}[]; lastTopic:string
}
export const emptyProgress = ():Progress=>({
  version:1,notes:{},attempts:[],quizzes:[],exams:[],draft:null,cards:{},bookmarks:[],flags:[],checked:[],activity:[],lastTopic:''
})
const key = 'marketlab-v1'
const object = (value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value)
const strings = (value:unknown):value is string[]=>Array.isArray(value)&&value.every(item=>typeof item==='string')
const numeric = (value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=0
const records = (value:unknown, valid:(entry:unknown)=>boolean) => object(value)&&Object.values(value).every(valid)
const list = (value:unknown, valid:(entry:unknown)=>boolean) => Array.isArray(value)&&value.every(valid)
const quizIds = new Set(quizQuestions.map(question=>question.id))
const dateOk = (value:unknown) => numeric(value) && value < 8.64e15
function validRun(value:unknown) {
  return object(value)&&typeof value.id==='string'&&typeof value.title==='string'&&strings(value.ids)&&value.ids.length>0
    && new Set(value.ids).size===value.ids.length&&value.ids.every(id=>Object.hasOwn(examIndex,id))
    && records(value.responses,entry=>typeof entry==='string')&&records(value.scores,numeric)&&dateOk(value.created)
    && (value.deadline===null||dateOk(value.deadline))&&(value.finished===undefined||dateOk(value.finished))
    && Object.entries(value.scores as Record<string,number>).every(([id,mark])=>(value.ids as string[]).includes(id)&&mark<=examIndex[id].marks)
}
export function parseProgress(raw:string):Progress {
  const value:unknown = JSON.parse(raw)
  if(!object(value)||value.version!==1||!records(value.notes,dateOk)||!strings(value.bookmarks)||!strings(value.flags)
    ||!strings(value.checked)||typeof value.lastTopic!=='string'||(value.lastTopic!==''&&!Object.hasOwn(topicIndex,value.lastTopic))
    ||!list(value.attempts,a=>object(a)&&typeof a.id==='string'&&typeof a.topic==='string'&&typeof a.correct==='boolean'&&dateOk(a.time)&&['quiz','exam','diagram'].includes(String(a.source)))
    ||!list(value.quizzes,q=>object(q)&&typeof q.id==='string'&&typeof q.topic==='string'&&dateOk(q.time)&&numeric(q.correct)&&numeric(q.total)&&q.correct<=q.total&&(q.answers===undefined||list(q.answers,a=>object(a)&&typeof a.id==='string'&&typeof a.text==='string'&&typeof a.correct==='boolean')))
    ||!list(value.exams,validRun)||(value.draft!==null&&!validRun(value.draft))
    ||!records(value.cards,c=>object(c)&&dateOk(c.due)&&numeric(c.interval)&&numeric(c.history)&&['Again','Hard','Good','Easy'].includes(String(c.confidence)))
    ||!list(value.activity,a=>object(a)&&typeof a.name==='string'&&typeof a.link==='string'&&a.link.startsWith('/')&&dateOk(a.time))) {
    throw new Error('This file is not a valid MarketLab progress backup.')
  }
  return value as Progress
}
export function useProgress() {
  const [storageIssue,setIssue]=useState('')
  const [data,setData]=useState<Progress>(()=>{
    try { const raw=localStorage.getItem(key);return raw?parseProgress(raw):emptyProgress() }
    catch { return emptyProgress() }
  })
  useEffect(()=>{
    try {localStorage.setItem(key,JSON.stringify(data));setIssue('')}
    catch {setIssue('This browser could not save progress. Export your progress before closing this tab.')}
  },[data])
  return {data,setData,storageIssue}
}
export const toggle = (values:string[], id:string) => values.includes(id)?values.filter(value=>value!==id):[...values,id]
export const logActivity = (data:Progress,name:string,link:string):Progress => ({
  ...data,activity:[{name,link,time:Date.now()},...data.activity].slice(0,80),
})
export function recordAnswer(data:Progress, id:string, topic:string, correct:boolean, source:Attempt['source']):Progress {
  return {...data,attempts:[...data.attempts,{id,topic,correct,source,time:Date.now()}]}
}
export const dateFormat = (value:number)=>new Intl.DateTimeFormat('en-GB',{dateStyle:'medium'}).format(value)
const localDay = (date:Date)=>`${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()}`
export function streak(data:Progress) {
  const days = new Set([...data.activity.map(item=>item.time),...data.attempts.map(item=>item.time)].map(value=>localDay(new Date(value))))
  const cursor = new Date()
  if(!days.has(localDay(cursor))) cursor.setDate(cursor.getDate()-1)
  let count=0
  while(days.has(localDay(cursor))){ count++;cursor.setDate(cursor.getDate()-1) }
  return count
}
export function metricFor(data:Progress,id:string) {
  const latest=new Map<string,boolean>()
  const all = data.attempts.filter(a=>a.topic===id&&a.source==='quiz'&&quizIds.has(a.id))
  for(const result of all) latest.set(result.id,result.correct)
  const uniqueCorrect=[...latest.values()].filter(Boolean).length
  const total=quizByTopic[id]?.length??0
  const accuracy=latest.size?Math.round(100*uniqueCorrect/latest.size):0
  const mastery=total?Math.round(100*uniqueCorrect/total):0
  return {accuracy,mastery,done:mastery>=80,answered:latest.size,uniqueCorrect,total}
}
export function metrics(data:Progress) {
  const byTopic=Object.fromEntries(topics.map(topic=>[topic.id,metricFor(data,topic.id)]))
  const mastered=Object.values(byTopic).filter(item=>item.done).length
  const quiz=data.attempts.filter(item=>item.source==='quiz')
  const correct=quiz.filter(item=>item.correct).length
  return {byTopic, mastered, completion:Math.round(100*mastered/topics.length), quiz, correct, accuracy:quiz.length?Math.round(correct/quiz.length*100):0}
}
export function shuffled<T>(input:readonly T[]):T[]{
  const result=[...input]
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
  return result
}
export type ProgressUpdate = (action:(data:Progress)=>Progress)=>void
