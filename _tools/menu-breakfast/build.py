import sys, json
out = sys.argv[1]
T = {
 'bg': dict(title='ЗАКУСКА', until='сервира се до 10:00 ч.', per='за порция', brand='КРИСТАН АПАРТАМЕНТИ',
   foot='Елените · Свети Влас',
   items=[('Пържени филийки','със сладко','toast'),('Палачинки','с шоколад или сладко','pancakes'),
          ('Принцеси','с кайма','princesi'),('Континентална','закуска','continental'),('Мекици','със сладко','mekici')]),
 'ru': dict(title='ЗАВТРАК', until='подаётся до 10:00', per='за порцию', brand='АПАРТАМЕНТЫ КРИСТАН',
   foot='Елените · Святой Влас',
   items=[('Жареные гренки','с вареньем','toast'),('Блинчики','с шоколадом или вареньем','pancakes'),
          ('Принцесы','гренки с фаршем','princesi'),('Континентальный','завтрак','continental'),('Мекицы','пончики с вареньем','mekici')]),
 'en': dict(title='BREAKFAST', until='served until 10:00', per='per portion', brand='KRISTAN APARTMENTS',
   foot='Elenite · Sveti Vlas',
   items=[('French toast','with jam','toast'),('Pancakes','with chocolate or jam','pancakes'),
          ('Printsesi','toasted bread with minced meat','princesi'),('Continental','breakfast','continental'),('Mekitsi','fried dough with jam','mekici')]),
}
PANCAKES = '''<svg viewBox="0 0 420 230" class="art" aria-hidden="true">
  <defs>
    <linearGradient id="pc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3cf93"/><stop offset=".55" stop-color="#e2ae66"/><stop offset="1" stop-color="#c98a43"/></linearGradient>
    <linearGradient id="ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3220"/><stop offset="1" stop-color="#3b1e12"/></linearGradient>
    <radialGradient id="pl" cx=".5" cy=".45" r=".6"><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#e9eef0"/></radialGradient>
  </defs>
  <ellipse cx="210" cy="182" rx="176" ry="38" fill="url(#pl)" stroke="#d9e2e4" stroke-width="2"/>
  <ellipse cx="210" cy="182" rx="130" ry="25" fill="none" stroke="#e6ecee" stroke-width="2"/>
  <g stroke="#b97a3a" stroke-width="1.2">
    <path d="M100 166c0-13 49-23 110-23s110 10 110 23v6c0 13-49 23-110 23s-110-10-110-23z" fill="url(#pc)"/>
    <path d="M104 148c0-13 47-23 106-23s106 10 106 23v7c0 13-47 23-106 23s-106-10-106-23z" fill="url(#pc)"/>
    <path d="M100 130c0-13 49-23 110-23s110 10 110 23v7c0 13-49 23-110 23s-110-10-110-23z" fill="url(#pc)"/>
    <path d="M106 112c0-13 46-23 104-23s104 10 104 23v7c0 13-46 23-104 23s-104-10-104-23z" fill="url(#pc)"/>
  </g>
  <path d="M120 108c14-12 50-18 90-18s76 6 90 18c-4 6-10 10-18 12 0 10-4 18-9 18s-9-8-9-16c-16 3-34 4-54 4-6 0-12 0-18-1 0 14-5 24-11 24s-10-10-10-25c-18-3-33-7-41-12z" fill="url(#ch)"/>
  <path d="M150 100c18-6 40-8 60-8" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="236" cy="99" r="5" fill="#c43a3a"/><circle cx="252" cy="104" r="4" fill="#d24848"/>
</svg>'''
FLOURISH = '''<svg viewBox="0 0 80 80" aria-hidden="true"><g fill="none" stroke="#1f5c63" stroke-width="2.2" stroke-linecap="round">
<path d="M6 74V30C6 16 16 6 30 6h44"/><path d="M16 74V36c0-11 9-20 20-20h38" stroke-opacity=".45"/>
<path d="M30 30c8 0 12 6 8 11s-11 2-10-4"/><circle cx="6" cy="74" r="2.5" fill="#1f5c63"/><circle cx="74" cy="6" r="2.5" fill="#1f5c63"/></g></svg>'''
for lang, t in T.items():
    rows=''
    for i,(name,sub,img) in enumerate(t['items'],1):
        pic = PANCAKES if img=='pancakes' else f'<img src="{img}.png" class="art" alt="">'
        cls = ' long' if len(name) > 13 else ''
        rows += f'''<div class="row"><div class="num">{i}</div><div class="txt"><div class="name{cls}">{name}</div><div class="sub">{sub}</div></div><div class="pic">{pic}</div></div>
<div class="rule"><span></span><i></i><span></span></div>'''
    rows = rows.rsplit('<div class="rule">',1)[0]
    html=f'''<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>
@font-face{{font-family:CG;src:url(cormorant-garamond-cyrillic-700-normal.woff2);font-weight:700;unicode-range:U+0400-04FF}}
@font-face{{font-family:CG;src:url(cormorant-garamond-latin-700-normal.woff2);font-weight:700}}
@font-face{{font-family:CG;src:url(cormorant-garamond-cyrillic-600-normal.woff2);font-weight:600;unicode-range:U+0400-04FF}}
@font-face{{font-family:CG;src:url(cormorant-garamond-latin-600-normal.woff2);font-weight:600}}
*{{box-sizing:border-box;margin:0}}
html,body{{width:1200px;height:1700px;background:#fff}}
body{{font-family:Inter,sans-serif;color:#143d42;position:relative;font-variant-numeric:lining-nums}}
.frame{{position:absolute;inset:34px;border:3px solid #1f5c63}}
.frame2{{position:absolute;inset:48px;border:1px solid rgba(31,92,99,.45)}}
.dm{{position:absolute;width:17px;height:17px;background:#fff;border:3px solid #1f5c63;transform:rotate(45deg)}}
.tl{{top:20px;left:20px}} .tr{{top:20px;right:20px;transform:scaleX(-1)}} .bl{{bottom:20px;left:20px;transform:scaleY(-1)}} .br{{bottom:20px;right:20px;transform:scale(-1,-1)}}
.page{{position:absolute;inset:48px;padding:56px 70px 40px;display:flex;flex-direction:column}}
.brand{{text-align:center;font-size:20px;letter-spacing:.42em;font-weight:600;color:#c0703f}}
h1{{font-family:CG;font-weight:700;font-size:150px;line-height:1;text-align:center;letter-spacing:.06em;color:#1f5c63;margin-top:12px}}
.until{{display:flex;align-items:center;justify-content:center;gap:22px;font-size:26px;color:#4a6a6e;margin-top:8px}}
.until span{{width:120px;height:1.5px;background:#1f5c63;opacity:.55}}
.price{{text-align:center;margin-top:18px}}
.price b{{font-family:CG;font-weight:700;font-size:92px;font-variant-numeric:lining-nums;line-height:1;color:#143d42}}
.price small{{display:block;font-size:20px;letter-spacing:.18em;text-transform:uppercase;color:#7b8f90;margin-top:2px}}
.rows{{margin-top:30px;flex:1;display:flex;flex-direction:column;justify-content:space-between}}
.row{{display:grid;grid-template-columns:76px minmax(0,1fr) 360px;align-items:center;gap:26px;height:205px}}
.num{{width:62px;height:62px;border-radius:50%;background:#1f5c63;color:#fff;display:grid;place-items:center;font-family:Inter;font-weight:600;font-size:28px;box-shadow:0 0 0 5px #fff,0 0 0 6.5px rgba(31,92,99,.4)}}
.name{{font-family:CG;font-weight:700;font-size:48px;line-height:1.02;text-transform:uppercase;letter-spacing:.02em;color:#143d42}}
.name.long{{font-size:41px}}
.sub{{font-family:CG;font-weight:600;font-size:34px;line-height:1.1;color:#1f5c63;font-style:italic;margin-top:4px}}
.pic{{height:205px;display:flex;align-items:center;justify-content:center}}
.art{{max-width:360px;max-height:195px;width:auto;height:auto}}
svg.art{{width:330px;height:180px}}
.rule{{display:flex;align-items:center;gap:14px;padding-left:102px;padding-right:380px}}
.rule span{{flex:1;height:1.5px;background:rgba(31,92,99,.35)}}
.rule i{{width:9px;height:9px;transform:rotate(45deg);background:#1f5c63}}
.foot{{text-align:center;font-size:19px;letter-spacing:.3em;color:#7b8f90;margin-top:18px}}
</style></head><body>
<div class="frame"></div><div class="frame2"></div>
<i class="dm" style="top:27px;left:27px"></i><i class="dm" style="top:27px;right:27px"></i><i class="dm" style="bottom:27px;left:27px"></i><i class="dm" style="bottom:27px;right:27px"></i>
<div class="page">
 <div class="brand">{t['brand']}</div>
 <h1>{t['title']}</h1>
 <div class="until"><span></span>{t['until']}<span></span></div>
 <div class="price"><b>4 €</b><small>{t['per']}</small></div>
 <div class="rows">{rows}</div>
 <div class="foot">{t['foot']}</div>
</div></body></html>'''
    open(f'{out}/menu-{lang}.html','w').write(html)
