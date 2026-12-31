"""Independent decode check with OpenCV. Usage: python3 scripts/decode.py <dir>"""
import json, sys, collections
import cv2

root = sys.argv[1]
detectors = [cv2.QRCodeDetector(), cv2.QRCodeDetectorAruco()]
try:
    detectors.append(cv2.wechat_qrcode_WeChatQRCode())
except Exception:
    pass


def decode(path):
    img = cv2.imread(path)
    results = []
    for scale in (1.0, 0.5, 1.5):
        im = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        im = cv2.copyMakeBorder(im, 20, 20, 20, 20, cv2.BORDER_CONSTANT, value=(255, 255, 255))
        for d in detectors:
            try:
                out = d.detectAndDecode(im)
            except (cv2.error, UnicodeDecodeError):
                continue
            text = out[0]
            if isinstance(text, (tuple, list)):
                text = text[0] if text else ""
            if text:
                results.append(text)
                yield text


total, ok, failed = collections.Counter(), collections.Counter(), []
for item in json.load(open(f"{root}/manifest.json", encoding="utf-8")):
    total[item["group"]] += 1
    wrong = None
    for text in decode(f"{root}/{item['file']}"):
        if text == item["payload"] or text.replace("\n", "\r\n").replace("\r\r", "\r") == item["payload"]:
            ok[item["group"]] += 1
            break
        wrong = text
    else:
        failed.append((item["file"], "mismatch" if wrong else "not read"))
for g in total:
    print(f"{g}: {ok[g]}/{total[g]} decoded")
print("failed:", failed)
