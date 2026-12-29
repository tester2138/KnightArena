#!/usr/bin/env bash
# Disposable Linux runner only. No production accounts, sockets, data or signing keys.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_OS:-}" == Linux && -e /dev/kvm ]]
root=$PWD
work=$(mktemp -d)
export ANDROID_SERIAL=emulator-5554
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
server= emulator_pid=
cleanup() {
  if [[ -n "$server" ]]; then kill "$server" 2>/dev/null || true; fi
  if [[ -n "$emulator_pid" ]]; then
    adb emu kill >/dev/null 2>&1 || kill "$emulator_pid" 2>/dev/null || true
  fi
  if [[ -n "${display_pid:-}" ]];then kill "$display_pid" 2>/dev/null || true;fi
  rm -rf "$work"
}
trap cleanup EXIT
if [[ ! -w /dev/kvm ]]; then
  sudo setfacl -m "u:$(id -un):rw" /dev/kvm
fi
image='system-images;android-36;google_apis;x86_64'
sdkmanager --install "emulator" "$image" >/dev/null
export ANDROID_AVD_HOME="$work/avd"
mkdir -p "$ANDROID_AVD_HOME/DaggerTest.avd"
cat > "$ANDROID_AVD_HOME/DaggerTest.ini" <<EOF
avd.ini.encoding=UTF-8
path=$ANDROID_AVD_HOME/DaggerTest.avd
target=android-36
EOF
cat > "$ANDROID_AVD_HOME/DaggerTest.avd/config.ini" <<EOF
AvdId=DaggerTest
abi.type=x86_64
hw.cpu.arch=x86_64
hw.cpu.ncore=2
hw.lcd.width=720
hw.lcd.height=1440
hw.lcd.density=320
hw.gpu.enabled=yes
hw.ramSize=3072
hw.keyboard=yes
disk.dataPartition.size=4G
image.sysdir.1=system-images/android-36/google_apis/x86_64/
tag.id=google_apis
vm.heapSize=512
showDeviceFrame=no
EOF
emulator -list-avds | grep -Fx DaggerTest
adb start-server
# Linux runners have no discrete GPU. Use the host Mesa driver to avoid
# compiling the WebGL shaders through nested software Vulkan translators.
export LIBGL_ALWAYS_SOFTWARE=1
export DISPLAY=:97
Xvfb :97 -screen 0 1280x720x24 -nolisten tcp >"$work/display.log" 2>&1 &
display_pid=$!
emulator -avd DaggerTest -port 5554 -no-snapshot -no-window -no-boot-anim -no-audio -gpu host -feature -Vulkan -no-metrics >"$work/emulator.log" 2>&1 &
emulator_pid=$!
# Use the same fixture as iOS. Only the temporary APK trusts a one-day test CA.
(
 cd "$work"
 openssl req -x509 -nodes -newkey rsa:2048 -sha256 -days 1 -subj /CN=LocalTestCA \
   -keyout ca.key -out ca.pem -addext 'basicConstraints=critical,CA:TRUE' 2>/dev/null
 openssl req -new -nodes -newkey rsa:2048 -subj /CN=127.0.0.1 -keyout server.key -out server.csr 2>/dev/null
 openssl x509 -req -in server.csr -CA ca.pem -CAkey ca.key -CAcreateserial -days 1 -sha256 -out server.pem \
   -extfile <(printf 'subjectAltName=IP:127.0.0.1\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n')
)
mkdir -p "$work/native/android/app"
cp native/android/{build.gradle,settings.gradle} "$work/native/android/"
cp -R native/android/app/{src,build.gradle} "$work/native/android/app/"
ln -s "$root/identity" "$work/identity"
ln -s "$root/native/generated" "$work/native/generated"
# Reuse the release assets built in the preceding job step.
echo "require('node:assert')(require('node:fs').statSync(__dirname+'/generated/training.html').size>1000000)" > "$work/native/pack.cjs"
src="$work/native/android/app/src/main"
mkdir -p "$src/res/raw" "$src/res/xml"
cp "$work/ca.pem" "$src/res/raw/simulator_ca.pem"
echo '<network-security-config><domain-config cleartextTrafficPermitted="false"><domain includeSubdomains="false">127.0.0.1</domain><trust-anchors><certificates src="@raw/simulator_ca"/></trust-anchors></domain-config></network-security-config>' > "$src/res/xml/fixture.xml"
sed -i 's|<application |<application android:networkSecurityConfig="@xml/fixture" |' "$src/AndroidManifest.xml"
activity="$src/java/com/daggeronline/game/GameActivity.java"
sed -i 's|"knightarena.vercel.app"|"127.0.0.1:18443"|g;s|"daggeronline.com"|"127.0.0.1:18443"|g' "$activity"
if grep -Eq 'daggeronline\.com|vercel\.app' "$activity"; then exit 1; fi
# Only the disposable activity gets this entry point and readiness check.
python3 - "$activity" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text().replace('        open(-1);','''        if (getIntent().getBooleanExtra("practiceTest", false)) {
            open(3);
            checkPractice();
            return;
        }
        open(-1);''',1)
p.write_text(s.replace('    private void open(int role)', '''    private void checkPractice() {
        ui.postDelayed(() -> {
            if (web == null || isDestroyed()) return;
            web.evaluateJavascript("!!(window.daggerTraining && typeof w !== 'undefined' && w?.mode==='arena' && w.time>1 && me.c===3 && !gl.isContextLost() && document.querySelectorAll('#skills button').length===7 && document.getElementById('stick').offsetWidth>60 && !document.getElementById('gameRecovery'))", value -> {
                if ("true".equals(value)) android.util.Log.i("DaggerPractice","arena passed");
                else checkPractice();
            });
        }, 1000);
    }

    private void open(int role)'''))
PY
gradle -p "$work/native/android" :app:assembleDebug --no-daemon --offline
npm install --ignore-scripts --no-package-lock --no-audit --no-fund --omit=dev
ARENA_SOCKET=wss://127.0.0.1 VERCEL_ENV=production node web-build.js
for i in {1..120}; do
 if ! kill -0 "$emulator_pid"; then tail -40 "$work/emulator.log"; exit 1; fi
 if [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]]; then break; fi
 sleep 2
done
if [[ "$(adb shell getprop sys.boot_completed | tr -d '\r')" != 1 ]]; then tail -40 "$work/emulator.log"; exit 1;fi
adb shell wm dismiss-keyguard
adb shell wm size 480x960
adb shell wm density 213
grep -Ei 'renderer|graphics adapter|OpenGL|EGL' "$work/emulator.log" | tail -10 || true
adb shell dumpsys webviewupdate | sed -n '1,8p'
adb reverse tcp:18443 tcp:18443
adb install "$work/native/android/app/build/outputs/apk/debug/app-debug.apk"
node native/ios/session.cjs "$work" &
server=$!
for i in {1..30};do
 [[ -s "$work/ready" ]] && break
 kill -0 "$server"
 sleep 1
done
test -s "$work/ready"
adb shell am start -W -n com.daggeronline.game.preview/com.daggeronline.game.GameActivity
if ! wait "$server";then
 server=
 adb logcat -d -t 1500 | grep -Ei 'chromium|AndroidRuntime|webgl|ssl handshake' | tail -30 || true
 timeout 10 adb exec-out screencap -p > Android-session.png
 exit 1
fi
server=
echo "Android WebView multiplayer session passed"

# Reuse the isolated APK, but exercise the packaged Offline arena with no server.
adb reverse --remove tcp:18443
adb shell am force-stop com.daggeronline.game.preview
adb shell am start -W -n com.daggeronline.game.preview/com.daggeronline.game.GameActivity --ez practiceTest true
for i in {1..75}; do
  if adb logcat -d -s DaggerPractice:I | grep -q 'arena passed'; then
    echo "Android offline arena passed"
    exit 0
  fi
  sleep 1
done
timeout 10 adb exec-out screencap -p > Android-session.png
exit 1
