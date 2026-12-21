import unittest
import tempfile
from pathlib import Path
from political_engine import baseline, debate, load

class EngineTests(unittest.TestCase):
    def test_holdout_no_leakage(self):
        r = lambda y: [{'id':'1','party':'100','vote':y}]
        train = [('2023-01-01', ('118','House','1'), r(1))]
        test = [('2024-01-01', ('118','House','2'), r(0)), ('2024-01-02', ('118','House','3'), r(0))]
        m = baseline(train+test, '2024-01-01')
        self.assertEqual(m['party']['accuracy'], 0)
        self.assertAlmostEqual(m['party']['brier'], (2/3)**2)
        self.assertEqual(m['member']['n'], 2)
    def test_debate_round_barrier(self):
        agents = [{'id':'a','stance':0}, {'id':'b','stance':0}]
        def infer(p):
            self.assertEqual(len(p['previous_round']), 0 if p['round']==1 else 2)
            return {'stance': p['prior_stance']+.1, 'reason':'fixture'}
        result = debate(agents, 'fixture', 3, infer)
        self.assertAlmostEqual(result['rounds'][-1][0]['stance'], .3)
        self.assertEqual(result['kind'], 'simulation_not_observation')
    def test_invalid_stance(self):
        with self.assertRaises(ValueError):
            debate([{'id':'a','stance':0},{'id':'b','stance':0}], 'fixture', 1, lambda p:{'stance':2,'reason':'bad'})
    def test_csv_ingest(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d)
            (p/'m.csv').write_text('congress,chamber,icpsr,party_code,bioname\n118,House,1,100,Example\n')
            (p/'r.csv').write_text('congress,chamber,rollnumber,date\n118,House,1,2023-01-01\n118,House,2,2024-01-01\n')
            (p/'v.csv').write_text('congress,chamber,rollnumber,icpsr,cast_code\n118,House,1,1,1\n118,House,2,1,6\n')
            groups = load(p/'m.csv', p/'v.csv', p/'r.csv')
            self.assertEqual([g[2][0]['vote'] for g in groups], [1,0])
            self.assertEqual(baseline(groups, '2024-01-01')['party']['n'], 1)
    def test_no_training(self):
        with self.assertRaises(ValueError):
            baseline([('2024-01-01',('118','House','1'),[{'id':'1','party':'100','vote':1}])], '2024-01-01')

if __name__ == '__main__': unittest.main()
