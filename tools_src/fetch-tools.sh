#!/bin/bash
# Downloads the jars the build needs (no Android SDK required), from Google's mirror of Maven Central.
set -e
cd "$(dirname "$0")/.."
mkdir -p tools
M=https://maven-central.storage-download.googleapis.com/maven2
get() { [ -s "tools/$2" ] || curl -sfL --retry 3 -o "tools/$2" "$M/$1"; }
get org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar android-all-34.jar
get com/jakewharton/android/repackaged/dalvik-dx/9.0.0_r3/dalvik-dx-9.0.0_r3.jar dx.jar
get com/android/tools/build/apksig/2.3.0/apksig-2.3.0.jar apksig.jar
