#!/usr/bin/env bash
# Push main (Cloudflare Pages deploys it), then build the signed Android bundle with Bubblewrap.
# Run on the maintainer's Mac: bash scripts/android-release.sh
set -euo pipefail
export PATH=/usr/local/bin:/opt/homebrew/bin:$PATH
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOST="calis-lvt.pages.dev"
BW="npx --yes @bubblewrap/cli@1.28.1"
cd "$ROOT"

step() { printf '\n\033[1;32m==> %s\033[0m\n' "$1"; }

step "1/5 Kiểm tra project (npm run check)"
npm run check

step "2/5 Đẩy main lên GitHub (Cloudflare sẽ tự deploy)"
git push origin main

step "3/5 Chờ web deploy xong (tối đa 10 phút)"
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "https://$HOST/icon-maskable-512.png" || true)
  if [ "$code" = "200" ]; then echo "Web đã sẵn sàng."; break; fi
  [ "$i" = 60 ] && { echo "Hết 10 phút mà web chưa có icon. Xem tab Deployments trên Cloudflare rồi chạy lại."; exit 1; }
  printf '.'; sleep 10
done

cd "$ROOT/apps/android"
step "4/5 Cài công cụ Android (lần đầu Bubblewrap hỏi cài JDK và Android SDK: trả lời Yes)"
$BW doctor || true

if [ ! -f upload.jks ]; then
  step "Tạo upload key. Bạn tự đặt mật khẩu và LƯU NGAY vào trình quản lý mật khẩu"
  KEYTOOL="$(ls -d "$HOME"/.bubblewrap/jdk/*/Contents/Home/bin/keytool "$HOME"/.bubblewrap/jdk/*/bin/keytool 2>/dev/null | head -1 || true)"
  [ -z "$KEYTOOL" ] && KEYTOOL="$(command -v keytool || true)"
  [ -z "$KEYTOOL" ] && { echo "Không tìm thấy keytool. Chạy lại script sau khi Bubblewrap cài xong JDK."; exit 1; }
  "$KEYTOOL" -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
fi

step "5/5 Build file .aab (nhập mật khẩu key khi được hỏi)"
[ -f build.gradle ] || $BW update --skipVersionUpgrade
$BW build

AAB="$ROOT/apps/android/app-release-bundle.aab"
step "Xong: $AAB"
echo "Nhớ sao lưu apps/android/upload.jks ra nơi an toàn (không commit)."
open -R "$AAB" 2>/dev/null || true
