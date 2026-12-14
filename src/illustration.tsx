export function Illustration(){
 return <svg className="art" viewBox="0 0 610 450" role="img" aria-label="A connected classroom projector, powered speaker and USB-C adapter">
  <defs>
   <linearGradient id="top" x2="0.6" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#dbe6fb"/></linearGradient>
   <linearGradient id="face" x2=".9" y2=".3"><stop stopColor="#d0dcf2"/><stop offset=".94" stopColor="#f9fbff"/><stop offset="1" stopColor="#b0bfdc"/></linearGradient>
   <linearGradient id="side" x2=".4" y2="1"><stop stopColor="#a5b9d8"/><stop offset="1" stopColor="#7388b1"/></linearGradient>
   <linearGradient id="blue" x2="1" y2=".2"><stop stopColor="#17388e"/><stop offset=".92" stopColor="#275bea"/><stop offset="1" stopColor="#1c44c2"/></linearGradient>
   <linearGradient id="metal"><stop stopColor="#627194"/><stop offset=".2" stopColor="#e4eaf4"/><stop offset="1" stopColor="#99afce"/></linearGradient>
   <radialGradient id="lens" cx=".36" cy=".32"><stop stopColor="white"/><stop offset=".17" stopColor="#a2ebff"/><stop offset=".5" stopColor="#486dff"/><stop offset=".8" stopColor="#242d6a"/><stop offset="1" stopColor="#0d1f45"/></radialGradient>
   <radialGradient id="cone"><stop stopColor="#162246"/><stop offset=".77" stopColor="#253766"/><stop offset=".87" stopColor="#08132d"/><stop offset="1" stopColor="#132144"/></radialGradient>
   <pattern id="grille" height="5" width="5" patternUnits="userSpaceOnUse"><circle r="1.5" cx="2.5" cy="2.5" fill="#050e26"/></pattern>
   <filter id="soft" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <ellipse fill="#26478a" opacity=".18" filter="url(#soft)" cx="323" cy="316" rx="231" ry="43"/>
  <ellipse fill="#26478a" opacity=".17" filter="url(#soft)" cx="265" cy="383" rx="117" ry="17"/>
  <path d="M443 263C542 249 594 306 527 333 S385 359 343 384 S210 408 165 369" fill="none" stroke="#103db4" strokeWidth="8"/>
  <path d="M443 261C542 247 594 304 527 331 S385 357 343 382 S210 406 165 367" fill="none" stroke="#477cff" strokeWidth="4"/>
  <g transform="translate(352 88)">
    <path d="M0 18 Q0 6 16 1 L89 -24 Q100 -28 113 -25 L181 -10 Q193 -7 193 8 L193 184 Q193 198 179 204 L105 231 Z" fill="#112044"/>
    <path d="M3 9 L88 -21 Q100 -26 114 -23 L175 -10 Q188 -7 175 -3 L100 25 Z" fill="#455678"/>
    <path d="M90 28 L178 -4 Q192 -8 192 9 L192 184 Q192 198 179 203 L104 231Z" fill="#101b37"/>
    <g transform="matrix(.99 .245 0 1 0 0)">
     <rect width="116" height="208" rx="16" fill="#334975"/><rect x="4" y="4" width="108" height="200" rx="13" fill="#1d2f53"/>
     <circle cx="58" cy="58" r="31" fill="url(#cone)"/><circle cx="58" cy="58" r="14" fill="#0f1c35"/>
     <circle cx="58" cy="141" r="45" fill="url(#cone)"/><circle cx="58" cy="141" r="23" fill="#0f1c35"/>
     <rect x="6" y="6" width="104" height="196" rx="12" fill="url(#grille)" opacity=".84"/>
     <rect x="79" y="178" width="24" height="14" rx="3" fill="#426bff"/><path stroke="white" d="M86 183v4m4-6v8m4-6v4m4-5v6" strokeWidth="2"/>
    </g>
    {[0,1,2].map(i=><circle key={i} cx={76+i*17} cy={-1+i*3.8} r="5" fill="#101c3a" transform="scale(1 .73)"/>)}
    <path d="M134 29l37-14" stroke="#45516b" strokeWidth="3" strokeLinecap="round"/>
  </g>
  <g transform="translate(76 204)">
   <path d="M10 89l20 6v16l-20-6zM214 143l20 5v15l-20-5zM318 99l18-7v13l-18 7z" fill="#1b2948"/>
   <path d="M2 10Q2 0 17 -6L111 -49 Q125 -55 145 -51 L341 -6Q356 -3 356 11V78Q356 94 344 101L250 148Q239 154 224 150L14 100Q1 97 1 82Z" fill="url(#side)"/>
   <path d="M0 9 Q0 -2 13 0L231 53Q244 55 244 72V139Q244 156 229 152L14 101Q0 98 0 84Z" fill="url(#face)"/>
   <path d="M6 3 Q-1 0 19 -8L113 -50Q124 -56 145 -52L340 -7Q362 -1 348 7 L253 54Q241 60 222 55Z" fill="url(#top)"/>
   <path d="M5 23L227 76Q241 79 254 72L356 22" stroke="#657997" opacity=".6" strokeWidth="2" fill="none"/>
   <g transform="matrix(1 .235 0 1 20 28)">
    <rect width="84" height="59" rx="9" fill="#1d2b50"/>
    {Array.from({length:12},(_,i)=><path key={i} d={"M"+(6+i*6.5)+" 5v49"} stroke="#647899" strokeWidth="3"/>)}
    <circle cx="98" cy="9" r="3" fill="#0b9472"/>
   </g>
   <g transform="matrix(1 .235 0 1 179 83)">
    <circle r="46" fill="#a1b3cb"/><circle r="43" fill="#222f4d"/><circle cx="-6" cy="4" r="41" fill="#0c1936" stroke="#46597c" strokeWidth="4"/>
    <circle cx="-7" cy="4" r="33" fill="url(#lens)" stroke="#111a2c" strokeWidth="3"/>
    <path d="M-33 0Q-24 -29 4 -18" fill="none" stroke="white" strokeWidth="3" opacity=".8" strokeLinecap="round"/>
    <ellipse cx="3" cy="18" rx="8" ry="4" fill="#8caaff" opacity=".72"/>
   </g>
   {Array.from({length:11},(_,i)=><path key={i} d={"M"+(275+i*6.5)+" "+(79-i*3.3)+"v37"} stroke="#475e86" strokeWidth="3" strokeLinecap="round"/>)}
   <path d="M88 -16L139 -39L179 -30L130 -7Z" fill="#c7d6ee"/>
   {Array.from({length:7},(_,i)=><path key={i} d={"M"+(98+i*5)+" "+(-15+i*1.1)+"l41 -19"} stroke="#96accc" strokeWidth="2.4"/>)}
   <ellipse cx="264" cy="11" rx="12" ry="5.5" fill="#94a8cc"/><ellipse cx="264" cy="10" rx="9" ry="4" fill="#fefeff"/>
   <path d="M212 1l31 7" stroke="#577bfc" strokeWidth="4" strokeLinecap="round"/>
  </g>
  <path d="M135 351C59 332 33 365 90 386L130 398" fill="none" stroke="#192645" strokeWidth="7"/>
  <g transform="translate(115 330)"><path d="M0 15L39 -3L131 19L94 39Z" fill="#477bff"/><path d="M0 15L94 39V66L0 42Z" fill="url(#blue)"/><path d="M94 39L131 19V47L94 66Z" fill="#133888"/><path d="M101 43l24-13v11l-24 13Z" fill="#0a193d"/><path d="M105 45l16-9" stroke="#879cbd" strokeWidth="2"/></g>
  <path d="M111 384l40 10v18l-40-10Z" fill="#1a2847"/><path d="M151 397l22 5v11l-22-5Z" fill="url(#metal)"/>
 </svg>
}