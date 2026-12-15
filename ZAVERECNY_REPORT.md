# Závěrečný report – Rozklikávací rozpočet obce Stará Huť

Datum lokální úpravy: 11. 12. 2026

## Provedené změny

- Nový veřejný název, podtitul, stav rozpočtu a připravený přepínač rozpočtových roků.
- Navigace: Souhrn, Příjmy, Výdaje, Investice, Rozpočtové změny a O rozpočtu.
- Souhrn se čtyřmi ukazateli, vysvětlením salda a odkazy do detailů.
- Srozumitelnější terminologie při zachování odborných údajů v detailu.
- Rozpočtové názvy jsou pro veřejnost očištěné od běžných zkratek a zjevných překlepů; kódy a částky zůstávají beze změny.
- Detail příjmů a výdajů s grafickým přehledem, podíly, hledáním, filtrem, řazením, přepínačem jednotek a CSV exportem.
- Samostatný přehled kapitálových výdajů v záložce Investice.
- Prázdná, ale připravená historie rozpočtových změn bez fiktivních opatření.
- Informační stránka, identifikace rozpočtu a slovník pojmů.
- Responzivní rozhraní, viditelné zaměření, klávesnicová navigace, textové alternativy grafů a dotykově ovladatelné vysvětlivky.
- Titulek, meta description, Open Graph metadata, favicon a vlastní chybová stránka.
- Oddělená metadata, data, výpočty a rozhraní; rozšířená dokumentace údržby.

## Finanční kontrola

| Ukazatel | Hodnota |
|---|---:|
| Celkové příjmy | 61 288 tis. Kč |
| Celkové výdaje | 61 154 tis. Kč |
| Saldo | +134 tis. Kč |
| Financování | 5 784 tis. Kč |
| Kapitálové výdaje / investice | 23 203 tis. Kč |

- Součty aplikace odpovídají kontrolním hodnotám rozpočtových podkladů.
- Součty příjmových kategorií, výdajových kategorií a druhů výdajů odpovídají příslušným celkům.
- Financování je oddělené od příjmů a výdajů.
- Rozpočtové podklady mají stejné SHA-256 otisky jako soubory v bezpečné záloze; finanční hodnoty nebyly změněny.
- Výdajová položka Hasiči, paragraf 5512, položka 6123 je na pokyn správce veřejně označena jako „Nové hasičské auto“.

## Technické testy

- Python ověřovací skript: úspěšný.
- JavaScript syntaktická kontrola: úspěšná.
- Bez duplicitních HTML identifikátorů.
- Všechny prvky vyžadované JavaScriptem jsou v HTML.
- Všechny lokální assety jsou dostupné v projektu.
- Formátování jednotek ověřeno pro Kč, tis. Kč a mil. Kč.
- Statická kontrola citlivých údajů, přístupových údajů a pracovních poznámek nenašla problém.

Automatizovaná vizuální kontrola v prohlížeči nebyla v prostředí Codexu možná, protože izolovaný prohlížeč nemá přístup k místní adrese ani k protokolu file. Před veřejným nasazením je proto nutná krátká ruční kontrola na počítači a mobilu.

## Údaje k doplnění správcem

- Datum schválení rozpočtu.
- Číslo usnesení zastupitelstva.
- Skutečné datum poslední aktualizace rozpočtových dat.
- Ověřené odkazy na oficiální rozpočet, rozpočtová opatření, střednědobý výhled, závěrečný účet a web obce.
- První skutečné rozpočtové opatření roku 2027, podle kterého se upřesní importní formát.

## Známá omezení a doporučení

- Aplikace nyní obsahuje pouze rok 2027; přepínání je datově připravené, ale zůstává deaktivované.
- Nejsou načtena rozpočtová opatření ani skutečné čerpání.
- Oficiální odkazy se nezobrazují, dokud nejsou ověřené a doplněné.
- Před publikací provést ruční kontrolu v aktuálních verzích Chrome, Edge nebo Firefoxu a na mobilním telefonu.
- Po získání prvního rozpočtového opatření samostatně navrhnout a otestovat import bez zpětné změny schválené základny.

## Připravenost

Lokální verze je funkčně a datově připravená k uživatelskému testování. Do veřejné produkce nebyla nasazena. Veřejné zveřejnění doporučuji až po doplnění identifikačních údajů a odkazů, ruční vizuální kontrole a výslovném schválení.
