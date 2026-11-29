'use client';
import Link from 'next/link';

export default function ErrorScreen({reset}:{error:Error;reset:()=>void}){
 return <main className="rift-main"><div className="eyebrow">GRAVIX</div><h1>Chamber unavailable<span>.</span></h1><p>Retry the current screen or return to the main menu.</p><div className="lab-tools"><button className="rift-button" onClick={reset}>Retry screen</button><Link className="rift-button" href="/">Main menu</Link></div></main>;
}
