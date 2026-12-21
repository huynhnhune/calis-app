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

git fetch -q origin main || true
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main 2>/dev/null)" ]; then
  step "1/5 Kiểm tra project (npm run check)"
  npm run check
  step "2/5 Đẩy main lên GitHub (Cloudflare sẽ tự deploy)"
  git push origin main
else
  step "1-2/5 main đã có trên GitHub, bỏ qua kiểm tra và push"
fi

step "3/5 Chờ web deploy xong (tối đa 10 phút)"
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "https://$HOST/icon-maskable-512.png" || true)
  if [ "$code" = "200" ]; then echo "Web đã sẵn sàng."; break; fi
  [ "$i" = 60 ] && { echo "Hết 10 phút mà web chưa có icon. Xem tab Deployments trên Cloudflare rồi chạy lại."; exit 1; }
  printf '.'; sleep 10
done

cd "$ROOT/apps/android"
step "4/5 Chuẩn bị JDK 17 (Eclipse Temurin) cho Bubblewrap"
BWDIR="$HOME/.bubblewrap"; CONF="$BWDIR/config.json"; JDKROOT="$BWDIR/jdk/temurin-17"
JAVA_HOME_DIR="$JDKROOT/Contents/Home"
if [ ! -x "$JAVA_HOME_DIR/bin/keytool" ]; then
  case "$(uname -m)" in arm64) ARCH=aarch64 ;; *) ARCH=x64 ;; esac
  mkdir -p "$BWDIR/jdk"
  rm -rf "$BWDIR"/jdk/jdk17u-* "$JDKROOT" "$BWDIR/jdk/temurin.tar.gz"
  echo "Tải JDK 17 cho mac-$ARCH (khoảng 180 MB)..."
  curl -fL --progress-bar -o "$BWDIR/jdk/temurin.tar.gz" \
    "https://api.adoptium.net/v3/binary/latest/17/ga/mac/$ARCH/jdk/hotspot/normal/eclipse"
  mkdir -p "$JDKROOT"
  tar -xzf "$BWDIR/jdk/temurin.tar.gz" -C "$JDKROOT" --strip-components 1
  rm -f "$BWDIR/jdk/temurin.tar.gz"
fi
"$JAVA_HOME_DIR/bin/java" -version
# Bubblewrap 1.28.1 cannot unzip on this Node (promisified extract-zip never resolves), so the
# Android command-line tools it pins (6609375) are installed here and both paths go in its config.
SDK="$BWDIR/android_sdk"
if [ ! -f "$SDK/.calis-unzipped" ]; then
  step "Tải Android SDK command-line tools (khoảng 80 MB)"
  rm -rf "$SDK"; mkdir -p "$SDK"
  curl -fL --progress-bar -o "$SDK/clt.zip" \
    "https://dl.google.com/android/repository/commandlinetools-mac-6609375_latest.zip"
  unzip -q "$SDK/clt.zip" -d "$SDK" && rm -f "$SDK/clt.zip" && touch "$SDK/.calis-unzipped"
fi
printf '{"jdkPath":"%s","androidSdkPath":"%s"}\n' "$JDKROOT" "$SDK" > "$CONF"
echo "Bubblewrap config: $(cat "$CONF")"
KEYTOOL="$JAVA_HOME_DIR/bin/keytool"

if [ ! -f upload.jks ]; then
  step "Tạo upload key. Bạn tự đặt mật khẩu và LƯU NGAY vào trình quản lý mật khẩu"
  "$KEYTOOL" -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
fi

step "5/5 Build file .aab (đồng ý giấy phép SDK bằng y; rồi nhập mật khẩu key)"
[ -f build.gradle ] || $BW update --skipVersionUpgrade
$BW build

AAB="$ROOT/apps/android/app-release-bundle.aab"
[ -f "$AAB" ] || { echo "Build dừng giữa chừng: chưa có $AAB. Chụp màn hình gửi Claude."; exit 1; }
step "Xong: $AAB"
echo "Nhớ sao lưu apps/android/upload.jks ra nơi an toàn (không commit)."
open -R "$AAB" 2>/dev/null || true
