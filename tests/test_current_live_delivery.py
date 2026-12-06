"""Regression: old signed-off snapshots cannot redefine current published bytes."""
import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location('clea_live_delivery',Path(__file__).resolve().parents[1]/'scripts/check_live.py')
live=importlib.util.module_from_spec(spec);spec.loader.exec_module(live)


class CurrentLiveDeliveryTests(unittest.TestCase):
    def test_current_native_pointer_resolves_both_platforms_once_and_keeps_legacy(self):
        def release(tag):return {'state':'published','repository':'owner/site','tag':tag,'version':'2-test','assets':[{'name':'artifact'}]}
        catalog={'native':release('old'),'native_current':{'state':'published','version':'2-test','windows':'windows_current','android':'android_current'},'windows_current':release('windows'),'android_current':release('android')}
        self.assertEqual({row['tag'] for row in live.native_manifests(catalog)},{'old','windows','android'})
        self.assertEqual(len(live.native_manifests(catalog)),3)
        catalog['native_current']['windows']='unknown_release'
        with self.assertRaisesRegex(AssertionError,'Unknown current native catalog pointer'):
            live.native_manifests(catalog)

    def test_updated_current_file_passes_without_rewriting_the_historical_receipt(self):
        old=b'old approved version';current=b'current reviewed version'
        legacy={'files':[{'path':'razgovor/index.html','bytes':len(old),'sha256':hashlib.sha256(old).hexdigest()}]}
        host={'schema':'clea7.ai-public-host-assets/1','files':[]}
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'razgovor').mkdir();(root/'razgovor/index.html').write_bytes(current)
            with patch.object(live,'ROOT',root),patch.object(live,'read',return_value=current):
                report=live.current_ai_checks(legacy,host)
            self.assertEqual(report['currentSourceDiffersFromHistoricalSnapshot'],['razgovor/index.html'])
            self.assertEqual(legacy['files'][0]['sha256'],hashlib.sha256(old).hexdigest())
            with patch.object(live,'ROOT',root),patch.object(live,'read',return_value=old):
                with self.assertRaisesRegex(AssertionError,'Current AI source differs'):
                    live.current_ai_checks(legacy,host)

    def test_parent_path_is_rejected_before_reading_any_file_or_network(self):
        legacy={'files':[{'path':'../private','bytes':1,'sha256':'0'*64}]}
        with patch.object(live,'read') as request:
            with self.assertRaises(AssertionError):
                live.current_ai_checks(legacy,{'schema':'clea7.ai-public-host-assets/1','files':[]})
            request.assert_not_called()


if __name__=='__main__':unittest.main()
