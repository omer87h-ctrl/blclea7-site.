"""Run against the actual CLI in this checkout or an extracted public SDK."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
PROFILE = '''screen gallery "Gallery" {
 world "Gallery" camera [8, 6, 12] looking [0, 0, 0] depth 0.4 {
 mesh "Shell" geometry "lathe" points [[100,0],[680,125],[855,612],[480,1000]] at [0, 0, 0] size [4, 6, 5] rotation [0, 15, 0] surface "metal" color "#33BFAA" key shell
 } key frame
}
start gallery
'''
CALC = '''import math
screen home "Measure" {
 show r key status
 button "Measure" runs solve key measure
}
start home
let r = 0
on solve { r = math.hypot(9,12) }
'''


class ExportTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.source = Path(tmp.name)/'design.bil'
        self.package = Path(tmp.name)/'design.clea7'

    def cli(self,*args,success=True):
        result = subprocess.run([sys.executable,'-m','clea7',*args],cwd=ROOT,timeout=25,
                                text=True,capture_output=True)
        if success:
            self.assertEqual(result.returncode,0,result.stderr)
            return json.loads(result.stdout)
        self.assertNotEqual(result.returncode,0)

    def test_reopen_edit_and_older_floors(self):
        for source,version,capability in (
            (PROFILE,'0.48.0','depth.lathe'),
            (PROFILE.replace('855,612','415,473'),'0.48.0','depth.lathe'),
            (PROFILE.replace('"lathe" points [[100,0],[680,125],[855,612],[480,1000]]','"sphere"'),'0.47.0','depth.world'),
            (CALC,'0.48.0','math.hypot'),
            (CALC.replace('math.hypot(9,12)','math.abs(15)'),'0.6.0',None)):
            with self.subTest(feature=capability,version=version):
                self.source.write_text(source,encoding='utf-8')
                self.package.unlink(missing_ok=True)
                self.cli('bil','package',self.source,'--output',self.package)
                manifest=json.loads(self.package.read_bytes())['manifest']
                if capability:
                    features=self.cli('bil','features',self.source)['features']
                    self.assertEqual(features['minimumRuntime'],version)
                    self.assertIn(capability,features['used'])
                    self.assertEqual(manifest['targets'],['browser'])
                    self.assertEqual(manifest['runtime'],version)
                    damaged=json.loads(self.package.read_bytes())
                    damaged['manifest']['runtime']='0.42.0'
                    bad=self.package.with_name('downgrade.clea7')
                    bad.write_text(json.dumps(damaged),encoding='utf-8')
                    self.cli('validate',bad,success=False)
                else:
                    self.assertEqual(set(manifest['targets']),{'browser','windows','android'})
                self.assertTrue(self.cli('validate',self.package)['valid'])
                args=['--flow','solve'] if 'on solve' in source else []
                result=self.cli('bil','run',self.source,*args)
                self.assertTrue(result['passed'])
                if args:self.assertEqual(result['state']['r'],15)

    def test_invalid_and_unsupported_do_not_write_output(self):
        for source,args in [(PROFILE,['--targets','android']),
                             (PROFILE.replace('855,612','855,125'),[]),
                             (PROFILE.replace('100,0','0,0'),[])]:
            self.source.write_text(source,encoding='utf-8')
            self.cli('bil','package',self.source,'--output',self.package,*args,success=False)
            self.assertFalse(self.package.exists())


if __name__=='__main__':
    unittest.main()
