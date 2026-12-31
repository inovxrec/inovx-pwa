"""Generates src/seasonal/winter/winter.css from scripts/winter.css.tpl.

Run from the repo root:  python scripts/gen-winter-css.py
Edit the template (or the artwork below), never winter.css itself.
"""
from urllib.parse import quote


def uri(svg):
    return "url(\"data:image/svg+xml," + quote(svg, safe="=:/ ,.'-()") + "\")"


def garland(colours, wire):
    blur = "<defs><filter id='b' x='-1' y='-1' width='3' height='3'><feGaussianBlur stdDeviation='2.2'/></filter></defs>"
    w = f"<path d='M0 1Q12 9 24 1T48 1T72 1T96 1' fill='none' stroke='{wire}' stroke-width='1.3'/>"
    xs = [12, 36, 60, 84]

    def bulb(x, c):
        return (f"<rect x='{x-1.6}' y='4.2' width='3.2' height='2.6' rx='.6' fill='#3A3F57'/>"
                f"<path d='M{x} 6.6c2.3 0 3.3 2.3 3.3 4.2 0 2.4-1.5 4.2-3.3 4.2s-3.3-1.8-3.3-4.2c0-1.9 1-4.2 3.3-4.2z' fill='{c}'/>"
                f"<path d='M{x-1.2} 8.4c.4-.8 1-1.1 1.6-1.1' stroke='#FFFFFF' stroke-opacity='.75' stroke-width='.9' fill='none' stroke-linecap='round'/>")

    def halo(x, c):
        return f"<circle cx='{x}' cy='11' r='6.5' fill='{c}' opacity='.55' filter='url(#b)'/>"

    pairs = list(zip(xs, colours))
    head = "<svg xmlns='http://www.w3.org/2000/svg' width='96' height='18' viewBox='0 0 96 18'>"
    string = head + blur + w + ''.join(halo(x, c) for x, c in pairs[1::2]) + ''.join(bulb(x, c) for x, c in pairs) + "</svg>"
    halos = head + blur + ''.join(halo(x, c) for x, c in pairs[0::2]) + "</svg>"
    return uri(string), uri(halos)


XS, XH = garland(['#E5484D', '#30A46C', '#F5C451', '#BFE3FF'], '#1F3A2B')

HAT = uri("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 32'><path d='M5 24C9 11 21 2 34 6c-4 4-4 10-2 17z' fill='#E5484D'/><path d='M12 20c4-7 10-12 18-13' stroke='#B4232A' stroke-width='2' fill='none' opacity='.5'/><rect x='2' y='21' width='32' height='7' rx='3.5' fill='#F4F8FF'/><circle cx='34.5' cy='6' r='4.2' fill='#F4F8FF'/></svg>")
HOLLY = uri("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 18'><path d='M14 9C10 2 3 3 1 6c3 0 3 3 1 4 3 1 4 4 1 6 5 0 9-2 11-7z' fill='#30A46C'/><path d='M16 9c4-7 11-6 13-3-3 0-3 3-1 4-3 1-4 4-1 6-5 0-9-2-11-7z' fill='#228553'/><circle cx='13' cy='11' r='2.6' fill='#E5484D'/><circle cx='17.5' cy='11.5' r='2.6' fill='#D13B40'/><circle cx='15' cy='7.6' r='2.6' fill='#E5484D'/></svg>")
PINES = uri("<svg xmlns='http://www.w3.org/2000/svg' width='120' height='60' viewBox='0 0 120 60'><path d='M20 8l12 20h-6l10 16h-7l9 14H4l9-14H6l10-16h-6z' fill='#0E2A20'/><path d='M20 8l4 7-4-1-4 1z' fill='#F4F8FF' opacity='.9'/><path d='M78 18l9 15h-5l8 13h-6l7 12H65l7-12h-6l8-13h-5z' fill='#123526'/><path d='M78 18l3 5-3-1-3 1z' fill='#F4F8FF' opacity='.9'/><path d='M104 30l6 10h-3l5 9h-4l5 9H95l5-9h-4l5-9h-3z' fill='#0E2A20'/></svg>")
PINE_GARLAND = uri("<svg xmlns='http://www.w3.org/2000/svg' width='40' height='24'><path d='M0 4Q20 14 40 4' stroke='#1F5C3E' stroke-width='5' fill='none' stroke-linecap='round'/><path d='M2 5l3-4M8 8l2-5M14 10l1-5M20 11l0-5M26 10l-1-5M32 8l-2-5M38 5l-3-4' stroke='#30A46C' stroke-width='1.6' stroke-linecap='round'/><circle cx='20' cy='17' r='4.5' fill='#E5484D'/><circle cx='18.6' cy='15.6' r='1.2' fill='#FFFFFF' opacity='.7'/><rect x='19' y='11' width='2' height='2.4' fill='#F5C451'/><circle cx='6' cy='11' r='2.6' fill='#F5C451'/></svg>")
TREE = uri("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><path d='M20 4l2 4.2 4.6.6-3.3 3.2.8 4.6L20 14.4l-4.1 2.2.8-4.6-3.3-3.2 4.6-.6z' fill='#F5C451'/><path d='M20 12l9 12h-5l8 10H8l8-10h-5z' fill='#30A46C'/><rect x='17.5' y='34' width='5' height='4' fill='#7A4A2A'/><circle cx='16' cy='26' r='1.6' fill='#E5484D'/><circle cx='24' cy='30' r='1.6' fill='#F5C451'/><circle cx='21' cy='21' r='1.4' fill='#BFE3FF'/></svg>")
GLOBE = uri("<svg xmlns='http://www.w3.org/2000/svg' width='96' height='110' viewBox='0 0 96 110'><circle cx='48' cy='46' r='40' fill='#0B1A33' stroke='#BFE3FF' stroke-width='2.5'/><path d='M14 62q34 14 68 0v6q-34 16-68 0z' fill='#F4F8FF'/><path d='M48 20l10 16h-5l8 12h-6l7 11H34l7-11h-6l8-12h-5z' fill='#30A46C'/><path d='M48 14l1.8 3.6 4 .5-2.9 2.8.7 4L48 23l-3.6 1.9.7-4-2.9-2.8 4-.5z' fill='#F5C451'/><path d='M20 92h56l-6 14H26z' fill='#7A4A2A'/><path d='M30 36a22 22 0 0 1 10-12' stroke='#FFFFFF' stroke-opacity='.4' stroke-width='3' fill='none' stroke-linecap='round'/></svg>")

S = lambda *names: ":root:is(" + ",".join(f"[data-season='{n}']" for n in names) + ")"
ANY = S('xmas-egg', 'xmas', 'xmas-full')
WINTER = S('xmas', 'xmas-full')
SNOWY = S('xmas', 'xmas-full')
HAT_ON = S('xmas-egg', 'xmas', 'xmas-full')
PTR = S('xmas-egg', 'xmas', 'xmas-full')
FULL = S('xmas-full')
DRESSED = S('xmas-full')
XF = ":root[data-season='xmas-full']"
HOLLY_ON = S('xmas', 'xmas-full')

flake_rules = "".join(
    f".wn-hero__flakes i:nth-child({i+1}) {{ left: {(i*9.3+4) % 100:.0f}%; animation-delay: {-((i*0.83) % 7):.2f}s; animation-duration: {6 + (i*7) % 5}s; }}\n"
    for i in range(10))

template = open('scripts/winter.css.tpl', encoding='utf-8').read()
out = template
for key, value in {
    'ANY': ANY, 'WINTER': WINTER, 'SNOWY': SNOWY, 'HAT_ON': HAT_ON, 'PTR': PTR, 'FULL': FULL,
    'DRESSED': DRESSED, 'XF': XF, 'HOLLY_ON': HOLLY_ON,
    'XS': XS, 'XH': XH, 'HAT_URI': HAT, 'HOLLY_URI': HOLLY, 'PINES_URI': PINES,
    'PINE_GARLAND_URI': PINE_GARLAND, 'TREE_URI': TREE, 
    'GLOBE_URI': GLOBE, 'FLAKE_RULES': flake_rules,
}.items():
    out = out.replace('@@' + key + '@@', value)
assert '@@' not in out, out[out.index('@@'):out.index('@@') + 40]
open('src/seasonal/winter/winter.css', 'w', encoding='utf-8', newline='').write(out)
print(len(out))
