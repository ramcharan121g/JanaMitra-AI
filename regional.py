from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
from sklearn.pipeline import make_pipeline

def read(name):
    for line in Path(name).read_text(encoding="utf-8").splitlines():
        yield line.split("|")

def training():
    templates = ["{} గురించి చెప్పండి","{} ఎలా పొందాలి?","{} కోసం ఎక్కడికి వెళ్ళాలి?",
                 "నాకు {} కావాలి","{} వివరాలు ఏమిటి?","{} పొందడానికి అర్హత ఏమిటి?",
                 "{} కోసం ఎలా దరఖాస్తు చేయాలి?","{} అందుబాటులో ఉందా?"]
    for label,*topics in read("prompts.tsv"):
        for topic in topics:
            for template in templates:
                yield template.format(topic),label
    for label,hindi,tamil in read("multilingual.tsv"):
        for word in hindi.split():
            for template in ["{}","{} के लिए मदद","{} योजना की जानकारी चाहिए"]:
                yield template.format(word),label
        for word in tamil.split():
            for template in ["{}","{} உதவி வேண்டும்","{} திட்ட விவரங்கள்"]:
                yield template.format(word),label
    for label,words in read("train"):
        for word in words.split():
            yield word,label
    for label,name,*_ in read("data"):
        yield name,label

def fit(samples):
    x,y=zip(*samples)
    return make_pipeline(TfidfVectorizer(analyzer="char",ngram_range=(2,5),sublinear_tf=True),
                         LinearSVC(class_weight="balanced",random_state=42)).fit(x,y)

if __name__=="__main__":
    import csv
    from sklearn.metrics import classification_report
    samples=list(dict.fromkeys(training()))
    model=fit(samples)
    y,x=zip(*read("heldout.tsv"))
    assert not set(x).intersection(q for q,_ in samples)
    pred=model.predict(x)
    report=classification_report(y,pred,digits=3,zero_division=0)
    Path("metrics.txt").write_text(f"{len(samples)} unique training pairs\n"+report,encoding="utf-8")
    print(report)
    for name,header,records in [("training.csv",["query","class"],samples),
                                ("predictions.csv",["query","expected","predicted"],zip(x,y,pred))]:
        with open(name,"w",encoding="utf-8-sig",newline="") as f:
            writer=csv.writer(f)
            writer.writerow(header)
            writer.writerows(records)
