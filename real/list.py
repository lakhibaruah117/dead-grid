# makes real/files.json: python3 real/list.py VERSION
import hashlib,json,os,sys
r=os.path.join(os.path.dirname(os.path.abspath(__file__)),'game'); F={}
for d,_,fs in os.walk(r):
    for f in fs:
        if f.startswith('.'): continue
        p=os.path.join(d,f); F[os.path.relpath(p,r).replace(os.sep,'/')]=hashlib.sha256(open(p,'rb').read()).hexdigest()
json.dump({'v':int(sys.argv[1]),'files':dict(sorted(F.items()))},open(os.path.join(r,'..','files.json'),'w'),indent=0)
