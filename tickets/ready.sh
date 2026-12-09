#!/bin/sh
# Lists tickets that are ready to start: status todo and every dependency done (a deleted ticket counts as done).
cd "$(dirname "$0")" || exit 1
awk '
FNR == 1 { fm = 0 }
/^---$/ { fm++; next }
fm == 1 && /^id:/ { id = $2; file[id] = FILENAME }
fm == 1 && /^title:/ { t = $0; sub(/^title: */, "", t); title[id] = t }
fm == 1 && /^status:/ { st[id] = $2 }
fm == 1 && /^depends_on:/ { d = $0; sub(/^depends_on: *\[/, "", d); sub(/\].*$/, "", d); gsub(/ /, "", d); deps[id] = d }
END {
  for (id in st) {
    if (st[id] != "todo") continue
    ok = 1
    n = split(deps[id], a, ",")
    for (i = 1; i <= n; i++) if (a[i] != "" && (a[i] in st) && st[a[i]] != "done") ok = 0
    if (ok) print id "\t" file[id] "\t" title[id]
  }
}' T*.md | sort
