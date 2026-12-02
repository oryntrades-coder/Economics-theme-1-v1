import { useEffect, useRef, useState } from 'react'
import { BarChart3, Bookmark, BookOpen, Brain, CheckCircle2, ChevronRight, Download, Flag, Flame, Layers3, RotateCcw, Shuffle, Target, Upload } from 'lucide-react'
import { sections, topics, topicIndex, sectionOf } from '../content/spec'
import { quizQuestions } from '../content/questions'
import { examIndex } from '../content/exam'
import { flashcards } from '../content/flashcards'
import { dateFormat, emptyProgress, logActivity, metricFor, metrics, parseProgress, shuffled, streak, toggle, type CardRecord, type Progress, type ProgressUpdate } from '../state'
import { ExamHistory } from './Exam'
import { SectionCards } from './Learn'
import { Action, Empty, LinkButton, PageHead, Pill, ProgressBar, TextLink } from './ui'

export function Dashboard({data}:{data:Progress}) {
  const m=metrics(data)
  const next=topicIndex[data.lastTopic]??topics.find(topic=>!m.byTopic[topic.id].done)??topics[0]
  const deckDue=flashcards.filter(card=>!data.cards[card.id]||data.cards[card.id].due<=Date.now()).length
  const dayStreak=streak(data)
  return <>
    <div className="dashboard-title"><div className="eyebrow">EDEXCEL ECONOMICS A · 9EC0</div><h1>Your study dashboard</h1><p>Learn the theory, practise the diagrams and build exam confidence.</p></div>
    <section className="hero">
      <div className="hero-content"><div className="hero-tag"><span/> THEME 1</div><h2>Introduction to markets<br className="desktop-break"/> and market failure</h2>
        <p>From the economic problem to government intervention. Work through the specification at your own pace.</p>
        <div className="button-row"><LinkButton to={`/learn/${next.id}`} variant="hero-primary" icon={BookOpen}>{data.lastTopic?'Continue learning':'Start learning'}</LinkButton><LinkButton to="/checklist" variant="hero-secondary">View specification</LinkButton></div>
      </div>
      <div className="hero-figure" aria-hidden="true">
        <svg viewBox="0 0 395 245">
          <defs><pattern id="hero-grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M 27 0 L 0 0 0 27" fill="none" stroke="rgba(197,242,219,.16)" strokeWidth="1"/></pattern><linearGradient id="hero-area" x1="0" x2="0" y2="1"><stop stopColor="#82e2b0" stopOpacity=".32"/><stop offset="1" stopColor="#82e2b0" stopOpacity=".03"/></linearGradient></defs>
          <rect x="48" y="30" width="312" height="184" rx="3" fill="url(#hero-grid)"/>
          <path d="M55 29V215H368" fill="none" stroke="#99c4ad" strokeWidth="1.2"/>
          <path d="M55 175 L220 120 L55 62Z" fill="url(#hero-area)"/>
          <path d="M55 120H220V214" fill="none" stroke="#b3dfc7" strokeDasharray="4 5" opacity=".68"/>
          <path d="M65 65 L339 161" fill="none" stroke="#b0f3cb" strokeWidth="2.6" strokeLinecap="round"/>
          <path d="M65 173 L339 80" fill="none" stroke="#73d5af" strokeWidth="2.6" strokeLinecap="round"/>
          <circle cx="225" cy="121" r="9" fill="#d2fae2" opacity=".25"/><circle cx="225" cy="121" r="4.5" fill="#d0f7df"/>
          <text x="342" y="77">S</text><text x="343" y="169">D</text><text x="235" y="108">E</text><text x="20" y="34">P</text><text x="370" y="226">Q</text>
        </svg>
      </div>
    </section>
    <div className="stats-grid">
      <Stat title="Theme mastery" value={m.completion+'%'} detail={`${m.mastered} of ${topics.length} subtopics mastered`} icon={Target} tone="green" link="/progress"/>
      <Stat title="Quiz accuracy" value={m.quiz.length?m.accuracy+'%':'—'} detail={`${m.quiz.length} quiz responses`} icon={CheckCircle2} tone="blue" link="/quiz"/>
      <Stat title="Flashcards due" value={String(deckDue)} detail="Ready for active recall" icon={Layers3} tone="violet" link="/cards"/>
      <Stat title="Study streak" value={`${dayStreak} ${dayStreak===1?'day':'days'}`} detail="Consecutive study days" icon={Flame} tone="orange" link="/progress"/>
    </div>
    <div className="section-heading"><div><h2>Theme 1 curriculum</h2><p>Four sections aligned to the Edexcel specification.</p></div><TextLink to="/learn">All topics</TextLink></div>
    <SectionCards data={data}/>
    <div className="dashboard-bottom">
      <section className="card lesson-card"><h2>Next up</h2><p><strong>{next.id} {next.title}</strong></p><p>{next.summary}</p><LinkButton to={`/learn/${next.id}`} icon={BookOpen}>Open lesson</LinkButton></section>
      <section className="card lesson-card"><h2>Recent activity</h2><Activity data={data} limit={3}/></section>
    </div>
  </>
}
function Stat({title,value,detail,icon:Icon,tone,link}:{title:string;value:string;detail:string;icon:typeof Target;tone:string;link:string}) {
  return <a className="card stat" href={`#${link}`}><div className="stat-head"><span className={`stat-icon ${tone}`}><Icon size={19}/></span><span>{title}</span></div><strong>{value}</strong><small>{detail}</small></a>
}
function Activity({data,limit}:{data:Progress;limit:number}) {
  return data.activity.length>0?<ul className="activity">{data.activity.slice(0,limit).map((item,index)=><li key={item.time+'-'+index}><a href={`#${item.link}`}>{item.name}</a><small>{dateFormat(item.time)}</small></li>)}</ul>:<p className="muted">Completed lessons, practice sessions and card reviews appear here.</p>
}
const confidence = ['Again','Hard','Good','Easy'] as const
const intervals = {'Again':10/1440,'Hard':1,'Good':3,'Easy':7}
function schedule(old:CardRecord|undefined,rating:typeof confidence[number]):CardRecord {
  const base=intervals[rating]
  const interval=rating==='Again'?base:Math.max(base,(old?.interval??0)*(rating==='Hard'?1.2:rating==='Good'?2.1:2.8))
  return {due:Date.now()+interval*86_400_000,interval,history:(old?.history??0)+1,confidence:rating}
}
export function Flashcards({initial,cardId,data,update}:{initial?:string;cardId?:string;data:Progress;update:ProgressUpdate}) {
  return <Deck key={initial+':'+cardId} initial={initial} cardId={cardId} data={data} update={update}/>
}
function Deck({initial,cardId,data,update}:{initial?:string;cardId?:string;data:Progress;update:ProgressUpdate}) {
  const [topic,setTopic]=useState(initial??'')
  const [mode,setMode]=useState(cardId?'All cards':'Due now')
  const [flipped,flip]=useState(false)
  const [active,setActive]=useState(cardId??'')
  const [random,setRandom]=useState<string[]>([])
  const [status,setStatus]=useState('')
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    const timer=window.setInterval(()=>setNow(Date.now()),30_000)
    return ()=>window.clearInterval(timer)
  },[])
  const base=flashcards.filter(card=>!topic||card.topic===topic||card.topic.startsWith(topic+'.'))
  const due=base.filter(card=>!data.cards[card.id]||data.cards[card.id].due<=now)
  const queue=(mode==='Due now'?due:mode==='Bookmarked'?base.filter(card=>data.bookmarks.includes(card.id)):base).sort((a,b)=>{
    if(random.length)return random.indexOf(a.id)-random.indexOf(b.id)
    const ra=data.cards[a.id];const rb=data.cards[b.id]
    const strength=(rating?:string)=>rating==='Again'?-3:rating==='Hard'?-2:rating==='Good'?1:rating==='Easy'?2:0
    return strength(ra?.confidence)-strength(rb?.confidence)||(ra?.due??0)-(rb?.due??0)
  })
  const card=queue.find(item=>item.id===active)??queue[0]
  const advance=(from=card)=>{
    if(!from)return
    const position=queue.findIndex(item=>item.id===from.id)
    setActive(queue[(position+1)%queue.length].id)
    flip(false)
  }
  const rate=(rating:typeof confidence[number])=>{
    if(!card||!flipped)return
    const next=schedule(data.cards[card.id],rating)
    update(previous=>logActivity({...previous,cards:{...previous.cards,[card.id]:next}},`Flashcard · ${card.topic} · ${rating}`,`/cards/${card.topic}`))
    setStatus(`${rating} saved. Next review ${rating==='Again'?'in 10 minutes':dateFormat(next.due)}.`)
    advance()
  }
  return <>
    <PageHead eyebrow="SPACED REPETITION" title="Flashcards" description="Recall the answer first, then rate your confidence to schedule the next review." icon={Layers3}/>
    <div className="card deck-controls">
      <label className="select-field">Topic<select value={topic} onChange={e=>{setTopic(e.target.value);flip(false);setActive('')}}><option value="">All topics</option><option value="technique">Exam technique</option>
        {sections.map(section=><optgroup label={section.title} key={section.id}><option value={section.id}>All {section.id}</option>{topics.filter(item=>sectionOf(item.id)===section.id).map(item=><option value={item.id} key={item.id}>{item.id} {item.title}</option>)}</optgroup>)}</select></label>
      <label className="select-field">Deck<select value={mode} onChange={e=>{setMode(e.target.value);flip(false);setActive('')}}>{['Due now','All cards','Bookmarked'].map(item=><option key={item}>{item}</option>)}</select></label>
      <Action variant="secondary" icon={Shuffle} disabled={!queue.length} onClick={()=>{const ids=shuffled(flashcards.map(card=>card.id));setRandom(ids);setActive('');flip(false)}}>Shuffle</Action>
      <Action variant="quiet" disabled={!random.length} onClick={()=>{setRandom([]);setActive('');flip(false)}}>Due order</Action>
    </div>
    <div className="section-heading"><p>{due.length} due · {base.length} in this topic</p><span className="muted" role="status">{status}</span></div>
    {card?<section className="card flashcard">
      <div className="flash-meta"><Pill kind="accent">{card.topic} · {card.kind}</Pill>
        <Action variant={data.bookmarks.includes(card.id)?'primary':'quiet'} icon={Bookmark} aria-label="Bookmark flashcard" aria-pressed={data.bookmarks.includes(card.id)} onClick={()=>update(previous=>({...previous,bookmarks:toggle(previous.bookmarks,card.id)}))}/>
      </div>
      <button className="flash-face" type="button" aria-expanded={flipped} onClick={()=>flip(!flipped)}>
        <span className="eyebrow">{flipped?'ANSWER':'QUESTION'}</span><strong>{flipped?card.back:card.front}</strong><span className="muted">{flipped?'Show question':'Reveal answer'}</span>
      </button>
      <div className="flash-actions"><div className="button-row">{confidence.map((rating,i)=><Action variant={i<2?'secondary':'primary'} key={rating} disabled={!flipped} onClick={()=>rate(rating)}>{rating}</Action>)}</div><Action variant="quiet" onClick={()=>{advance();setStatus('')}}>Skip</Action></div>
      <div className="flash-footer">{topicIndex[card.topic]?<TextLink to={`/learn/${card.topic}`}>Open revision notes</TextLink>:<TextLink to="/technique">Open exam technique</TextLink>}</div>
    </section>:<Empty title={mode==='Due now'?'You’re up to date':'No cards in this deck'}><Action variant="secondary" onClick={()=>{setMode('All cards');flip(false)}}>Show all cards</Action></Empty>}
    <p className="muted spaced">Again returns in 10 minutes. Hard, Good and Easy start at one, three and seven days. Successful reviews lengthen the interval.</p>
  </>
}

export function WeakTopics({data}:{data:Progress}) {
  const attempted=topics.map(topic=>({topic,metric:metricFor(data,topic.id)})).filter(item=>item.metric.answered)
  const weak=attempted.filter(item=>!item.metric.done).sort((a,b)=>a.metric.accuracy-b.metric.accuracy||b.metric.answered-a.metric.answered)
  return <>
    <PageHead eyebrow="PERSONALISED REVISION" title="Weak topics" description="Use your recent quiz performance to decide what to revise next." icon={Brain}/>
    {weak.length?<div className="weak-list">{weak.map(({topic,metric})=><section className="card lesson-card weak-item" key={topic.id}><div><Pill kind="warning">{metric.accuracy}% latest accuracy</Pill><h2>{topic.id} {topic.title}</h2><p>{metric.uniqueCorrect} of {metric.total} questions currently correct.</p></div><div className="button-row"><LinkButton to={`/learn/${topic.id}`}>Notes</LinkButton><LinkButton to={`/cards/${topic.id}`}>Flashcards</LinkButton><LinkButton to={`/quiz/${topic.id}`} variant="primary">Retry practice</LinkButton><LinkButton to={`/bank/${topic.id}`}>Exam questions</LinkButton></div></section>)}</div>:<Empty title={attempted.length?'Studied topics are meeting the mastery target':'Answer a quiz to find weak areas'}><LinkButton to="/quiz" variant="primary">Choose a topic quiz</LinkButton></Empty>}
    <section className="card lesson-card card-section"><h2>Topics still to test</h2><div className="button-row">{topics.filter(topic=>!metricFor(data,topic.id).answered).map(topic=><LinkButton key={topic.id} to={`/quiz/${topic.id}`}>{topic.id} {topic.title}</LinkButton>)}</div>{attempted.length===topics.length&&<p>You have attempted at least one question in every subtopic.</p>}</section>
  </>
}

export function Analytics({data,update}:{data:Progress;update:ProgressUpdate}) {
  const m=metrics(data)
  const [notice,setNotice]=useState('')
  const [pending,setPending]=useState<Progress|null>(null)
  const [reset,setReset]=useState(false)
  const file=useRef<HTMLInputElement>(null)
  const answered=Object.entries(m.byTopic).filter(([,metric])=>metric.answered).sort((a,b)=>b[1].accuracy-a[1].accuracy||b[1].mastery-a[1].mastery)
  const totalRequirements=topics.reduce((acc,topic)=>acc+topic.requirements.length,0)
  const checkedCount=topics.reduce((acc,topic)=>acc+topic.requirements.filter(req=>data.checked.includes(topic.id+req.letter)).length,0)
  const flashMastered=flashcards.filter(card=>['Good','Easy'].includes(data.cards[card.id]?.confidence??'')&&(data.cards[card.id]?.interval??0)>=3).length
  const exportData=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    const a=document.createElement('a');a.href=url;a.download='marketlab-progress.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),200)
    setNotice('Progress backup downloaded.')
  }
  return <>
    <PageHead eyebrow="LEARNING HISTORY" title="Progress and analytics" description="See what you’ve mastered and which concepts need another pass." icon={BarChart3}/>
    <div className="stats-grid">
      <Stat title="Theme mastery" value={m.completion+'%'} detail={`${m.mastered}/${topics.length} subtopics mastered`} icon={Target} tone="green" link="/learn"/>
      <Stat title="Quiz answers" value={String(m.quiz.length)} detail={`${m.correct} correct · ${m.quiz.length-m.correct} incorrect`} icon={CheckCircle2} tone="blue" link="/quiz"/>
      <Stat title="Checklist coverage" value={`${checkedCount}/${totalRequirements}`} detail="Requirements checked" icon={BookOpen} tone="violet" link="/checklist"/>
      <Stat title="Flashcard mastery" value={`${flashMastered}/${flashcards.length}`} detail="Good or Easy with ≥3-day interval" icon={Layers3} tone="orange" link="/cards"/>
    </div>
    <section className="card lesson-card card-section"><h2>Subtopic performance</h2><p>Mastery counts the latest result on each distinct quiz question. A subtopic is mastered once at least 80% of its bank is currently correct. Reading and checklist activity are tracked alongside accuracy.</p>
      {answered.length>0&&<div className="comparison-grid"><div><h3>Strongest attempted</h3><p><TextLink to={`/learn/${answered[0][0]}`}>{topicIndex[answered[0][0]].title}</TextLink> · {answered[0][1].accuracy}%</p></div><div><h3>Lowest accuracy</h3><p><TextLink to={`/learn/${answered.at(-1)![0]}`}>{topicIndex[answered.at(-1)![0]].title}</TextLink> · {answered.at(-1)![1].accuracy}%</p></div></div>}
      <div className="analytics-list">{topics.map(topic=>{const metric=m.byTopic[topic.id];return <div key={topic.id}><TextLink to={`/learn/${topic.id}`}>{topic.id} {topic.title}</TextLink><ProgressBar value={metric.mastery} label={topic.title+' mastery'}/><span>{metric.uniqueCorrect}/{metric.total}</span><Pill kind={metric.done?'good':'neutral'}>{metric.done?'Mastered':data.notes[topic.id]?'Reviewed':metric.answered?'Practising':'To study'}</Pill></div>})}</div>
    </section>
    <div className="dashboard-bottom"><section className="card lesson-card"><h2>Activity</h2><p>Current streak: {streak(data)} {streak(data)===1?'day':'days'}. Total exam responses: {data.exams.reduce((total,run)=>total+run.ids.filter(id=>run.responses[id]?.trim()).length,0)}.</p><Activity data={data} limit={8}/></section><section className="card lesson-card"><h2>Next steps</h2><p>Review the weakest attempted subtopics and use due flashcards to strengthen recall.</p><div className="button-row"><LinkButton to="/weak" variant="primary">Weak topics</LinkButton><LinkButton to="/cards">Flashcard review</LinkButton></div></section></div>
    <div className="card-section"><ExamHistory data={data}/></div>
    <section className="card lesson-card card-section"><h2>Progress backup</h2><p>Export a copy of your progress or import a backup to replace the progress on this device.</p>
      <input type="file" ref={file} className="sr-only" tabIndex={-1} accept=".json,application/json" onChange={async e=>{
        const selected=e.target.files?.[0];e.target.value=''
        if(!selected)return
        try {setPending(parseProgress(await selected.text()));setReset(false);setNotice('Backup validated. Confirm to replace local progress.')}
        catch {setPending(null);setNotice('This file could not be imported. Choose a valid MarketLab progress backup.')}
      }}/>
      <div className="button-row"><Action icon={Download} onClick={exportData}>Export progress</Action><Action variant="secondary" icon={Upload} onClick={()=>file.current?.click()}>Import progress</Action><Action variant="danger" icon={RotateCcw} onClick={()=>{setReset(true);setPending(null);setNotice('Reset clears your study history, saved answers, bookmarks and flashcard schedules on this device.')}}>Reset progress</Action></div>
      {notice&&<p role="status">{notice}</p>}
      {(pending||reset)&&<div className="button-row"><Action variant={reset?'danger':'primary'} onClick={()=>{update(()=>pending??emptyProgress());setNotice(reset?'Progress reset.':'Backup imported.');setPending(null);setReset(false)}}>{reset?'Confirm reset':'Replace progress'}</Action><Action variant="secondary" onClick={()=>{setPending(null);setReset(false);setNotice('Change cancelled.')}}>Cancel</Action></div>}
    </section>
  </>
}

export function Bookmarks({data,update}:{data:Progress;update:ProgressUpdate}) {
  const rows=(ids:string[])=>ids.flatMap(id=>{
    const topic=topicIndex[id]
    if(topic)return [{id,title:topic.title,type:'Lesson',path:`/learn/${id}`}]
    const question=quizQuestions.find(item=>item.id===id)
    if(question)return [{id,title:question.prompt,type:'Quiz question',path:`/quiz/${question.topic}/${id}`}]
    const exam=examIndex[id]
    if(exam)return [{id,title:exam.prompt,type:'Exam question',path:`/bank/${id}`}]
    const card=flashcards.find(item=>item.id===id)
    return card?[{id,title:card.front,type:'Flashcard',path:`/cards/${card.topic}/${id}`}]:[]
  })
  return <>
    <PageHead eyebrow="YOUR STUDY LIST" title="Bookmarks" description="Return to saved lessons, exam questions, flashcards and difficult quiz items." icon={Bookmark}/>
    <section className="card lesson-card"><h2>Saved items</h2>{rows(data.bookmarks).length?rows(data.bookmarks).map(row=><div className="bookmark-row" key={row.id}><a href={`#${row.path}`}><small>{row.type}</small><strong>{row.title}</strong></a><Action variant="quiet" aria-label={`Remove bookmark for ${row.title}`} icon={Bookmark} onClick={()=>update(previous=>({...previous,bookmarks:toggle(previous.bookmarks,row.id)}))}/><ChevronRight size={16}/></div>):<p>No bookmarks yet. Use the bookmark button on any lesson, question or card.</p>}</section>
    <section className="card lesson-card card-section"><h2><Flag size={19}/> Flagged quiz questions</h2>{rows(data.flags).length?rows(data.flags).map(row=><div className="bookmark-row" key={row.id}><a href={`#${row.path}`}><strong>{row.title}</strong></a><Action variant="quiet" icon={Flag} aria-label={`Remove flag for ${row.title}`} onClick={()=>update(previous=>({...previous,flags:toggle(previous.flags,row.id)}))}/></div>):<p>Flag questions during a quiz to revisit them here.</p>}</section>
  </>
}
