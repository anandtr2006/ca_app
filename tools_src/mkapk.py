#!/usr/bin/env python3
"""Build an unsigned APK without the Android SDK.

Writes a binary AndroidManifest.xml (AXML) and a one-entry resources.arsc
(the launcher icon) by hand, then zips them with classes.dex and assets/.
Stored (uncompressed) entries are 4-byte aligned, as Android 11+ requires
for resources.arsc.
"""
import struct, sys, os, zipfile

ANDROID_NS = "http://schemas.android.com/apk/res/android"

# framework attribute resource ids
ATTR = {
    "theme": 0x01010000, "label": 0x01010001, "icon": 0x01010002,
    "name": 0x01010003, "exported": 0x01010010, "configChanges": 0x0101001f,
    "minSdkVersion": 0x0101020c, "versionCode": 0x0101021b,
    "versionName": 0x0101021c, "targetSdkVersion": 0x01010270,
    "hardwareAccelerated": 0x010102d3, "allowBackup": 0x01010280,
    "mimeType": 0x01010026,
}
THEME_MATERIAL_LIGHT_NOACTIONBAR = 0x01030241
T_REF, T_STR, T_DEC, T_HEX, T_BOOL = 0x01, 0x03, 0x10, 0x11, 0x12


def string_pool(strings, utf8=False):
    offs, data = [], b""
    for s in strings:
        offs.append(len(data))
        if utf8:
            b = s.encode("utf-8")
            assert len(s) < 128 and len(b) < 128
            data += bytes([len(s), len(b)]) + b + b"\x00"
        else:
            u = s.encode("utf-16-le")
            data += struct.pack("<H", len(s)) + u + b"\x00\x00"
    while len(data) % 4:
        data += b"\x00"
    hdr = 28
    start = hdr + 4 * len(strings)
    size = start + len(data)
    flags = 0x100 if utf8 else 0
    return (struct.pack("<HHIIIIII", 0x0001, hdr, size, len(strings), 0, flags, start, 0)
            + b"".join(struct.pack("<I", o) for o in offs) + data)


def build_manifest(pkg, vcode, vname, label, activity, min_sdk, target_sdk, icon_ref):
    # element tree: (tag, [(attrname, type, value)], children). Mirrors the APFC kit's AndroidManifest.xml.
    perm = lambda p: ("uses-permission", [("name", T_STR, "android.permission." + p)], [])
    act = lambda a: ("action", [("name", T_STR, "android.intent.action." + a)], [])
    tree = ("manifest", [("versionCode", T_DEC, vcode), ("versionName", T_STR, vname),
                         ("package", T_STR, pkg)], [
        ("uses-sdk", [("minSdkVersion", T_DEC, min_sdk), ("targetSdkVersion", T_DEC, target_sdk)], []),
        perm("INTERNET"), perm("REQUEST_INSTALL_PACKAGES"), perm("UPDATE_PACKAGES_WITHOUT_USER_ACTION"),
        perm("POST_NOTIFICATIONS"), perm("RECEIVE_BOOT_COMPLETED"),
        ("queries", [], [
            ("intent", [], [act("WEB_SEARCH")]),
            ("intent", [], [act("PROCESS_TEXT"), ("data", [("mimeType", T_STR, "text/plain")], [])]),
        ]),
        ("application", [("theme", T_REF, THEME_MATERIAL_LIGHT_NOACTIONBAR), ("label", T_STR, label),
                         ("icon", T_REF, icon_ref), ("allowBackup", T_BOOL, True),
                         ("hardwareAccelerated", T_BOOL, True)], [
            ("activity", [("name", T_STR, activity), ("exported", T_BOOL, True),
                          ("configChanges", T_HEX, 0x0080 | 0x0020 | 0x0400 | 0x0200)], [  # orientation|keyboardHidden|screenSize|uiMode
                ("intent-filter", [], [
                    act("MAIN"),
                    ("category", [("name", T_STR, "android.intent.category.LAUNCHER")], []),
                ]),
            ]),
            ("receiver", [("name", T_STR, pkg + ".InstallReceiver"), ("exported", T_BOOL, False)], []),
            ("receiver", [("name", T_STR, pkg + ".Reminder"), ("exported", T_BOOL, True)], [
                ("intent-filter", [], [act("BOOT_COMPLETED"), act("MY_PACKAGE_REPLACED")]),
            ]),
        ]),
    ])
    # string table: resource-mapped attribute names first
    attr_names = []
    def walk(n):
        for a in n[1]:
            if a[0] in ATTR and a[0] not in attr_names:
                attr_names.append(a[0])
        for c in n[2]:
            walk(c)
    walk(tree)
    attr_names.sort(key=lambda a: ATTR[a])
    strings = list(attr_names)
    def sidx(s):
        if s not in strings:
            strings.append(s)
        return strings.index(s)
    sidx("android"); sidx(ANDROID_NS)
    body = b""
    body += struct.pack("<HHIIIII", 0x0100, 16, 24, 1, 0xFFFFFFFF, sidx("android"), sidx(ANDROID_NS))
    def emit(n):
        nonlocal body
        tag, attrs, kids = n
        # android-namespaced attrs sorted by resource id, then plain ones
        attrs = sorted(attrs, key=lambda a: ATTR.get(a[0], 0x7fffffff))
        ab = b""
        for name, t, v in attrs:
            ns = sidx(ANDROID_NS) if name in ATTR else 0xFFFFFFFF
            nm = sidx(name)
            if t == T_STR:
                raw = sidx(v); data = raw
            else:
                raw = 0xFFFFFFFF
                data = (0xFFFFFFFF if v else 0) if t == T_BOOL else v
            ab += struct.pack("<IIIHBBI", ns, nm, raw, 8, 0, t, data)
        ext = struct.pack("<IIHHHHHH", 0xFFFFFFFF, sidx(tag), 20, 20, len(attrs), 0, 0, 0)
        body += struct.pack("<HHIII", 0x0102, 16, 16 + len(ext) + len(ab), 1, 0xFFFFFFFF) + ext + ab
        for k in kids:
            emit(k)
        body += struct.pack("<HHIIIII", 0x0103, 16, 24, 1, 0xFFFFFFFF, 0xFFFFFFFF, sidx(tag))
    emit(tree)
    body += struct.pack("<HHIIIII", 0x0101, 16, 24, 1, 0xFFFFFFFF, sidx("android"), sidx(ANDROID_NS))
    pool = string_pool(strings)
    resmap = struct.pack("<HHI", 0x0180, 8, 8 + 4 * len(attr_names)) + b"".join(
        struct.pack("<I", ATTR[a]) for a in attr_names)
    content = pool + resmap + body
    return struct.pack("<HHI", 0x0003, 8, 8 + len(content)) + content


def build_arsc(pkg, icon_path):
    """One package (0x7f), one type 'drawable' (id 1), one entry 'icon' -> 0x7f010000."""
    gpool = string_pool([icon_path], utf8=True)
    tpool = string_pool(["drawable"], utf8=True)
    kpool = string_pool(["icon"], utf8=True)
    spec = struct.pack("<HHIBBHI", 0x0202, 16, 16 + 4, 1, 0, 0, 1) + struct.pack("<I", 0)
    config = struct.pack("<I", 64) + b"\x00" * 60
    hs = 20 + len(config)
    entries_start = hs + 4
    entry = struct.pack("<HHI", 8, 0, 0) + struct.pack("<HBBI", 8, 0, T_STR, 0)
    ttype = (struct.pack("<HHIBBHII", 0x0201, hs, entries_start + len(entry), 1, 0, 0, 1, entries_start)
             + config + struct.pack("<I", 0) + entry)
    name = pkg.encode("utf-16-le")[:254].ljust(256, b"\x00")
    phs = 288
    type_off = phs
    key_off = phs + len(tpool)
    pbody = tpool + kpool + spec + ttype
    pkgchunk = struct.pack("<HHII", 0x0200, phs, phs + len(pbody), 0x7f) + name + struct.pack(
        "<IIIII", type_off, 1, key_off, 1, 0) + pbody
    content = gpool + pkgchunk
    return struct.pack("<HHII", 0x0002, 12, 12 + len(content), 1) + content


def write_apk(out, manifest, arsc, dex, icon_png, assets_dir):
    files = [("AndroidManifest.xml", manifest, zipfile.ZIP_DEFLATED),
             ("classes.dex", dex, zipfile.ZIP_DEFLATED),
             ("resources.arsc", arsc, zipfile.ZIP_STORED),
             ("res/drawable/icon.png", icon_png, zipfile.ZIP_STORED)]
    for root, _, names in os.walk(assets_dir):
        for n in sorted(names):
            p = os.path.join(root, n)
            rel = "assets/" + os.path.relpath(p, assets_dir).replace(os.sep, "/")
            files.append((rel, open(p, "rb").read(), zipfile.ZIP_DEFLATED))
    with open(out, "wb") as fh:
        z = zipfile.ZipFile(fh, "w")
        for name, data, comp in files:
            zi = zipfile.ZipInfo(name, date_time=(2026, 12, 4, 0, 0, 0))
            zi.compress_type = comp
            if comp == zipfile.ZIP_STORED:
                off = fh.tell() + 30 + len(name.encode())
                pad = (4 - off % 4) % 4
                zi.extra = b"\x00" * pad
            z.writestr(zi, data)
        z.close()


if __name__ == "__main__":
    out, dex, icon, assets, vcode, vname = sys.argv[1:7]
    pkg = "in.anand.cainter"
    man = build_manifest(pkg, int(vcode), vname, "CA Inter Daily", pkg + ".MainActivity", 24, 34, 0x7f010000)
    arsc = build_arsc(pkg, "res/drawable/icon.png")
    write_apk(out, man, arsc, open(dex, "rb").read(), open(icon, "rb").read(), assets)
    print("wrote", out)
