import React from 'react'
export function Brand(){
 return <div className="brand"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#ffcf22" d="M18 1h12v13l11-6 6 10-11 6 11 6-6 10-11-6v13H18V34L7 40 1 30l11-6L1 18 7 8l11 6Z"/><path stroke="#05234b" strokeWidth="2.4" strokeLinecap="round" fill="none" d="M24 9v30m4-25c-7-5-12 4-3 7s4 8-1 9-3 5-1 6"/><circle cx="28" cy="14" r="2" fill="#05234b"/></svg><div>SAMU<small>MARGA MARGA</small></div></div>
}
export function Ambulance(){
 return <svg className="ambulance" viewBox="0 0 480 208" aria-hidden="true">
 <defs><linearGradient id="yellow" x2="0" y2="1"><stop stopColor="#ffe361"/><stop offset="1" stopColor="#f6b609"/></linearGradient><linearGradient id="glass" x2="1" y2="1"><stop stopColor="#315780"/><stop offset="1" stopColor="#061932"/></linearGradient></defs>
 <path stroke="#315680" strokeWidth="2" fill="none" d="M1 166h66l8-18 8 19h317l14-30 8 29h58"/><ellipse cx="237" cy="182" rx="205" ry="9" fill="#031328"/>
 <path fill="#338dfa" d="M92 33v-9h45v9m173 0V21h41v12"/><path fill="#ff505c" d="M321 21h30v11h-30z"/>
 <path fill="url(#yellow)" d="M52 154V49Q52 31 72 31h255q23 0 35 17l36 52 33 12q9 4 9 19v30H52z"/>
 <path fill="#f9fcff" d="M52 83h222v38H52zM280 105h119l33 11v6H280z"/>
 <path fill="#07326c" d="M52 118h387v8H52zm0 13h167v4H52z"/>
 <g fill="url(#glass)"><path d="M291 49h42q10 0 15 10l29 39h-86z"/><rect x="70" y="46" width="117" height="30" rx="5"/><rect x="193" y="46" width="64" height="30" rx="5"/></g>
 <path stroke="#b98716" fill="none" d="M279 149V42h57q14 0 20 13l33 46v11m-118 35V41H64v108h26m70 0h111"/>
 <path d="M294 51h18l30 45h-17zM99 47h20l20 28h-20z" fill="#ffffff" opacity=".13"/>
 <text x="85" y="111" fontSize="33" fontFamily="Arial" fontWeight="900" fill="#06316a">SAMU</text>
 <text x="211" y="109" fontSize="22" fontWeight="900" fill="#07326c">131</text>
 <path stroke="#0e345f" strokeWidth="5" d="M292 111h17m-87 26v7m-8-7v7"/>
 <path fill="#0a2344" d="M45 148h49v17H45zm109 3h179v14H154zm238-6h52v20h-52z"/><rect x="421" y="127" width="19" height="12" rx="3" fill="#fff"/><rect x="52" y="94" width="9" height="22" fill="#e02d41"/>
 {[125,365].map(x=><g key={x}><circle cx={x} cy="156" r="33" fill="#06162c"/><circle cx={x} cy="156" r="25" fill="#172a42" stroke="#344966"/><circle cx={x} cy="156" r="15" fill="#d9e4ed"/><circle cx={x} cy="156" r="7" fill="#435b76"/></g>)}
 </svg>
}
