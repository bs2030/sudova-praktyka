#!/usr/bin/env python3
"""Швидка перевірка даних без текстів: поля, коди, посилання висновків, сліди персональних даних, заборонені слова."""
import glob, json, os, re, sys
from common import CAT, DATA, RES, load_index
NEED = ['id', 'title', 'asked', 'result', 'result_note', 'decisive', 'evidence', 'force', 'appeal', 'quote']
PD = [(r'(ОСОБА|ІНФОРМАЦІЯ|НОМЕР|АДРЕСА)_?\d', 'позначка знеособлення'), (r'\b[А-ЯІЇЄҐ][а-яіїєґ’]+ [А-ЯІЇЄҐ]\. ?[А-ЯІЇЄҐ]\.', 'схоже на прізвище'), (r'\b[А-ЯІЇЄҐ]\. ?[А-ЯІЇЄҐ]\. ?[А-ЯІЇЄҐ][а-яіїєґ’]{2,}', 'схоже на прізвище'),
      (r'\b[АА-Я]\d{4}\b', 'схоже на номер частини'), (r'\b\d{10}\b', 'десять цифр підряд'), (r'\+?38 ?\(?0\d{2}', 'телефон')]
WORDS = [(r'\d+ ?%|відсотк\w+ (перемог|шанс)|шанс\w* виграти', 'відсотки або «шанси»')]


def main():
    idx, err, ids, seen = load_index(), [], set(), {}
    files = {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in glob.glob(f'{DATA}/cards/*.json')}
    for k, d in files.items():
        if k not in CAT: err.append(f'{k}: невідома категорія')
        for c in d['cards']: ids.add(str(c['id']))
    for k, d in files.items():
        for c in d['cards']:
            w = f"{k}/{c.get('id')}"
            for f in NEED:
                if not c.get(f): err.append(f'{w}: порожнє поле {f}')
            if c.get('result') not in RES: err.append(f"{w}: результат {c.get('result')}")
            if str(c['id']) not in idx: err.append(f'{w}: немає в index.tsv')
            if len(c.get('title', '')) > 100: err.append(f'{w}: заголовок довший за 100 знаків')
            if not 40 <= len(c.get('quote', '')) <= 420: err.append(f"{w}: довжина цитати {len(c.get('quote', ''))}")
            if c.get('result') in ('vidmovleno',) and not c.get('missing'): err.append(f'{w}: відмова без поля missing')
            t = ' '.join([str(c.get(f) or '') for f in NEED if f != 'id'] + [str(c.get('missing') or '')])
            for r, n in PD + WORDS:
                m = re.search(r, t)
                if m: err.append(f'{w}: {n}: «{m.group(0)}»')
        s = d.get('summary') or {}
        for f in ('works', 'fails', 'evidence', 'diverge'):
            for p in s.get(f) or []:
                miss = [x for x in p['cards'] if str(x) not in ids]
                if miss or not p['cards']: err.append(f"{k}: висновок «{p['text'][:40]}…» посилається на відсутні картки {miss}")
    # Прості тексти для людей: кожне твердження спирається на картки, усі рішення Верховного Суду на місці
    pp = json.load(open(f'{DATA}/people.json', encoding='utf-8')); res = {str(c['id']): c['result'] for d in files.values() for c in d['cards']}
    if set(pp['situations']) != set(CAT): err.append('people.json: теми не збігаються з категоріями')
    for k, s in pp['situations'].items():
        for f in ('can', 'cannot'):
            for p in s[f]:
                if not p['cards'] or any(x not in res for x in p['cards']): err.append(f"people.json/{k}: «{p['text'][:40]}…» без картки")
                if f == 'can' and all(res.get(x) == 'vidmovleno' for x in p['cards']): err.append(f"people.json/{k}: «{p['text'][:40]}…» спирається лише на відмови")
    for t in [*pp['supreme']['for'], *pp['supreme']['against']]:
        if t['id'] not in res: err.append(f"people.json/supreme: немає картки {t['id']}")
    for t in pp['hope']:
        if res.get(t['id']) != 'zadovoleno': err.append(f"people.json/hope: {t['id']} не є виграною справою")
    # Роз'яснення держорганів: тема, автор, документ і посилання обов'язкові
    of = json.load(open(f'{DATA}/official.json', encoding='utf-8'))
    for x in of['items']:
        if not all(x.get(f) for f in ('who', 'doc', 'text')) or not x.get('url', '').startswith('https://') or not x.get('topics') or set(x['topics']) - set(CAT): err.append(f"official.json: «{x.get('text', '')[:40]}…» неповний запис")
    for r, n in PD + WORDS:
        m = re.search(r, re.sub(r'"\d{9}"', '', json.dumps(pp, ensure_ascii=False)))
        if m: err.append(f'people.json: {n}: «{m.group(0)}»')
    print(*err, sep='\n') if err else None
    print('ГАРАЗД' if not err else f'Зауважень: {len(err)}', '| рішень', len(ids)); sys.exit(1 if err else 0)


if __name__ == '__main__': main()
