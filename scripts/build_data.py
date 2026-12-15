from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

import openpyxl


ROOT = Path(__file__).resolve().parents[1]
INPUT_DIR = ROOT / "vstupni-data"
OUTPUT_FILE = ROOT / "data.js"

EXPENSE_NAME_OVERRIDES = {
    # Veřejný název potvrzený správcem aplikace.
    (5512, 6123): "Nové hasičské auto",
}

DISPLAY_NAME_OVERRIDES = {
    "D.z příjmů fyz.osob placené splátci": "Daň z příjmů fyzických osob placená plátci",
    "D.z příjmů fyz.osob placené poplatníky": "Daň z příjmů fyzických osob placená poplatníky",
    "D z příjmů fyz.osob vybíraná srážkou": "Daň z příjmů fyzických osob vybíraná srážkou",
    "D.z příjmů právnických osob": "Daň z příjmů právnických osob",
    "D. z přidané hodnoty": "Daň z přidané hodnoty",
    "Odvody za odnění půdy ze ZPF": "Odvody za odnětí půdy ze zemědělského půdního fondu",
    "Poplatek za obecní systém odpadového hospodářství a odkládání kom.odpadu": "Poplatek za obecní systém odpadového hospodářství a odkládání komunálního odpadu",
    "Příjem z daně z hazardních her s vyjímkou tech.her neprovozovaných prostřednictvím internetu": "Příjem z daně z hazardních her s výjimkou technických her neprovozovaných prostřednictvím internetu",
    "Neinvestiční přijaté transfery ze st.rozpočtu": "Neinvestiční přijaté transfery ze státního rozpočtu",
    "Neinv. přijaté transfery ze st.rozp.v rámci souhr.dot. vztahů": "Neinvestiční přijaté transfery ze státního rozpočtu v rámci souhrnného dotačního vztahu",
    "Neinv. přijaté transfery od obcí": "Neinvestiční přijaté transfery od obcí",
    "Příjmy z poskytovaných služeb,výrobků,prací,výkonů a práv": "Příjmy z poskytovaných služeb, výrobků, prací, výkonů a práv",
    "Příjmy z prodeje krátkodobého majetku a drob.dloud.majetku": "Příjmy z prodeje krátkodobého a drobného dlouhodobého majetku",
    "Činnosti knihovnické": "Příjmy z knihovnické činnosti",
    "Odměna Ekokom": "Odměna EKO-KOM",
    "Neinv.transfery fundacím,ústavům,a OPS": "Neinvestiční transfery fundacím, ústavům a obecně prospěšným společnostem",
    "Konsultační,poradenské a právní služby": "Konzultační, poradenské a právní služby",
    "zimní údržba,komunikace": "Zimní údržba komunikací",
    "Přivaděč-projektová dokumentace": "Přivaděč – projektová dokumentace",
    "Neinv.transféry nefinančním podnikatelům-právnickým osobám": "Neinvestiční transfery nefinančním podnikatelům – právnickým osobám",
    "el.energie": "Elektrická energie",
    "el. energie": "Elektrická energie",
    "neinvest.přísp. zřízeným přísp.org.": "Neinvestiční příspěvky zřízeným příspěvkovým organizacím",
    "povinné pojistné sociální": "Povinné pojistné na sociální zabezpečení",
    "povinné pojistné zdravotní": "Povinné pojistné na veřejné zdravotní pojištění",
    "Pojistné ze zákonného pojištění odp.zaměstanvatele": "Pojistné na zákonné pojištění odpovědnosti zaměstnavatele",
    "nákup mat.jinde nezařazený": "Nákup materiálu jinde nezařazeného",
    "nákup mat. jinde nezařazený": "Nákup materiálu jinde nezařazeného",
    "ostatní neinv.transfery": "Ostatní neinvestiční transfery",
    "elektřina-veřejné osv.": "Elektrická energie – veřejné osvětlení",
    "svoz kom.odpadu,vel.kontejnery": "Svoz komunálního odpadu a velkoobjemových kontejnerů",
    "pov.úrazové pojištění": "Povinné úrazové pojištění",
    "pov.pojistné na úrazové pojištění": "Povinné úrazové pojištění",
    "zpracování dat a služby souvisejících s inf.a kom.techn.": "Zpracování dat a služby související s informačními a komunikačními technologiemi",
    "převody vl. Fondům": "Převody vlastním fondům",
    "studená voda-záloha": "Studená voda – záloha",
    "elektřina-záloha": "Elektrická energie – záloha",
    "nafta-pohonné hmoty": "Nafta a pohonné hmoty",
    "stavby škola": "Stavby – škola",
    "nákup služeb výměna svítidel": "Nákup služeb – výměna svítidel",
    "rezerva na krizivá opatření": "Rezerva na krizová opatření",
    "stavby Pechrák": "Stavby – Pechrák",
    "převody vlastním fondům obnova pokladna": "Převody vlastním fondům – obnova pokladny",
    "úvěry MŠ KD (jistina)": "Splátka jistiny úvěrů na mateřskou školu a kulturní dům",
}


def clean(value):
    if value is None:
        return None
    if isinstance(value, str):
        value = " ".join(value.split())
        return value or None
    return value


def public_name(value):
    value = DISPLAY_NAME_OVERRIDES.get(value, value)
    if isinstance(value, str) and value:
        return value[0].upper() + value[1:]
    return value


def find_workbook(fragment: str) -> Path:
    matches = [path for path in INPUT_DIR.glob("*.xlsx") if fragment in path.name.lower()]
    if len(matches) != 1:
        raise RuntimeError(f"Očekáván právě jeden soubor obsahující {fragment!r}, nalezeno: {matches}")
    return matches[0]


def find_sheet(workbook, exact_name: str):
    if exact_name in workbook.sheetnames:
        return workbook[exact_name]
    matches = [sheet for sheet in workbook.worksheets if sheet.title.startswith(exact_name)]
    if len(matches) != 1:
        raise RuntimeError(f"List {exact_name!r} nebyl jednoznačně nalezen: {workbook.sheetnames}")
    return matches[0]


def income_group(item):
    first = str(int(item))[0] if isinstance(item, (int, float)) else ""
    return {
        "1": "Daňové příjmy",
        "2": "Nedaňové příjmy",
        "3": "Kapitálové příjmy",
        "4": "Přijaté transfery",
    }.get(first, "Ostatní příjmy")


def extract_income(sheet):
    rows = []
    for row in range(1, sheet.max_row + 1):
        amount = sheet.cell(row, 5).value
        if not isinstance(amount, (int, float)):
            continue
        paragraph = clean(sheet.cell(row, 2).value)
        item = clean(sheet.cell(row, 3).value)
        name = public_name(clean(sheet.cell(row, 4).value))
        if not name or not item:
            continue
        rows.append(
            {
                "id": f"P-{row}",
                "paragraph": paragraph,
                "item": item,
                "name": name,
                "amount": amount,
                "category": income_group(item),
            }
        )
    return rows


def expense_category_map(sheet):
    labels = defaultdict(list)
    for row in range(1, sheet.max_row + 1):
        paragraph = clean(sheet.cell(row, 3).value)
        label = clean(sheet.cell(row, 2).value)
        if isinstance(paragraph, (int, float)) and label and label not in labels[paragraph]:
            labels[paragraph].append(label)
    result = {paragraph: " ".join(parts) for paragraph, parts in labels.items()}
    result.update(
        {
            1014: "Spolky a obecně prospěšné společnosti",
            2292: "Provoz veřejné silniční dopravy",
            2321: "Odvádění a čištění odpadních vod",
            3113: "Škola a školka",
            3319: "Kulturní středisko Stará Huť",
            3412: "Tělovýchova a sport",
            3419: "Tělovýchova a sport",
            3399: "Sbor pro občanské záležitosti",
            3612: "Bytové jednotky",
            3631: "Veřejné osvětlení",
            4351: "Osobní asistence a pečovatelská služba",
            6310: "Finanční operace",
            6330: "Převody vlastním fondům",
            6409: "Ostatní činnosti",
        }
    )
    return result


def extract_expenses(sheet):
    rows = []
    categories = expense_category_map(sheet)
    for row in range(1, sheet.max_row + 1):
        amount = sheet.cell(row, 6).value
        paragraph = clean(sheet.cell(row, 3).value)
        item = clean(sheet.cell(row, 4).value)
        name = public_name(clean(sheet.cell(row, 5).value))
        name = EXPENSE_NAME_OVERRIDES.get((paragraph, item), name)
        if not isinstance(amount, (int, float)) or not name or not item:
            continue
        first = str(int(item))[0]
        if first not in {"5", "6"}:
            continue
        category = categories.get(paragraph, "Ostatní výdaje")
        kind = "Běžné výdaje" if first == "5" else "Kapitálové výdaje" if first == "6" else "Ostatní výdaje"
        rows.append(
            {
                "id": f"V-{row}",
                "paragraph": paragraph,
                "item": item,
                "name": name,
                "amount": amount,
                "category": category,
                "kind": kind,
            }
        )
    return rows


def extract_financing(sheet):
    rows = []
    for row in range(1, sheet.max_row + 1):
        amount = sheet.cell(row, 6).value
        item = clean(sheet.cell(row, 4).value)
        name = public_name(clean(sheet.cell(row, 5).value))
        if not isinstance(amount, (int, float)) or not name or not item:
            continue
        if str(int(item)).startswith("8"):
            rows.append(
                {
                    "id": f"F-{row}",
                    "item": item,
                    "name": name,
                    "amount": amount,
                }
            )
    return rows


def summarize(rows, key):
    totals = defaultdict(float)
    for row in rows:
        totals[row[key]] += row["amount"]
    return [
        {"name": name, "amount": amount}
        for name, amount in sorted(totals.items(), key=lambda item: (-item[1], item[0]))
    ]


def main():
    income_path = find_workbook("příjmy")
    expense_path = find_workbook("výdaje")
    income_book = openpyxl.load_workbook(income_path, data_only=False)
    expense_book = openpyxl.load_workbook(expense_path, data_only=False)
    income_sheet = find_sheet(income_book, "Rozpočet 2027-příjem")
    expense_sheet = find_sheet(expense_book, "Rozpočet 2027-výdaje")

    income = extract_income(income_sheet)
    expenses = extract_expenses(expense_sheet)
    financing = extract_financing(expense_sheet)
    income_total = sum(row["amount"] for row in income)
    expense_total = sum(row["amount"] for row in expenses)
    financing_total = sum(row["amount"] for row in financing)

    data = {
        "meta": {
            "municipality": "Stará Huť",
            "year": 2027,
            "availableYears": [2027],
            "approvalDate": None,
            "resolutionNumber": None,
            "dataUpdatedAt": None,
            "preparedBy": "Finanční výbor obce Stará Huť",
            "unit": "tis. Kč",
            "officialDocuments": [],
        },
        "totals": {
            "income": income_total,
            "expenses": expense_total,
            "balance": income_total - expense_total,
            "financing": financing_total,
        },
        "income": income,
        "expenses": expenses,
        "financing": financing,
        "incomeCategories": summarize(income, "category"),
        "expenseCategories": summarize(expenses, "category"),
        "expenseKinds": summarize(expenses, "kind"),
        "budgetChangeModel": {
            "version": 1,
            "itemFields": [
                "side",
                "paragraph",
                "item",
                "approvedAmount",
                "amountBefore",
                "changeAmount",
                "amountAfter",
                "currentAmount",
                "totalChange",
                "percentChange",
            ],
            "changeFields": [
                "id",
                "number",
                "approvedAt",
                "description",
                "documentUrl",
                "items",
            ],
            "zeroBasePercentRule": "new-item",
        },
        "budgetChanges": [],
    }
    OUTPUT_FILE.write_text(
        "window.BUDGET_DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(
        json.dumps(
            {
                "income_rows": len(income),
                "expense_rows": len(expenses),
                "income_total": income_total,
                "expense_total": expense_total,
                "balance": income_total - expense_total,
                "financing": financing_total,
                "expense_categories": data["expenseCategories"],
            },
            ensure_ascii=True,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
