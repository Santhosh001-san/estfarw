import os
import re
import urllib.parse

print("Running Website Verification Tests...")

required_files = [
    'index.html',
    'letter.html',
    'goodbye.html',
    'shared.css',
    'shared.js',
    'README.md',
    '.gitignore'
]

for filename in required_files:
    assert os.path.exists(filename), f"Missing file: {filename}"
    size = os.path.getsize(filename)
    assert size > 0, f"File is empty: {filename}"
    print(f"  [PASS] File exists and non-empty: {filename} ({size} bytes)")

html_files = ['index.html', 'letter.html', 'goodbye.html']

for hf in html_files:
    with open(hf, 'r', encoding='utf-8') as f:
        content = f.read()

    # Find all hrefs
    href_pattern = re.compile(r'href=["\']([^"\']+)["\']')
    for href in href_pattern.findall(content):
        if href.startswith(('http://', 'https://', 'mailto:', '#')):
            continue
        # Remove query strings or hashes
        clean_path = href.split('?')[0].split('#')[0]
        unquoted = urllib.parse.unquote(clean_path)
        if clean_path:
            assert os.path.exists(unquoted) or os.path.exists(clean_path), f"Broken link in {hf}: {href} -> {clean_path} does not exist"
            print(f"  [PASS] {hf} -> Valid link: {href}")

    # Find all srcs
    src_pattern = re.compile(r'src=["\']([^"\']+)["\']')
    for src in src_pattern.findall(content):
        if src.startswith(('http://', 'https://')):
            continue
        clean_path = src.split('?')[0].split('#')[0]
        unquoted = urllib.parse.unquote(clean_path)
        if clean_path:
            assert os.path.exists(unquoted) or os.path.exists(clean_path), f"Broken resource in {hf}: {src} -> {clean_path} does not exist"
            print(f"  [PASS] {hf} -> Valid resource: {src}")

# Check specific user prompt requirements
with open('index.html', 'r', encoding='utf-8') as f:
    idx_content = f.read()
    assert idx_content.startswith('<!DOCTYPE html>'), "index.html must begin with a valid HTML doctype"
    assert "THE LAST CHAPTER" in idx_content, "index.html missing 'THE LAST CHAPTER'"
    assert "For Estelle, My Commander 🌙" in idx_content, "index.html missing subtitle"
    assert "Hey, Commander… before you go, there's something I want you to know." in idx_content
    assert "Enter My Little Universe" in idx_content
    assert 'href="goodbye.html"' in idx_content, "Enter My Little Universe must open goodbye.html directly"
    assert 'journey-nav' not in idx_content, "index.html must not contain the 3-step journey-nav"
    print("  [PASS] index.html text, direct train link & removed 3-step nav verified")

with open('letter.html', 'r', encoding='utf-8') as f:
    let_content = f.read()
    assert "A Letter For You, Commander 💌" in let_content
    assert "Read All" in let_content
    assert "The Little Things" in let_content
    assert "Moments Worth Keeping" in let_content
    assert "A Chapter I'll Remember" in let_content
    print("  [PASS] letter.html preserved safely on disk for future station use")

with open('goodbye.html', 'r', encoding='utf-8') as f:
    gb_content = f.read()
    assert 'id="milkyWayWorld"' in gb_content, "goodbye.html missing 3D train world"
    assert 'id="galaxyBeacon"' in gb_content and "Start the Journey" in gb_content, "goodbye.html missing Start the Journey button"
    assert 'id="cameraSelector"' in gb_content, "goodbye.html missing 5-camera selector"
    for removed_id in ['journey-nav', 'goodbyeContainer', 'btnToggleReflections', 'surpriseModal', 'photoLightbox', '<footer']:
        assert removed_id not in gb_content, f"goodbye.html should not include {removed_id}"
    print("  [PASS] goodbye.html pure train scene (reflections, 3-step nav & modals removed) verified")

with open('shared.js', 'r', encoding='utf-8') as f:
    js_content = f.read()
    assert "SITE_CONFIG" in js_content
    assert "downloadFarewellLetter" in js_content
    assert "LetterTypewriter" in js_content
    assert "Starfield" in js_content
    assert "prefers-reduced-motion" in js_content
    assert "Yours lovingly, your silly goose, parting from you only for a little while ❤️" in js_content
    assert "heartConfession" in js_content
    assert "mountBigHeartTrigger" in js_content
    print("  [PASS] shared.js configuration, methods and content verified")

print("\nALL VERIFICATION TESTS PASSED SUCCESSFULLY!")
