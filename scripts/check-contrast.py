import re, sys

css = open("app/globals.css").read()
blocks = {}
for m in re.finditer(r'\[data-skin="([a-z]+)"\](\.dark)?\s*\{(.*?)\n\}', css, re.S):
    skin, dark, body = m.group(1), bool(m.group(2)), m.group(3)
    blocks[(skin, "dark" if dark else "light")] = dict(
        re.findall(r'--([a-z0-9-]+):\s*(#[0-9a-fA-F]{3,8})\s*;', body))

def lum(h):
    h = h.lstrip("#")
    if len(h) == 3: h = "".join(c*2 for c in h)
    r, g, b = (int(h[i:i+2], 16)/255 for i in (0, 2, 4))
    f = lambda c: c/12.92 if c <= 0.03928 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r) + 0.7152*f(g) + 0.0722*f(b)

def ratio(a, b):
    l1, l2 = sorted((lum(a), lum(b)), reverse=True)
    return (l1+0.05)/(l2+0.05)

PAIRS = [
    ("foreground","background","body on page",4.5),
    ("card-foreground","card","body on card",4.5),
    ("muted-foreground","background","muted on page",4.5),
    ("muted-foreground","card","muted on card",4.5),
    ("primary-foreground","primary","primary button",4.5),
    ("secondary-foreground","secondary","secondary button",4.5),
    ("accent-foreground","accent","accent chip",4.5),
    ("destructive-foreground","destructive","destructive button",4.5),
    ("success-foreground","success","success badge",4.5),
    # tokens used as TEXT / ICON colour on surfaces
    ("accent-foreground","card","accent TEXT on card",4.5),
    ("accent-foreground","background","accent TEXT on page",4.5),
    ("success","card","success TEXT on card",4.5),
    ("destructive","card","destructive TEXT on card",4.5),
    ("warning","card","warning TEXT on card",4.5),
    # non-text marks
    ("accent-strong","card","accent mark on card",3.0),
    ("accent-strong","background","accent mark on page",3.0),
    ("accent-strong","accent","accent text on accent pill",4.5),
    ("ring","background","focus ring",3.0),
]

fails = []
for (skin, mode), t in sorted(blocks.items()):
    for fg, bg, label, minimum in PAIRS:
        if fg not in t or bg not in t: continue
        r = ratio(t[fg], t[bg])
        if r < minimum:
            fails.append((skin, mode, label, t[fg], t[bg], r, minimum))

print(f"{len(blocks)} blocks checked")
if not fails:
    print("ALL PASS")
for f in fails:
    print(f"  {f[0]:9} {f[1]:5} {f[2]:24} {f[3]} on {f[4]}  {f[5]:5.2f}:1 (want {f[6]})")
