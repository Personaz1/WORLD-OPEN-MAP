"""Run, install or remove the per-user Civilization OS background service."""
import argparse
import getpass
import http.client
import json
import os
from pathlib import Path
import plistlib
import shutil
import signal
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / ".civilization"
sys.path.insert(0, str(ROOT / "core"))
from council_clients import LOCAL_MODEL, configuration

LABEL = "org.civilizationos.council"
PLIST = Path.home() / "Library" / "LaunchAgents" / (LABEL + ".plist")
PORT = 8138


def ready(port, path):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
    try:
        conn.request("GET", path)
        response = conn.getresponse()
        return json.loads(response.read(262144)) if response.status == 200 else {}
    except (OSError, ValueError, http.client.HTTPException):
        return {}
    finally:
        conn.close()


def engine_env():
    home = STATE / "ollama"
    home.mkdir(mode=0o700, exist_ok=True)
    return dict(PATH=os.environ["PATH"], HOME=str(home), OLLAMA_MODELS=str(STATE / "models"),
                OLLAMA_HOST="127.0.0.1:11474", OLLAMA_NO_CLOUD="1", OLLAMA_NUM_PARALLEL="1",
                OLLAMA_KEEP_ALIVE="90s", OLLAMA_MAX_LOADED_MODELS="1")


def engine(allow_pull=False):
    if configuration(STATE)[0] == "openrouter":
        return None
    proc = None
    tags = ready(11474, "/api/tags")
    if not tags:
        if not shutil.which("ollama"):
            raise SystemExit("Install Ollama or explicitly configure OpenRouter Free.")
        with open(STATE / "model.log", "w") as log:
            proc = subprocess.Popen(["ollama", "serve"], env=engine_env(), stdout=log, stderr=log)
        for _ in range(60):
            tags = ready(11474, "/api/tags")
            if tags or proc.poll() is not None:
                break
            time.sleep(.25)
    try:
        if not tags or (proc and proc.poll() is not None):
            raise SystemExit("Ollama failed to start. See .civilization/model.log")
        if not any(m["name"] == LOCAL_MODEL for m in tags["models"]):
            if not allow_pull:
                raise SystemExit("Prepare the local model first with council_service.py prepare")
            subprocess.run(["ollama", "pull", LOCAL_MODEL], check=True, env=engine_env())
        return proc
    except BaseException:
        stop(proc)
        raise


def stop(proc):
    if proc and proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


def run():
    model = server = None
    def exit_service(*_):
        raise SystemExit(0)
    signal.signal(signal.SIGTERM, exit_service)
    try:
        model = engine()
        server = subprocess.Popen([sys.executable, "-u", str(ROOT / "scripts/serve_atlas.py"),
                                   "--port", str(PORT), "--autonomous"], cwd=ROOT, stderr=subprocess.DEVNULL)
        while server.poll() is None:
            if model and model.poll() is not None:
                raise SystemExit("Local model server stopped")
            time.sleep(2)
        return server.returncode
    finally:
        stop(server)
        stop(model)


def launch(action):
    if sys.platform != "darwin":
        raise SystemExit("For non-macOS systems supervise the run command directly.")
    domain = f"gui/{os.getuid()}"
    target = domain + "/" + LABEL
    exists = subprocess.run(["launchctl", "print", target], stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL).returncode == 0
    args = [sys.executable, str(Path(__file__).resolve()), "run"]
    if PLIST.exists():
        existing = plistlib.loads(PLIST.read_bytes())
        if existing["ProgramArguments"][1:] != args[1:]:
            raise SystemExit("Service belongs to another installation.")
    elif exists:
        raise SystemExit("Service name already in use.")
    if exists:
        subprocess.run(["launchctl", "bootout", target], check=True)
        for _ in range(50):
            if subprocess.run(["launchctl", "print", target], stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL).returncode:
                break
            time.sleep(.2)
        time.sleep(1)
    if action == "remove":
        PLIST.unlink(missing_ok=True)
        return
    PLIST.parent.mkdir(parents=True, exist_ok=True)
    settings = dict(Label=LABEL, ProgramArguments=args, RunAtLoad=True, KeepAlive=True,
                    WorkingDirectory=str(ROOT), ProcessType="Background", ThrottleInterval=60,
                    EnvironmentVariables={"PATH":"/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"},
                    StandardErrorPath=str(STATE/"service.log"), StandardOutPath=str(STATE/"service.log"))
    PLIST.write_bytes(plistlib.dumps(settings))
    subprocess.run(["launchctl", "bootstrap", domain, str(PLIST)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["prepare", "install", "run", "remove", "open", "key"])
    action = parser.parse_args().action
    os.umask(0o077)
    if STATE.is_symlink():
        raise SystemExit("Unsafe state directory.")
    STATE.mkdir(mode=0o700, exist_ok=True)
    if action == "prepare":
        stop(engine(allow_pull=True))
    elif action in ("install", "remove"):
        launch(action)
    elif action == "key":
        key = getpass.getpass("OpenRouter key for free routing only: ").strip()
        if not key.startswith("sk-or-") or any(c.isspace() for c in key):
            raise SystemExit("Invalid key")
        tmp = STATE / "openrouter.tmp"
        with tmp.open("x") as f:
            f.write(key)
        tmp.replace(STATE / "openrouter.key")
    elif action == "open":
        if not ready(PORT,"/api/agents").get("agents"):
            raise SystemExit("Start the council service first.")
        import webbrowser
        webbrowser.open(f"http://127.0.0.1:{PORT}/atlas/agents.html")
    else:
        return run()


if __name__ == "__main__":
    sys.exit(main())
