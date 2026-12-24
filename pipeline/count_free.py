#!/usr/bin/env python3
"""Count 「免費招待」offers for homepage copy (keyword supplement A, 2026-12-24).

口徑: offer 或 cond 明示「免費」，且指免費品項／壽星本人免費／免費升等／
免費服務。人工排除僅指入會免費、否定句、抽獎可能獎項者（見 EXCLUDE）。
2026-12-24 實測: 含「免費」128 筆 − 排除 3 筆 = 125 筆。
月查證或資料大改後重跑本腳本，同步 index.html 硬編碼數字。
"""
import json
import pathlib
import sys

EXCLUDE = {
    "jingchebtp": "晶澈 BTP：cond「非免費入會即得」為否定句，優惠是買一送一",
    "abvbarkitchen": "ABV：僅會員註冊免費，優惠是滿額折抵券",
    "jingduwangjiang": "京都餃子の王將：免費煎餃只是抽獎可能獎項，非確定招待",
}

root = pathlib.Path(__file__).resolve().parent.parent
s = (root / "data.js").read_text(encoding="utf-8")
data = json.loads(s[s.index("{"): s.rindex("}") + 1])
offers = data["offers"]
hits = [o for o in offers if "免費" in o["offer"] + o.get("cond", "")]
free = [o for o in hits if o["id"] not in EXCLUDE]
print(f"offers={len(offers)} 含免費={len(hits)} 排除={len(hits)-len(free)} 免費招待={len(free)}")
for oid, why in EXCLUDE.items():
    print(f"  排除 {oid}: {why}")
if "--list" in sys.argv:
    for o in free:
        print(o["brand"], "::", o["offer"])
