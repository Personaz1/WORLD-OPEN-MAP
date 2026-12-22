"""Model-independent local query interface for the exchange index."""
import argparse
from evidence_index import EvidenceIndex
from evidence_context import canonical

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("database")
    p.add_argument("--question",required=True)
    p.add_argument("--tag",action="append",required=True)
    p.add_argument("--as-of",required=True)
    p.add_argument("--max-bytes",type=int,default=16000)
    a=p.parse_args()
    index=EvidenceIndex(a.database)
    try:
        print(canonical(index.query(question=a.question,tags=a.tag,as_of=a.as_of,max_bytes=a.max_bytes)))
    finally:
        index.close()

if __name__=="__main__":
    main()
