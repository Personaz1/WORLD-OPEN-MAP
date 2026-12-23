"""Offline development verification; not a browser or release certification."""
from pathlib import Path
import shutil
import subprocess
import sys

# Baseline test inventory: missing suites must not yield an accidental green run.
CORE = '''admission bundle_v2 canonical eia_archive ingestion pilot_bundle
wdi_global wdi_series intelligence_policy intelligence_provider intelligence_budget intelligence_runtime intelligence_advisor'''.split()
ATLAS = '''regional_story simulation decision_journal council transition world_story food_balance food freshwater water_reference live_earth industry material_flow carrier_energy sector_energy energy_metabolism geology world_meaning development world_layers connected_world mineral_map minerals resources strategy_terrain strategy_world strategy_map advisor_panel advisor_tools annual_state backtest bundle camera_controller compute compute_catalog demography energy_model ember_yearly wdi_trade eurostat_pairs baci_pairs civil_graph identity_registry workspace territory_history territory_scenario scenario_map
flow_sample gdp_reference globe_geo grid_balance linked_scenario population_map population_reference real_gdp_reference rolling_backtest scenario_engine
sensitivity systems temporal world_graph'''.split()
REQUIRED = tuple(sorted(
    ['core/test_' + name + '.py' for name in CORE]
    + ['atlas/test_' + name + '.mjs' for name in ATLAS]
    + ['atlas/test_logic.cjs', 'scripts/test_serve_atlas.py',
       'scripts/test_check_atlas.py', 'scripts/serve_atlas.py', 'atlas/atlas.js', 'app.js']
))


def plan(root, python, node):
    missing = [name for name in REQUIRED if not (root / name).is_file()]
    if missing:
        raise ValueError('Missing baseline files: ' + ', '.join(missing))
    tests = sorted(p.relative_to(root).as_posix() for p in (root / 'atlas').glob('test_*.mjs') if p.is_file())
    syntax = ['app.js'] + sorted(p.relative_to(root).as_posix() for p in (root / 'atlas').iterdir()
                                if p.is_file() and p.suffix in ('.js', '.mjs', '.cjs'))
    return [
        ('asset preflight', [python, 'scripts/serve_atlas.py', '--check']),
        ('Python core', [python, '-m', 'unittest', 'discover', '-s', 'core', '-p', 'test_*.py', '-v']),
        ('Python scripts', [python, '-m', 'unittest', 'discover', '-s', 'scripts', '-p', 'test_*.py', '-v']),
        ('Node module tests', [node, '--test', *tests]),
        ('Legacy atlas tests', [node, 'atlas/test_logic.cjs']),
        *[('syntax: ' + name, [node, '--check', name]) for name in syntax],
    ]


def execute(root, commands, run=subprocess.run):
    failed = []
    for label, command in commands:
        print('\n== ' + label + ' ==', flush=True)
        try:
            code = run(command, cwd=root, check=False).returncode
        except OSError as error:
            print('Execution error: ' + str(error), file=sys.stderr)
            code = 1
        if code:
            failed.append(label)
    print('\nChecks: ' + str(len(commands) - len(failed)) + '/' + str(len(commands)) + ' stages passed', flush=True)
    if failed:
        print('Failed: ' + ', '.join(failed), file=sys.stderr)
    return 1 if failed else 0


def main():
    root = Path(__file__).resolve().parents[1]
    node = shutil.which('node')
    if sys.version_info < (3, 11) or not node:
        print('Python 3.11+ and Node.js 22+ required.', file=sys.stderr)
        return 2
    try:
        version = subprocess.run([node, '--version'], check=True, capture_output=True, text=True).stdout.strip()
        if not version.startswith('v') or int(version[1:].split('.')[0]) < 22:
            raise ValueError('Node.js 22+ required')
        commands = plan(root, sys.executable, node)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print('Preflight rejected: ' + str(error), file=sys.stderr)
        return 2
    print('Python ' + sys.version.split()[0] + '; Node.js ' + version, flush=True)
    print('Local development checks only; browser, real-data and publication gates remain separate.', flush=True)
    return execute(root, commands)


if __name__ == '__main__':
    raise SystemExit(main())
