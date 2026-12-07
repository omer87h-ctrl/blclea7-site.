"""Real original material/Studio/BIL/Runtime interoperability regression."""
import subprocess
import unittest

class BILMaterialsTests(unittest.TestCase):
    def test_materials_preserve_bil_code_run_actions_and_reopen_data(self):
        result=subprocess.run(['node','tests/test_bil_materials.cjs'],capture_output=True,text=True,timeout=30)
        self.assertEqual(result.returncode,0,result.stdout+'\n'+result.stderr)
        self.assertIn('BIL_MATERIALS_PASS',result.stdout)
