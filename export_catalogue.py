import csv
from app import rows, contacts, review, checked

with open('catalogue.csv','w',encoding='utf-8-sig',newline='') as f:
    writer=csv.writer(f)
    writer.writerow('id category programme summary_en summary_te screening_en screening_te preparation_en preparation_te contact_en contact_te scope reviewed url excerpt'.split())
    for i,r in enumerate(rows):
        evidence=review[i]
        fields=[*r[4:8],r[9],contacts[i]] if checked(i) else ['']*6
        writer.writerow([i,*r[:4],*fields,*(evidence[k] for k in ('scope','reviewed','url','excerpt'))])
