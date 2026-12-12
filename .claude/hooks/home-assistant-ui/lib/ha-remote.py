"""Classifies what a shell command does to the live Home Assistant host, for ha-live-guard.sh.

Prints one line: `deny <reason>`, `ask <reason>` or `allow`. Reading over ssh is allowed (root AGENTS.md); anything that can write,
an interactive shell, a websocket (`nc`) and file copies to the host ask the owner; `secrets.yaml` is never touched.
Usage: python3 ha-remote.py <command> (the command is argv[1]).
"""
import re
import shlex
import sys

HOST = re.compile(r"(homeassistant|\$\{?HA_SSH_HOST)", re.I)
READ_ONLY = {
    "cat", "ls", "head", "tail", "grep", "egrep", "fgrep", "stat", "du", "df", "wc", "file", "readlink", "realpath", "test", "[",
    "true", "echo", "printf", "date", "uname", "uptime", "hostname", "whoami", "id", "pwd", "diff", "cmp", "sort", "uniq", "cut",
    "tr", "jq", "sha256sum", "md5sum", "basename", "dirname", "tree", "less", "more", "which", "env", "ps", "free", "find", "sed", "awk",
}
SSH_OPTIONS_WITH_VALUE = set("bcDEeFIiJLlmOoPpQRSWw")


def split(text):
    lexer = shlex.shlex(text, posix=True, punctuation_chars=";&|()<>")
    lexer.whitespace_split = True
    lexer.commenters = ""
    return list(lexer)


def simple_commands(tokens):
    command = []
    for token in tokens:
        if token and set(token) <= set(";&|()"):
            if command:
                yield command
            command = []
        else:
            command.append(token)
    if command:
        yield command


def remote_part(args):
    """Returns (host, remote words) of an ssh invocation, or (None, None) when no host is named."""
    i = 0
    while i < len(args):
        arg = args[i]
        if arg.startswith("-") and len(arg) > 1:
            if arg[-1] in SSH_OPTIONS_WITH_VALUE and len(arg) == 2:
                i += 1
            i += 1
            continue
        return arg, args[i + 1:]
    return None, None


def classify_remote(words):
    text = " ".join(words)
    if not text.strip():
        return "ask", "an interactive ssh session on the live Home Assistant host can change anything"
    try:
        tokens = split(text)
    except ValueError:
        return "ask", "an ssh command on the live Home Assistant host that cannot be parsed"
    if any(t in (">", ">>", ">|") or t.startswith(">") for t in tokens):
        return "ask", "an ssh command that writes a file on the live Home Assistant host"
    for command in simple_commands(tokens):
        while command and re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", command[0]):
            command = command[1:]
        if not command:
            continue
        name = command[0].rsplit("/", 1)[-1]
        if name not in READ_ONLY:
            what = "a websocket to Home Assistant Core (it can save dashboards)" if name in ("nc", "netcat", "socat") else f"`{name}`"
            return "ask", f"{what} on the live Home Assistant host"
        if name == "sed" and any(w.startswith("-i") or w == "--in-place" for w in command[1:]):
            return "ask", "`sed -i` edits a file on the live Home Assistant host"
        if name == "find" and any(w in ("-delete", "-exec", "-execdir", "-ok", "-fprint") for w in command[1:]):
            return "ask", "`find` that deletes or runs commands on the live Home Assistant host"
        if name == "awk" and re.search(r"system\s*\(|>", " ".join(command[1:])):
            return "ask", "`awk` that writes or runs commands on the live Home Assistant host"
    return "allow", ""


def main():
    command = sys.argv[1]
    try:
        tokens = split(command)
    except ValueError:
        tokens = command.split()
    decisions = []
    for words in simple_commands(tokens):
        while words and (re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", words[0]) or words[0] in ("sudo", "env", "command", "time", "nohup", "exec")):
            words = words[1:]
        if not words:
            continue
        name = words[0].rsplit("/", 1)[-1]
        args = words[1:]
        if name in ("ssh", "scp", "rsync", "sftp") and any(HOST.search(a) for a in args) and any("secrets.yaml" in a for a in args):
            print("deny Never read or copy secrets.yaml from Home Assistant (root AGENTS.md).")
            return
        if name == "ssh":
            host, remote = remote_part(args)
            if host and HOST.search(host):
                decisions.append(classify_remote(remote))
        elif name in ("scp", "rsync", "sftp"):
            targets = [a for a in args if not a.startswith("-")]
            if name == "sftp" and any(HOST.search(t) for t in targets):
                decisions.append(("ask", "an sftp session on the live Home Assistant host"))
            elif targets and ":" in targets[-1] and HOST.search(targets[-1]):
                decisions.append(("ask", f"`{name}` copies files to the live Home Assistant host"))
        elif name in ("curl", "wget", "http", "websocat") and any(HOST.search(a) for a in args):
            decisions.append(("ask", f"`{name}` calls the live Home Assistant API"))
    if "investlab" in command and any(d[0] == "ask" for d in decisions):
        decisions.append(("ask", "custom_components/investlab belongs to another repo and is out of scope"))
    asks = [reason for decision, reason in decisions if decision == "ask"]
    print(("ask " + "; ".join(asks)) if asks else "allow")


main()
