#!/bin/bash
# Downloads the three jars the build needs (no Android SDK required).
# Uses Google's mirror of Maven Central.
set -e
cd "$(dirname "$0")/.."
mkdir -p tools
M=https://maven-central.storage-download.googleapis.com/maven2
get() { [ -s "tools/$2" ] || curl -sfL -o "tools/$2" "$M/$1"; }
get com/google/android/android/4.1.1.4/android-4.1.1.4.jar android.jar
get com/jakewharton/android/repackaged/dalvik-dx/9.0.0_r3/dalvik-dx-9.0.0_r3.jar dx.jar
get com/android/tools/build/apksig/2.3.0/apksig-2.3.0.jar apksig.jar
ls -la tools
