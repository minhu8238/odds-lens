#!/usr/bin/env bash
# 반복 수집: 3분마다 배트맨에서 받아 저장. 약 55분 돌고 다음 실행을 스스로 켬.
# 배트맨 접속이 3번 연속 실패하면 이 서버를 버리고 새 실행(다른 서버)으로 넘김.
set -u
INTERVAL=${INTERVAL:-180}
END=$(( $(date +%s) + ${LOOP_MIN:-55}*60 ))
FAIL=0
relaunch(){ gh workflow run scrape.yml --ref main >/dev/null 2>&1 && echo "다음 실행을 켰어요" || echo "다음 실행 켜기 실패(예약 실행이 이어받음)"; }
while :; do
  t0=$(date +%s)
  if node scripts/scrape.js; then
    FAIL=0
    node scripts/analyze.js || echo "분석 실패(다음에 다시)"
    git add data
    if ! git diff --cached --quiet; then
      git commit -qm "data $(date -u +%Y-%m-%dT%H:%MZ)"
      ok=0; for i in 1 2 3; do if git pull --rebase -q && git push -q; then ok=1; break; fi; git rebase --abort 2>/dev/null; sleep 5; done
      [ $ok = 1 ] && echo "저장 $(date -u +%H:%M)" || { echo "저장 실패, 최신으로 맞추고 계속"; git reset -q --hard origin/main 2>/dev/null; git pull -q --rebase || true; }
    else echo "변경 없음 $(date -u +%H:%M)"; fi
  else
    FAIL=$((FAIL+1)); echo "배트맨 접속 실패 $FAIL번째"
    if [ $FAIL -ge 3 ]; then echo "이 서버에서 계속 실패 → 새 서버로"; relaunch; exit 0; fi
  fi
  now=$(date +%s)
  if [ $now -ge $END ]; then relaunch; exit 0; fi
  wait=$(( INTERVAL - (now - t0) )); [ $wait -lt 15 ] && wait=15
  sleep $wait
done
