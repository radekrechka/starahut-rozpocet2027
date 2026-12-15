import json
import re
from html.parser import HTMLParser
from pathlib import Path

import openpyxl


class AppHtmlParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.assets = []
        self.title_parts = []
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "script" and attrs.get("src"):
            self.assets.append(attrs["src"])
        if tag == "img" and attrs.get("src"):
            self.assets.append(attrs["src"])
        if tag == "link" and attrs.get("rel") == "stylesheet" and attrs.get("href"):
            self.assets.append(attrs["href"])
        if tag == "link" and attrs.get("rel") == "icon" and attrs.get("href"):
            self.assets.append(attrs["href"])
        if tag == "title":
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title_parts.append(data)


root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text(encoding="utf-8")
script = (root / "app.js").read_text(encoding="utf-8")
parser = AppHtmlParser()
parser.feed(html)
ids = parser.ids
refs = set(re.findall(r'el\("([^\"]+)"\)', script))

income_path = next(path for path in (root / "vstupni-data").glob("*.xlsx") if "příjmy" in path.name.lower())
expense_path = next(path for path in (root / "vstupni-data").glob("*.xlsx") if "výdaje" in path.name.lower())
income_sheet = openpyxl.load_workbook(income_path, data_only=True)["Rozpočet 2027-příjem"]
expense_sheet = openpyxl.load_workbook(expense_path, data_only=True)["Rozpočet 2027-výdaje"]

data_text = (root / "data.js").read_text(encoding="utf-8")
data = json.loads(data_text.removeprefix("window.BUDGET_DATA = ").removesuffix(";\n"))

report = {
    "title": "".join(parser.title_parts).strip(),
    "duplicate_ids": sorted({value for value in ids if ids.count(value) > 1}),
    "missing_js_ids": sorted(refs - set(ids)),
    "missing_local_assets": [
        asset
        for asset in parser.assets
        if not (root / asset).exists()
    ],
    "source_totals": {
        "income": income_sheet["F51"].value,
        "expenses": expense_sheet["G198"].value,
        "financing": expense_sheet["F200"].value,
    },
    "app_totals": data["totals"],
    "calculated_totals": {
        "income": sum(row["amount"] for row in data["income"]),
        "expenses": sum(row["amount"] for row in data["expenses"]),
        "balance": sum(row["amount"] for row in data["income"]) - sum(row["amount"] for row in data["expenses"]),
        "financing": sum(row["amount"] for row in data["financing"]),
        "investments": sum(row["amount"] for row in data["expenses"] if row.get("kind") == "Kapitálové výdaje"),
    },
    "category_totals": {
        "income": sum(row["amount"] for row in data["incomeCategories"]),
        "expenses": sum(row["amount"] for row in data["expenseCategories"]),
        "expense_kinds": sum(row["amount"] for row in data["expenseKinds"]),
    },
    "navigation": re.findall(r'data-view="([^"]+)"', html),
    "budget_changes": len(data.get("budgetChanges", [])),
    "budget_change_model_version": data.get("budgetChangeModel", {}).get("version"),
}

assert not report["duplicate_ids"]
assert not report["missing_js_ids"]
assert not report["missing_local_assets"]
assert report["source_totals"]["income"] == data["totals"]["income"]
assert report["source_totals"]["expenses"] == data["totals"]["expenses"]
assert report["source_totals"]["financing"] == data["totals"]["financing"]
assert report["calculated_totals"]["income"] == data["totals"]["income"]
assert report["calculated_totals"]["expenses"] == data["totals"]["expenses"]
assert report["calculated_totals"]["balance"] == data["totals"]["balance"]
assert report["calculated_totals"]["financing"] == data["totals"]["financing"]
assert report["category_totals"]["income"] == data["totals"]["income"]
assert report["category_totals"]["expenses"] == data["totals"]["expenses"]
assert report["category_totals"]["expense_kinds"] == data["totals"]["expenses"]
assert report["navigation"] == ["overview", "income", "expenses", "investments", "changes", "about"]
assert data["meta"]["availableYears"] == [2027]
assert data.get("budgetChanges") == []
assert data["budgetChangeModel"]["zeroBasePercentRule"] == "new-item"

print(json.dumps(report, ensure_ascii=True, indent=2))
