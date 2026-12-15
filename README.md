# Rozklikávací rozpočet obce Stará Huť

Lokální statická webová aplikace pro veřejný přehled rozpočtu obce. Aktuálně obsahuje schválený rozpočet na rok 2027. Nevyžaduje databázi, placenou službu ani externí JavaScriptovou knihovnu.

## Spuštění

Pro rychlou kontrolu lze otevřít `index.html` přímo v prohlížeči. Pro spolehlivé otestování všech funkcí je vhodnější spustit v kořenové složce jednoduchý lokální server:

```powershell
python -m http.server 8000
```

Poté otevřete `http://localhost:8000`.

## Rozpočtová data

- Rozpočtové podklady jsou ve složce `vstupni-data`.
- Aplikace načítá vygenerovaný soubor `data.js`.
- Výchozí částky jsou vedeny v tisících Kč.
- Přepínače Kč / tis. Kč / mil. Kč mění pouze zobrazení.
- Financování třídy 8 zůstává oddělené od příjmů a výdajů.
- Kapitálové položky se zobrazují v záložce Investice jako rozpočtové položky, nikoli automaticky jako potvrzené projekty.

Po nahrazení rozpočtových podkladů spusťte:

```powershell
python scripts/build_data.py
python scripts/verify_app.py
```

Generátor používá listy `Rozpočet 2027-příjem` a `Rozpočet 2027-výdaje`. Finanční hodnoty neupravujte přímo v `data.js`; změna by se při příštím sestavení přepsala.

## Identifikační údaje a odkazy

Konfigurovatelné údaje jsou vytvářeny v části `meta` skriptu `scripts/build_data.py`:

- `approvalDate` – datum schválení,
- `resolutionNumber` – číslo usnesení,
- `dataUpdatedAt` – skutečné datum aktualizace rozpočtových dat,
- `officialDocuments` – pouze ověřené odkazy ve tvaru `{"name": "...", "url": "https://..."}`.

Prázdné hodnoty se ve veřejném rozhraní nezobrazují.

## Další rozpočtový rok

Datový model obsahuje pole `availableYears`. Pro skutečné přepínání roků bude nutné doplnit datovou sadu nového roku a načítání odpovídajícího souboru. Do té doby zůstává jedinou volbou rok 2027; aplikace nezobrazuje fiktivní data.

## Rozpočtová opatření

Pole `budgetChanges` je nyní prázdné. Po získání prvního skutečného opatření lze upřesnit importní formát. Navržený záznam počítá s číslem a datem opatření, popisem, identifikací položky, původní částkou, částkou před změnou, změnou, částkou po změně a odkazem na dokument. Schválený rozpočet musí zůstat neměnnou výchozí základnou.

## Sestavení a nasazení

Aplikace nemá sestavovací krok. Pro Netlify stačí zveřejnit kořenovou složku bez build příkazu. Před nasazením vždy spusťte ověřovací skript a ručně zkontrolujte mobilní zobrazení. Produkční nasazení se provádí samostatně až po schválení.

## Obnova původní verze

Bezpečná lokální kopie stavu před úpravami byla vytvořena jako `stara-hut-original-2026-12-11.zip` mimo publikační složku projektu. Pro obnovu nejprve zazálohujte aktuální stav a poté rozbalte archiv do prázdné pracovní složky.
