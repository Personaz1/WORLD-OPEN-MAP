"""Two official Senate roll calls; manual transcription, smoke test only."""
from collections import Counter
from political_engine import baseline
import json

# Surname/state identifiers are fixture-only, not production legislator IDs.
# Party and vote encoded in group headers: Y=Yea, N=Nay, A=Not Voting.
VOTES = [
('2023-01-23', '1', 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1181/vote_118_1_00001.htm', {
'DY': 'Baldwin:WI Blumenthal:CT Booker:NJ Brown:OH Cantwell:WA Cardin:MD Carper:DE Casey:PA Coons:DE Cortez_Masto:NV Duckworth:IL Durbin:IL Feinstein:CA Fetterman:PA Gillibrand:NY Hassan:NH Heinrich:NM Hirono:HI Kaine:VA Kelly:AZ Klobuchar:MN Lujan:NM Manchin:WV Markey:MA Menendez:NJ Merkley:OR Murphy:CT Murray:WA Ossoff:GA Peters:MI Reed:RI Rosen:NV Schatz:HI Schumer:NY Shaheen:NH Smith:MN Stabenow:MI Tester:MT Van_Hollen:MD Warner:VA Warnock:GA Warren:MA Welch:VT Whitehouse:RI Wyden:OR',
'DN':'Bennet:CO Hickenlooper:CO','DA':'Padilla:CA',
'RY':'Capito:WV Collins:ME Cornyn:TX Ernst:IA Graham:SC Grassley:IA McConnell:KY Moran:KS Romney:UT Rounds:SD Tillis:NC Wicker:MS Young:IN',
'RN':'Barrasso:WY Blackburn:TN Boozman:AR Braun:IN Britt:AL Budd:NC Cassidy:LA Cotton:AR Cramer:ND Crapo:ID Cruz:TX Daines:MT Fischer:NE Hagerty:TN Hawley:MO Hoeven:ND Hyde-Smith:MS Johnson:WI Kennedy:LA Lankford:OK Lummis:WY Marshall:KS Mullin:OK Paul:KY Ricketts:NE Rubio:FL Schmitt:MO Scott:FL Scott:SC Sullivan:AK Thune:SD Tuberville:AL Vance:OH',
'RA':'Lee:UT Murkowski:AK Risch:ID','IY':'Sanders:VT Sinema:AZ','IA':'King:ME'
}, {'Y':60,'N':35,'A':5}),
('2024-01-08', '2', 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1182/vote_118_2_00001.htm', {
'DY':'Baldwin:WI Bennet:CO Blumenthal:CT Booker:NJ Brown:OH Butler:CA Cardin:MD Carper:DE Casey:PA Coons:DE Cortez_Masto:NV Duckworth:IL Durbin:IL Gillibrand:NY Hassan:NH Heinrich:NM Hickenlooper:CO Hirono:HI Kaine:VA Kelly:AZ Klobuchar:MN Manchin:WV Markey:MA Menendez:NJ Merkley:OR Murphy:CT Murray:WA Ossoff:GA Padilla:CA Peters:MI Reed:RI Rosen:NV Schatz:HI Schumer:NY Shaheen:NH Smith:MN Stabenow:MI Tester:MT Van_Hollen:MD Warner:VA Warnock:GA Warren:MA Welch:VT Whitehouse:RI Wyden:OR',
'DA':'Cantwell:WA Fetterman:PA Lujan:NM',
'RY':'Blackburn:TN Budd:NC Capito:WV Collins:ME Cornyn:TX Cramer:ND Crapo:ID Cruz:TX Daines:MT Ernst:IA Fischer:NE Grassley:IA Hagerty:TN Hyde-Smith:MS Johnson:WI Kennedy:LA Lankford:OK McConnell:KY Murkowski:AK Ricketts:NE Romney:UT Rounds:SD Tillis:NC Wicker:MS Young:IN',
'RN':'Braun:IN Britt:AL Hawley:MO Hoeven:ND Lee:UT Lummis:WY Marshall:KS Mullin:OK Paul:KY Schmitt:MO Scott:FL Sullivan:AK Thune:SD Tuberville:AL Vance:OH',
'RA':'Barrasso:WY Boozman:AR Cassidy:LA Cotton:AR Graham:SC Moran:KS Risch:ID Rubio:FL Scott:SC','IY':'King:ME Sanders:VT Sinema:AZ'
}, {'Y':73,'N':15,'A':12})]

def run():
    groups=[]; sources=[]
    for date, session, url, raw, expected in VOTES:
        records=[(person, code[0], code[1]) for code, people in raw.items() for person in people.split()]
        counts=Counter(r[2] for r in records)
        assert len(records)==100 and counts==expected
        assert len({r[0] for r in records})==100
        groups.append((date, ('118','Senate',session), [dict(id=person,party=party,vote=int(vote=='Y')) for person,party,vote in records if vote!='A']))
        sources.append(dict(date=date, session=session, official_roll=1, url=url, counts=dict(counts), party_counts={p:dict(Counter(r[2] for r in records if r[1]==p)) for p in ['D','R','I']}))
    metrics=baseline(groups,'2024-01-01')
    return {'kind':'historical_smoke_test_not_forecast_validation','sources':sources,'train_binary':95,'holdout_binary':88,'metrics':metrics,'always_yea_accuracy':73/88,'always_yea_brier':15/88,'notes':'Two dissimilar nomination-related votes; manual transcription reconciled to official totals, not independently row-audited. IDs surname+state for this fixture only. No LLM inference.'}

if __name__=='__main__': print(json.dumps(run(),indent=2))
