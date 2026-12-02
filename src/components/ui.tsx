import type { ReactNode, ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight, ChevronRight } from 'lucide-react'
export function PageHead({eyebrow,title,description,icon:Icon,children}: {eyebrow?:string;title:string;description?:string;icon?:LucideIcon;children?:ReactNode}) {
  return <header className="page-head"><div><div className="eyebrow">{Icon&&<Icon size={16}/>} {eyebrow}</div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children}</header>
}
export function Action({icon:Icon,variant='primary',children,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{icon?:LucideIcon;variant?:'primary'|'secondary'|'quiet'|'danger'}) {
  return <button type="button" {...props} className={`button ${variant} ${props.className??''}`}>{Icon&&<Icon size={17} aria-hidden="true"/>}{children}</button>
}
export function LinkButton({to,children,variant='secondary',icon:Icon}: {to:string;children:ReactNode;variant?:string;icon?:LucideIcon}) {
  return <a className={`button ${variant}`} href={`#${to}`}>{Icon&&<Icon size={17} aria-hidden="true"/>}{children}</a>
}
export function TextLink({to,children}: {to:string;children:ReactNode}) {
  return <a className="text-link" href={`#${to}`}>{children}<ArrowUpRight size={15} aria-hidden="true"/></a>
}
export function ProgressBar({value,label}:{value:number;label:string}) {
  return <div className="progress-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{width:`${value}%`}}/></div>
}
export function Empty({title,children}:{title:string;children?:ReactNode}) {
  return <div className="card empty"><h2>{title}</h2>{children}</div>
}
export function Breadcrumb({items}:{items:{name:string;href?:string}[]}) {
  return <nav className="breadcrumb" aria-label="Breadcrumb">{items.map((item,i)=><span key={item.name}>{i>0&&<ChevronRight size={13} aria-hidden="true"/>}{item.href?<a href={`#${item.href}`}>{item.name}</a>:<span aria-current="page">{item.name}</span>}</span>)}</nav>
}
export function Pill({children,kind='neutral'}:{children:ReactNode;kind?:'neutral'|'accent'|'warning'|'good'}) {return <span className={`pill ${kind}`}>{children}</span>}
