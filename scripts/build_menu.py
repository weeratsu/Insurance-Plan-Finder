"""scripts/build_menu.py — copy _menu.html into every admin page (between <!--SIDENAV--> and <!--/SIDENAV-->).
After editing _menu.html run (in the project folder):  python scripts/build_menu.py"""
import os,re
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES=["index.html", "customers.html", "customer.html", "current_customers.html", "hospitals.html", "settings.html", "setup.html", "import.html", "hospitals-edit.html", "policy.html", "policies/mum_aia.html", "policies/wr_aia.html", "policies/wr_allianz.html", "policies/mum_pa.html"]
menu=open(os.path.join(ROOT,"_menu.html"),encoding="utf-8").read().strip()
for p in PAGES:
    f=os.path.join(ROOT,p)
    if not os.path.exists(f):continue
    R="../"*p.count("/");t=open(f,encoding="utf-8").read();m=menu.replace("{R}",R)
    if "<!--SIDENAV-->" in t:t=re.sub(r"<!--SIDENAV-->.*?<!--/SIDENAV-->",lambda _:m,t,count=1,flags=re.S)
    else:t=re.sub(r"(<body[^>]*>)",lambda x:x.group(1)+m,t,count=1)
    if "sidenav.css" not in t:t=t.replace("</head>",'<link rel="stylesheet" href="%scss/sidenav.css"></head>'%R,1)
    if "sidenav.js" not in t:k=t.rfind("</body>");t=t[:k]+'<script src="%sjs/sidenav.js"></script>'%R+t[k:]
    open(f,"w",encoding="utf-8").write(t);print("ok",p)
