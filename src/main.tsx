import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Activity, BarChart3, BookOpen, Bookmark, Brain, ChartNoAxesCombined, ChevronDown, ChevronLeft, ClipboardList, GraduationCap, LayoutDashboard, Layers3, ListChecks, Menu, Moon, Search, Sun, TimerReset, X, Zap } from 'lucide-react'
import { diagramNames, sections, sectionOf, topicIndex, topics, type DiagramId } from './content/spec'
import { examQuestions } from './content/exam'
import { flashcards } from './content/flashcards'
import { quizQuestions } from './content/questions'
import { useProgress, metricFor, recordAnswer, logActivity } from './state'
import { Action, Empty, LinkButton } from './components/ui'
import { Checklist, Learn, Technique } from './components/Learn'
import { DiagramLab } from './components/Diagrams'
import { Quizzes } from './components/Quiz'
import { ExamBank, Simulator } from './components/Exam'
import { Analytics, Bookmarks, Dashboard, Flashcards, WeakTopics } from './components/Revision'
import './style.css'

const navigation = [
  { title:'Study', entries:[
    {id:'', label:'Dashboard', icon:LayoutDashboard},
    {id:'learn', label:'Learn', icon:BookOpen},
    {id:'checklist', label:'Specification checklist', icon:ListChecks},
    {id:'diagrams', label:'Interactive diagrams', icon:ChartNoAxesCombined},
  ] },
  { title:'Practice', entries:[
    {id:'quiz', label:'Topic quizzes', icon:Zap},
    {id:'bank', label:'Examination question bank', icon:ClipboardList},
    {id:'simulator', label:'Examination simulator', icon:TimerReset},
    {id:'cards', label:'Flashcards', icon:Layers3},
    {id:'technique', label:'Examination technique', icon:GraduationCap},
  ] },
  { title:'My Study', entries:[
    {id:'weak', label:'Weak topics', icon:Brain},
    {id:'progress', label:'Progress and analytics', icon:BarChart3},
    {id:'bookmarks', label:'Bookmarks', icon:Bookmark},
  ] },
] as const
const readHash=()=>location.hash.replace(/^#\/?/,'').split('/').filter(Boolean)
const getUi=(name:string)=>{try{return localStorage.getItem('marketlab-ui-'+name)}catch{return null}}
const setUi=(name:string,value:string)=>{try{localStorage.setItem('marketlab-ui-'+name,value)}catch{/* optional preference */}}

function SearchDialog({dialog,close}:{dialog:React.RefObject<HTMLDialogElement|null>;close:()=>void}) {
  const [query,search]=useState('')
  const searchable=[
    ...topics.map(topic=>({title:`${topic.id} ${topic.title}`,type:'Lesson',search:topic.definitions.map(item=>item.term).join(' ')+' '+topic.requirements.map(item=>item.objective+' '+item.explanation).join(' '),path:`/learn/${topic.id}`})),
    ...Object.entries(diagramNames).map(([id,title])=>({title,type:'Diagram',search:'graph curves',path:`/diagrams/${id}`})),
    ...examQuestions.map(q=>({title:q.prompt,type:`${q.marks}-mark question`,search:q.topics.join(' ')+' '+(q.context??'')+' '+q.type,path:`/bank/${q.id}`})),
    ...quizQuestions.map(q=>({title:q.prompt,type:'Quiz',search:q.topic+' '+q.difficulty,path:`/quiz/${q.topic}/${q.id}`})),
    ...flashcards.map(card=>({title:card.front,type:'Flashcard',search:card.topic+' '+card.kind,path:`/cards/${card.topic}/${card.id}`})),
    ...navigation.flatMap(group=>group.entries.map(item=>({title:item.label,type:'Page',search:'',path:`/${item.id}`}))),
  ]
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results=words.length?searchable.map(item=>{
    const lowerTitle=item.title.toLowerCase(), all=(item.title+' '+item.search).toLowerCase()
    const match=words.every(word=>all.includes(word))
    return {item,score:match?(words.every(word=>lowerTitle.includes(word))?3:1):0}
  }).filter(result=>result.score).sort((a,b)=>b.score-a.score).slice(0,14).map(result=>result.item):searchable.slice(0,5)
  return <dialog className="search-dialog" ref={dialog} onClose={()=>search('')} onClick={e=>{if(e.target===dialog.current)close()}} aria-label="Search MarketLab">
    <div className="search-inner"><form onSubmit={e=>{e.preventDefault();if(results[0]){location.hash=results[0].path;close()}}}>
      <Search size={22}/><input aria-label="Search all content" autoFocus type="search" placeholder="Search topics, diagrams and questions…" value={query} onChange={e=>search(e.target.value)}/>
      <Action icon={X} variant="quiet" aria-label="Close search" onClick={close}/></form>
    <p className="search-label">{words.length?`${results.length===14?'First 14':results.length} results`:'Browse lessons'}</p>
    <div className="search-results">{results.map(item=><a href={`#${item.path}`} onClick={close} key={item.path}><small>{item.type}</small><strong>{item.title}</strong></a>)}{!results.length&&<p>Try a topic number or a specific economic term.</p>}</div></div>
  </dialog>
}

function App() {
  const {data,setData,storageIssue}=useProgress()
  const [route,setRoute]=useState(readHash)
  const [dark,setDark]=useState(()=>getUi('theme')==='dark'||(getUi('theme')===null&&window.matchMedia('(prefers-color-scheme: dark)').matches))
  const [collapsed,setCollapsed]=useState(()=>getUi('sidebar')==='collapsed')
  const [mobile,setMobile]=useState(false)
  const [expanded,setExpanded]=useState(()=>readHash()[0]==='learn')
  const dialog=useRef<HTMLDialogElement>(null)
  const main=useRef<HTMLElement>(null)
  const menu=useRef<HTMLButtonElement>(null)
  const sidebar=useRef<HTMLElement>(null)
  const [page='',id,detail]=route
  const current=navigation.flatMap(item=>[...item.entries]).find(item=>item.id===page)
  const openSearch=()=>{if(dialog.current&&!dialog.current.open)dialog.current.showModal()}
  useEffect(()=>{
    const change=()=>{setRoute(readHash());setMobile(false);window.scrollTo(0,0);main.current?.focus({preventScroll:true})}
    const shortcut=(event:KeyboardEvent)=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch()}
      if(event.key==='Escape')setMobile(previous=>{if(previous)requestAnimationFrame(()=>menu.current?.focus());return false})
    }
    window.addEventListener('hashchange',change);window.addEventListener('keydown',shortcut)
    return ()=>{window.removeEventListener('hashchange',change);window.removeEventListener('keydown',shortcut)}
  },[])
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';setUi('theme',dark?'dark':'light')},[dark])
  useEffect(()=>setUi('sidebar',collapsed?'collapsed':'expanded'),[collapsed])
  useEffect(()=>{
    if(page!=='learn')return
    setExpanded(true)
    if(id&&Object.hasOwn(topicIndex,id))setData(previous=>previous.lastTopic===id?previous:{...previous,lastTopic:id})
  },[page,id,setData])
  useEffect(()=>{
    if(!mobile)return
    const links=()=>Array.from(sidebar.current?.querySelectorAll<HTMLElement>('a[href], button')??[]).filter(item=>item.offsetParent!==null)
    links()[0]?.focus()
    const trap=(event:KeyboardEvent)=>{
      if(event.key!=='Tab')return
      const items=links()
      if(!items.length)return
      if(event.shiftKey&&document.activeElement===items[0]){event.preventDefault();items.at(-1)?.focus()}
      if(!event.shiftKey&&document.activeElement===items.at(-1)){event.preventDefault();items[0].focus()}
    }
    document.addEventListener('keydown',trap)
    return ()=>document.removeEventListener('keydown',trap)
  },[mobile])
  useEffect(()=>{document.title=`${current?.label??'Page not found'} | MarketLab`},[current])
  const diagramId=id&&Object.hasOwn(diagramNames,id)?id as DiagramId:undefined
  const diagramAttempt=(attemptId:string,correct:boolean)=>{
    const graphId=attemptId.split('-').at(-1) as DiagramId
    const topic=topics.find(topic=>topic.diagrams.includes(graphId))?.id??'1.2.6'
    setData(previous=>logActivity(recordAnswer(previous,attemptId,topic,correct,'diagram'),`Diagram practice · ${diagramNames[graphId]}`,`/diagrams/${graphId}`))
  }
  const pages = {
    '':<Dashboard data={data}/>,
    learn:<Learn id={id} data={data} update={setData}/>,
    checklist:<Checklist data={data} update={setData}/>,
    diagrams:<DiagramLab key={diagramId??'market'} initial={diagramId} onRecord={diagramAttempt}/>,
    quiz:<Quizzes id={id} questionId={detail} data={data} update={setData}/>,
    bank:<ExamBank id={id} data={data} update={setData}/>,
    simulator:<Simulator id={id} data={data} update={setData}/>,
    cards:<Flashcards initial={id} cardId={detail} data={data} update={setData}/>,
    technique:<Technique/>,
    weak:<WeakTopics data={data}/>,
    progress:<Analytics data={data} update={setData}/>,
    bookmarks:<Bookmarks data={data} update={setData}/>,
  }
  return <div className={`app-shell ${collapsed?'sidebar-collapsed':''} ${mobile?'mobile-open':''}`}>
    <a href="#main-content" className="skip-link" onClick={e=>{e.preventDefault();main.current?.focus()}}>Skip to content</a>
    {mobile&&<button type="button" className="mobile-shade" onClick={()=>{setMobile(false);menu.current?.focus()}} aria-label="Close navigation"/>}
    <aside className="sidebar" id="main-navigation" ref={sidebar}>
      <div className="brand-row"><a className="brand" href="#/" aria-label="MarketLab dashboard"><span className="brand-icon"><Activity size={23}/></span><span className="brand-text"><strong>MarketLab</strong><small>ECONOMICS A-LEVEL</small></span></a><button className="icon-button close-menu" aria-label="Close navigation" onClick={()=>{setMobile(false);menu.current?.focus()}}><X size={20}/></button></div>
      <nav aria-label="Main navigation" className="sidebar-nav">
        {navigation.map(group=><div key={group.title} className="nav-group"><div className="group-title">{group.title}</div>{group.entries.map(({id,label,icon:Icon})=><div key={label}>
          <div className="nav-line"><a href={id?`#/${id}`:'#/'} title={label} aria-current={page===id?'page':undefined} className={page===id?'active':''}><Icon size={18}/><span>{label}</span></a>{id==='learn'&&<button className="nav-expand" title="Toggle course sections" aria-label="Toggle course sections" aria-expanded={expanded} onClick={()=>{if(collapsed&&!mobile)setCollapsed(false);setExpanded(!expanded)}}><ChevronDown size={15}/></button>}</div>
          {id==='learn'&&expanded&&<div className="subnav">{sections.map(section=>{
            const set=topics.filter(topic=>sectionOf(topic.id)===section.id)
            const done=set.filter(topic=>metricFor(data,topic.id).done).length
            return <a href={`#/learn/${section.id}`} className={route[1]&&sectionOf(route[1])===section.id&&page==='learn'?'current':''} key={section.id}><span>{section.id} {section.title}</span><small>{done}/{set.length}</small></a>
          })}</div>}
        </div>)}</div>)}
      </nav>
      <footer className="sidebar-footer"><div className="course-id"><span className="stat-icon green"><GraduationCap size={18}/></span><div><strong>Edexcel Economics A</strong><small>Theme 1 · 9EC0</small></div></div><button type="button" className="icon-button collapse-button" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} title={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setCollapsed(!collapsed)}><ChevronLeft size={18}/></button></footer>
    </aside>
    <div className="main-frame">
      <header className="topbar">
        <button ref={menu} className="icon-button menu-button" aria-label="Open navigation" aria-controls="main-navigation" aria-expanded={mobile} onClick={()=>setMobile(!mobile)}><Menu size={21}/></button>
        <span className="topbar-label">{current?.label??'MarketLab'}</span>
        <div className="topbar-actions"><button className="search-trigger" aria-label="Search MarketLab" onClick={openSearch}><Search size={17}/><span>Search anything…</span><kbd>Ctrl K</kbd></button><button className="icon-button theme-button" aria-label={dark?'Switch to light mode':'Switch to dark mode'} title={dark?'Light mode':'Dark mode'} onClick={()=>setDark(!dark)}>{dark?<Sun size={20}/>:<Moon size={19}/>}</button></div>
      </header>
      <main id="main-content" ref={main} tabIndex={-1} className="main-content">
        {storageIssue&&<div className="feedback negative" role="alert">{storageIssue}</div>}
        {Object.hasOwn(pages,page)?pages[page as keyof typeof pages]:<Empty title="Page not found"><LinkButton to="/">Back to dashboard</LinkButton></Empty>}
        <footer className="app-footer"><span>MarketLab · Edexcel Economics A Theme 1</span><span>Original independent study material</span></footer>
      </main>
    </div>
    <SearchDialog dialog={dialog} close={()=>dialog.current?.close()}/>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
