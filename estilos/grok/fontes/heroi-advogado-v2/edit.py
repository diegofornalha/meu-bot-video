import re
s = open('scene.html', encoding='utf-8').read()
def cut(start_marker, end_marker, new):
    global s
    i = s.index(start_marker); j = s.index(end_marker, i) + len(end_marker)
    s = s[:i] + new + s[j:]

# stamp -> amber X badge (no text)
cut('<g id="a2stamp" transform="rotate(-14)">', '</text>\n   </g>',
 '<g id="a2stamp"><circle r="48" fill="#F59E0B" stroke="#0F172A" stroke-width="6"/><path d="M-18,-18 L18,18 M18,-18 L-18,18" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/></g>')
# client bubble -> short
cut('<g id="a2bub" opacity="0">', 'Depois eu vejo isso…</text>\n  </g>', '''<g id="a2bub" opacity="0">
   <path d="M-120,-56 Q-120,-76 -100,-76 L100,-76 Q120,-76 120,-56 L120,24 Q120,44 100,44 L-20,44 L-60,82 L-52,44 L-100,44 Q-120,44 -120,24 Z" fill="#F8FAFC" stroke="#F59E0B" stroke-width="7" stroke-linejoin="round"/>
   <text x="0" y="0" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="46" fill="#0F172A">Doutor?!</text>
  </g>
  <!-- refusal: bot notification popup, swiped away -->
  <g id="a3pop" opacity="0">
   <rect x="-122" y="-62" width="250" height="140" rx="28" fill="#0F172A"/>
   <rect x="-130" y="-70" width="250" height="140" rx="28" fill="#FFFFFF" stroke="#0F172A" stroke-width="6"/>
   <rect x="-108" y="-40" width="92" height="80" rx="24" fill="#2563EB" stroke="#0F172A" stroke-width="5"/>
   <rect x="-96" y="-28" width="68" height="48" rx="14" fill="#0F172A"/>
   <rect x="-84" y="-18" width="12" height="20" rx="6" fill="#10B981"/><rect x="-52" y="-18" width="12" height="20" rx="6" fill="#10B981"/>
   <rect x="2" y="-26" width="96" height="14" rx="7" fill="#CBD5E1"/><rect x="2" y="0" width="70" height="14" rx="7" fill="#E2E8F0"/>
   <circle cx="104" cy="-62" r="22" fill="#94A3B8" stroke="#0F172A" stroke-width="5"/>
   <path d="M96,-70 L112,-54 M112,-70 L96,-54" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
  </g>''')
# setup panel + pill -> activation toggle
cut('<!-- act5: setup panel -->', 'Você revisa antes de enviar</text>\n  </g>', '''<!-- activation toggle -->
  <g id="tog" opacity="0">
   <rect x="278" y="358" width="540" height="200" rx="44" fill="#0F172A"/>
   <rect id="togcard" x="270" y="350" width="540" height="200" rx="44" fill="#FFFFFF" stroke="#0F172A" stroke-width="6"/>
   <rect x="320" y="408" width="104" height="88" rx="26" fill="#2563EB" stroke="#0F172A" stroke-width="5"/>
   <rect x="334" y="422" width="76" height="54" rx="15" fill="#0F172A"/>
   <rect id="tE1" x="348" y="432" width="14" height="24" rx="7" fill="#64748B"/><rect id="tE2" x="382" y="432" width="14" height="24" rx="7" fill="#64748B"/>
   <rect id="togtrack" x="470" y="400" width="290" height="100" rx="50" fill="#CBD5E1" stroke="#0F172A" stroke-width="6"/>
   <g id="togknob"><circle cx="0" cy="0" r="38" fill="#FFFFFF" stroke="#0F172A" stroke-width="5"/>
    <path d="M-10,-14 A17,17 0 1 0 10,-14" fill="none" stroke="#94A3B8" stroke-width="5" stroke-linecap="round" id="togpow"/><line x1="0" y1="-22" x2="0" y2="-4" stroke="#94A3B8" stroke-width="5" stroke-linecap="round" id="togpow2"/></g>
  </g>''')
# review badge -> icon only
cut('<g id="a6badge" opacity="0" transform="translate(225,776)">', 'Revisado</text>\n  </g>',
 '<g id="a6badge" opacity="0"><circle r="36" fill="#10B981" stroke="#0F172A" stroke-width="5"/><path d="M-15,0 L-5,11 L16,-11" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>')
# client bubble text -> heart
s = s.replace('<text x="0" y="56" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="36" fill="#0F172A">Obrigado, doutor!</text>',
 '<path id="heart" d="M0,70 C-60,30 -66,4 -54,-8 C-40,-22 -16,-18 0,2 C16,-18 40,-22 54,-8 C66,4 60,30 0,70 Z" fill="#10B981" stroke="#0F172A" stroke-width="5" stroke-linejoin="round" transform="translate(0,22) scale(0.75)" opacity="0"/>')
# calendar SEGUNDA after clock
s = s.replace('<!-- act5: portal arch -->', '''<g id="a1cal" opacity="0">
   <rect x="-82" y="-74" width="164" height="156" rx="20" fill="#F8FAFC" stroke="#0F172A" stroke-width="6"/>
   <path d="M-82,-30 L-82,-54 Q-82,-74 -62,-74 L62,-74 Q82,-74 82,-54 L82,-30 Z" fill="#F59E0B" stroke="#0F172A" stroke-width="6" stroke-linejoin="round"/>
   <rect x="-46" y="-92" width="12" height="30" rx="6" fill="#0F172A"/><rect x="34" y="-92" width="12" height="30" rx="6" fill="#0F172A"/>
   <text x="0" y="-41" text-anchor="middle" font-family="Space Mono" font-weight="700" font-size="25" fill="#0F172A">SEGUNDA</text>
   <g id="calx" stroke="#F59E0B" stroke-width="9" stroke-linecap="round"><path d="M-30,-6 L30,54 M30,-6 L-30,54"/></g>
  </g>
  <!-- act5: portal arch -->''')
# rings + cursor on top (after bot, before closing cam)
s = s.replace('''   </g>
  </g>
 </g>
</svg>''', '''   </g>
  </g>
  <circle id="ring1" cx="615" cy="450" r="0" fill="none" stroke="#F59E0B" stroke-width="14" opacity="0"/>
  <circle id="ring2" cx="615" cy="450" r="0" fill="none" stroke="#10B981" stroke-width="10" opacity="0"/>
  <g id="cursor" opacity="0"><path d="M0,0 L0,68 L17,52 L30,80 L43,74 L30,47 L54,47 Z" fill="#FFFFFF" stroke="#0F172A" stroke-width="5" stroke-linejoin="round"/></g>
 </g>
</svg>''')
# overlays: only text zone
s = s.replace('''<div id="topbar"><div id="actpill"><span id="actdot"></span><span id="acttxt">ATO 1 · MUNDO COMUM</span></div><div id="counter">1 / 9</div></div>
<div id="rail"></div>
<div id="banner"><div class="k" id="bk"></div><div class="v" id="bv"></div></div>
''', '')
s = s.replace('</style>', '''#hook1,#hook2{display:block;font-weight:800;font-size:70px;line-height:1.14;letter-spacing:-0.8px;color:#F8FAFC}
#hook2{margin-top:26px}
.ctaword{display:inline-block;background:#F59E0B;color:#0F172A;padding:4px 34px 12px;border-radius:26px;font-weight:800;font-size:96px;letter-spacing:-2px;border:5px solid #0F172A;box-shadow:0 10px 0 #0F172A}
.ctabtn2{display:inline-flex;margin-top:40px;padding:24px 58px;border-radius:999px;background:#FFFFFF;color:#1E3A8A;font-weight:800;font-size:46px;border:4px solid #0F172A;box-shadow:0 10px 0 #0F172A}
</style>''')
s = s.replace('<div id="textzone"><div id="headline"></div><div id="sub"></div></div>', '<div id="textzone"><div id="headline"></div></div>')
# replace script
i = s.index('<script>\nconst $='); j = s.index('</script>', i) + len('</script>')
s = s[:i] + '<script>\n' + open('script.js', encoding='utf-8').read() + '\n</script>' + s[j:]
open('scene.html', 'w', encoding='utf-8').write(s)
print('ok', len(s))
