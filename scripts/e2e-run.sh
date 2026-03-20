#!/usr/bin/env bash
# E2E テスト実行ラッパー: プロセス掃除 → サーバー起動 → テスト実行
# 出力制御: Playwright 詳細出力はログファイルに保存、ターミナルにはサマリーのみ表示
set -uo pipefail

MODE=""
CONFIG_FLAG=""
while [[ "${1:-}" == --* ]]; do
  case "$1" in
    --red|--green)
      MODE="$1"
      shift
      ;;
    --samples)
      CONFIG_FLAG="--config playwright.samples.config.ts"
      shift
      ;;
    *)
      break
      ;;
  esac
done

LOG_DIR="test-results"
LOG_FILE="${LOG_DIR}/e2e-run.log"
TEMP_LOG=$(mktemp)

# 残存 Playwright プロセスを掃除
pkill -f playwright 2>/dev/null || true

# dev:test サーバー (port 3099) が起動していなければ起動し待機
PORT=3099
SERVER_TIMEOUT=60
if ! curl -sf "http://localhost:${PORT}" >/dev/null 2>&1; then
  nohup npx cross-env NEXT_DIST_DIR=.next-test pnpm dev:test >/tmp/devtest.log 2>&1 &
  SERVER_PID=$!
  WAITED=0
  until curl -sf "http://localhost:${PORT}" >/dev/null 2>&1; do
    sleep 1
    WAITED=$((WAITED + 1))
    # サーバープロセスが終了していたら即エラー
    if ! kill -0 "$SERVER_PID" 2>/dev/null; then
      echo "❌ ERROR: dev:test サーバーが起動に失敗しました"
      echo "📄 サーバーログ: /tmp/devtest.log"
      tail -10 /tmp/devtest.log 2>/dev/null || true
      exit 1
    fi
    if [ "$WAITED" -ge "$SERVER_TIMEOUT" ]; then
      echo "❌ ERROR: dev:test サーバーの起動が ${SERVER_TIMEOUT}s でタイムアウトしました"
      echo "📄 サーバーログ: /tmp/devtest.log"
      tail -10 /tmp/devtest.log 2>/dev/null || true
      exit 1
    fi
  done
fi

# FR-001: Playwright 出力を一時ファイルにリダイレクト（Playwright が test-results/ を清掃するため）
# FR-003: exit code を保存して正しく伝播
START_TIME=$SECONDS
case "$MODE" in
  --red)
    pnpm exec playwright test $CONFIG_FLAG --retries 0 --timeout 10000 "$@" > "$TEMP_LOG" 2>&1 || true
    ;;
  --green)
    pnpm exec playwright test $CONFIG_FLAG -x "$@" > "$TEMP_LOG" 2>&1 || true
    ;;
  *)
    pnpm exec playwright test $CONFIG_FLAG "$@" > "$TEMP_LOG" 2>&1 || true
    ;;
esac
ELAPSED=$(( SECONDS - START_TIME ))

# FR-004: test-results/ ディレクトリ自動作成（Playwright 実行後に確保）
mkdir -p "$LOG_DIR"
mv "$TEMP_LOG" "$LOG_FILE"

# FR-002: サマリー表示
echo ""
echo "========== E2E テスト結果サマリー =========="
echo "実行時間: ${ELAPSED}s"

# Playwright list レポーターのサマリー行を抽出
if grep -qE "(passed|failed|skipped)" "$LOG_FILE" 2>/dev/null; then
  grep -E "^\s*[0-9]+ (passed|failed|skipped)" "$LOG_FILE" 2>/dev/null || true
fi

# exit code 判定: ログ内に "failed" があれば FAIL
if grep -qE "[0-9]+ failed" "$LOG_FILE" 2>/dev/null; then
  echo ""
  echo "結果: ❌ FAIL"
  # 失敗テスト名を抽出
  grep -E "^\s+[0-9]+\)" "$LOG_FILE" 2>/dev/null || true
  # FR-005: 失敗時にログファイルパスを表示
  echo ""
  echo "📄 詳細ログ: ${LOG_FILE}"
  echo "============================================"
  exit 1
elif grep -qE "[0-9]+ passed" "$LOG_FILE" 2>/dev/null; then
  echo ""
  echo "結果: ✅ PASS"
  echo "============================================"
  exit 0
else
  # テストが見つからない等のエラー
  echo ""
  echo "結果: ❌ ERROR（テスト実行に失敗）"
  echo ""
  echo "📄 詳細ログ: ${LOG_FILE}"
  echo "============================================"
  # ログ末尾を表示（エラー原因の手がかり）
  tail -5 "$LOG_FILE" 2>/dev/null || true
  exit 1
fi
