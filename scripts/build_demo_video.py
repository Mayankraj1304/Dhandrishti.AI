#!/usr/bin/env python3
"""Build an exactly three-minute narrated DhanDrishti demo video."""

from __future__ import annotations

import math
import shutil
import subprocess
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
DEMO = ROOT / "demo"
FRAMES = DEMO / "frames"
WIDTH, HEIGHT = 1920, 1080

COLORS = {
    "forest": "#0B4B3F",
    "forest2": "#176957",
    "mint": "#DFF3E9",
    "cream": "#F6F3E9",
    "paper": "#FFFDF8",
    "ink": "#19342F",
    "muted": "#657B76",
    "line": "#DCE5DF",
    "amber": "#D88323",
    "amber_soft": "#FFF1DC",
    "red": "#BA3D3D",
    "red_soft": "#FBE6E3",
    "white": "#FFFFFF",
}


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{name}", size)


def rounded(draw: ImageDraw.ImageDraw, box, fill, radius=24, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def text(draw, xy, value, size, color="ink", bold=False, anchor=None):
    draw.text(xy, value, fill=COLORS.get(color, color), font=font(size, bold), anchor=anchor)


def wrapped(draw, xy, value, size, max_chars, color="muted", bold=False, spacing=10):
    lines = textwrap.wrap(value, width=max_chars)
    draw.multiline_text(xy, "\n".join(lines), fill=COLORS.get(color, color), font=font(size, bold), spacing=spacing)


def base(scene: int, label: str):
    image = Image.new("RGB", (WIDTH, HEIGHT), COLORS["cream"])
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, WIDTH, 92), fill=COLORS["paper"])
    rounded(draw, (54, 22, 106, 74), COLORS["amber"], radius=15)
    text(draw, (80, 48), "D", 25, "forest", True, "mm")
    text(draw, (126, 34), "DhanDrishti", 27, "ink", True)
    text(draw, (126, 65), "Cash-flow copilot", 14, "muted")
    rounded(draw, (1585, 28, 1845, 65), COLORS["mint"], radius=18)
    text(draw, (1715, 46), "SYNTHETIC PROTOTYPE", 13, "forest", True, "mm")
    text(draw, (54, 1036), f"{scene:02d}  /  07", 15, "muted", True)
    text(draw, (WIDTH - 54, 1036), label.upper(), 15, "muted", True, "ra")
    return image, draw


def title_block(draw, eyebrow, title_value, subtitle, x=72, y=145, width=52, subtitle_width=72):
    text(draw, (x, y), eyebrow.upper(), 16, "forest2", True)
    wrapped(draw, (x, y + 42), title_value, 54, width, "ink", True, 11)
    wrapped(draw, (x, y + 195), subtitle, 24, subtitle_width, "muted", False, 10)


def line_chart(draw, box, baseline=True, revised=False):
    x0, y0, x1, y1 = box
    pad_x, pad_y = 70, 56
    chart = (x0 + pad_x, y0 + pad_y, x1 - 30, y1 - 62)
    cx0, cy0, cx1, cy1 = chart
    for index, value in enumerate([60000, 40000, 20000, 0, -10000]):
        y = cy0 + index * (cy1 - cy0) / 4
        draw.line((cx0, y, cx1, y), fill=COLORS["line"], width=2)
        text(draw, (cx0 - 15, y), f"₹{value//1000}k", 14, "muted", anchor="rm")
    base_values = [43, 44, 45, -1, -1, 27, 27, 26, 3, 1, 0, -0.3, -0.7]
    revised_values = [45, 47, 78, 34, 36, 37, 38, 39, 18, 18, 19, 19, 21]

    def points(values):
        result = []
        for i, value in enumerate(values):
            x = cx0 + i * (cx1 - cx0) / 12
            y = cy0 + (70 - value) * (cy1 - cy0) / 80
            result.append((x, y))
        return result

    base_points = points(base_values)
    if baseline:
        draw.line(base_points, fill="#AEBDB7", width=5, joint="curve")
    if revised:
        revised_points = points(revised_values)
        draw.line(revised_points, fill=COLORS["forest2"], width=7, joint="curve")
        for point in revised_points:
            draw.ellipse((point[0]-5, point[1]-5, point[0]+5, point[1]+5), fill=COLORS["forest2"])
    else:
        upper = [(x, y - 70 - i * 3) for i, (x, y) in enumerate(base_points)]
        lower = [(x, y + 70 + i * 3) for i, (x, y) in enumerate(base_points)]
        draw.polygon(upper + list(reversed(lower)), fill="#DCEFE7")
        draw.line(base_points, fill=COLORS["forest"], width=7, joint="curve")
        for point in base_points:
            draw.ellipse((point[0]-5, point[1]-5, point[0]+5, point[1]+5), fill=COLORS["forest"])
    for i in range(13):
        x = cx0 + i * (cx1 - cx0) / 12
        text(draw, (x, cy1 + 29), f"W{i+1}", 13, "muted", anchor="mm")


def scene_1():
    image, draw = base(1, "The promise")
    draw.rectangle((0, 92, WIDTH, HEIGHT - 70), fill=COLORS["forest"])
    text(draw, (92, 176), "AI FOR RURAL FINANCE", 18, "#A8DFC8", True)
    wrapped(draw, (92, 235), "Predict the cash crunch before it becomes a credit crisis.", 64, 29, "white", True, 14)
    wrapped(draw, (94, 505), "A rural business does not run out of cash at year-end. It runs out on a Tuesday. DhanDrishti predicts that Tuesday early enough to act.", 28, 65, "#C9E0D9", False, 12)
    rounded(draw, (1190, 190, 1775, 818), "#0E594A", radius=42, outline="#3C8270", width=3)
    rounded(draw, (1260, 268, 1705, 702), COLORS["paper"], radius=28)
    text(draw, (1310, 316), "Next 13 weeks", 19, "ink", True)
    draw.line((1310, 590, 1655, 590), fill=COLORS["line"], width=2)
    pts = [(1310, 455), (1365, 440), (1420, 462), (1475, 610), (1530, 575), (1585, 500), (1655, 520)]
    draw.line(pts, fill=COLORS["forest2"], width=7, joint="curve")
    draw.line((1475, 380, 1475, 625), fill=COLORS["red"], width=3)
    rounded(draw, (1415, 342, 1535, 378), COLORS["red_soft"], radius=14)
    text(draw, (1475, 360), "WEEK 4 RISK", 12, "red", True, "mm")
    rounded(draw, (1288, 742, 1677, 783), COLORS["amber"], radius=18)
    text(draw, (1482, 762), "ACT BEFORE THE SHORTFALL", 14, "white", True, "mm")
    return image


def scene_2():
    image, draw = base(2, "Consent and data")
    title_block(draw, "Meet the entrepreneur", "Savita controls what DhanDrishti can see.", "Clear consent first. Then files, invoices, or simple cash entries become one inspectable ledger.")
    rounded(draw, (72, 520, 770, 946), COLORS["paper"], radius=28, outline=COLORS["line"], width=2)
    text(draw, (112, 565), "CONSENT RECEIPT", 15, "forest2", True)
    rounded(draw, (112, 612, 166, 666), COLORS["forest2"], radius=27)
    text(draw, (139, 639), "✓", 28, "white", True, "mm")
    fields = [("Purpose", "Cash-flow guidance"), ("Data", "Uploaded ledger only"), ("Sharing", "Authorized field officer"), ("Retention", "Demo session only")]
    for i, (key, val) in enumerate(fields):
        y = 615 + i * 69
        text(draw, (195, y), key, 16, "muted")
        text(draw, (690, y), val, 16, "ink", True, "ra")
        draw.line((195, y + 34, 690, y + 34), fill=COLORS["line"], width=2)
    rounded(draw, (820, 520, 1848, 946), COLORS["paper"], radius=28, outline=COLORS["line"], width=2)
    text(draw, (864, 565), "NORMALIZED TRANSACTIONS", 15, "forest2", True)
    headers = ["DATE", "DESCRIPTION", "CATEGORY", "AMOUNT"]
    positions = [864, 1050, 1380, 1788]
    for x, value in zip(positions, headers):
        text(draw, (x, 620), value, 13, "muted", True, "ra" if value == "AMOUNT" else None)
    rows = [("27 Jun", "Daily customers", "Retail sales", "+₹3,860"), ("26 Jun", "District wholesaler", "Inventory", "−₹7,240"), ("24 Jun", "Local expenses", "Operating", "−₹1,480"), ("23 Jun", "Daily customers", "Retail sales", "+₹3,410")]
    for i, row in enumerate(rows):
        y = 677 + i * 65
        draw.line((864, y - 22, 1790, y - 22), fill=COLORS["line"], width=1)
        for j, value in enumerate(row):
            color = "forest2" if value.startswith("+") else "red" if value.startswith("−") else "ink"
            text(draw, (positions[j], y), value, 16, color, j == 3, "ra" if j == 3 else None)
    rounded(draw, (1510, 865, 1790, 910), COLORS["mint"], radius=18)
    text(draw, (1650, 887), "91% DATA QUALITY", 14, "forest", True, "mm")
    return image


def scene_3():
    image, draw = base(3, "13-week forecast")
    title_block(draw, "Uncertainty-aware", "A range, not a false promise.", "The center line is the expected balance. The shaded band makes downside uncertainty visible.", width=22, subtitle_width=38)
    rounded(draw, (720, 152, 1848, 936), COLORS["paper"], radius=30, outline=COLORS["line"], width=2)
    text(draw, (770, 200), "EXPECTED CASH BALANCE", 15, "forest2", True)
    text(draw, (770, 238), "P10 · P50 · P90", 21, "ink", True)
    line_chart(draw, (744, 270, 1820, 862), baseline=True, revised=False)
    rounded(draw, (790, 820, 1705, 890), COLORS["amber_soft"], radius=18)
    text(draw, (830, 855), "!", 24, "amber", True, "mm")
    wrapped(draw, (860, 833), "Week 4: supplier payment and EMI occur before the delayed ₹28,000 receivable.", 17, 71, "#704713", True, 5)
    return image


def scene_4():
    image, draw = base(4, "Evidence-backed flags")
    title_block(draw, "Explainable by design", "Not just a risk score. A reason and a next action.", "Every flag carries severity, timing, confidence, supporting transactions, and a human-owned response.", width=48)
    cards = [
        ("CRITICAL", "Cash buffer breach", "03 AUG", ["P50 balance: −₹957", "Safety buffer: ₹10,000"], "Collect receivable or split supplier payment."),
        ("HIGH", "Payment collision", "03 AUG", ["Inventory: −₹34,000", "EMI: −₹12,500"], "Confirm dates and negotiate two-part settlement."),
        ("MEDIUM", "Receivable delayed", "24 AUG", ["Canteen invoice: +₹28,000", "Assumed three weeks late"], "Request a firm payment date today."),
    ]
    colors = [("red", "red_soft"), ("amber", "amber_soft"), ("#756E10", "#F5F2CA")]
    for i, (severity, heading, when, evidence, action) in enumerate(cards):
        x0 = 72 + i * 594
        rounded(draw, (x0, 520, x0 + 548, 944), COLORS["paper"], radius=26, outline=COLORS["line"], width=2)
        fg, bg = colors[i]
        rounded(draw, (x0 + 36, 557, x0 + 160, 595), COLORS.get(bg, bg), radius=18)
        text(draw, (x0 + 98, 576), severity, 13, COLORS.get(fg, fg), True, "mm")
        text(draw, (x0 + 36, 638), heading, 25, "ink", True)
        text(draw, (x0 + 36, 680), when, 18, "muted", True)
        for j, item in enumerate(evidence):
            rounded(draw, (x0 + 36, 729 + j * 46, x0 + 510, 765 + j * 46), "#F3F6F3", radius=10)
            text(draw, (x0 + 55, 747 + j * 46), item, 15, "ink", False, "lm")
        text(draw, (x0 + 36, 846), "NEXT ACTION", 12, "forest2", True)
        wrapped(draw, (x0 + 36, 873), action, 15, 49, "forest", True, 4)
    return image


def scene_5():
    image, draw = base(5, "Scenario action")
    title_block(draw, "What-if planning", "A warning becomes useful only when it changes a decision.", "Collect on time and reduce discretionary expenses by eight percent. The cash path updates instantly.", width=50)
    rounded(draw, (72, 555, 640, 936), COLORS["paper"], radius=26, outline=COLORS["line"], width=2)
    settings = [("Receivable delay", "0 weeks", 0.88), ("Sales change", "0%", 0.50), ("Expense change", "−8%", 0.31)]
    for i, (name, value, position) in enumerate(settings):
        y = 610 + i * 92
        text(draw, (112, y), name, 17, "ink", True)
        text(draw, (598, y), value, 17, "forest2", True, "ra")
        draw.line((112, y + 42, 598, y + 42), fill="#D3DDD8", width=8)
        knob = 112 + (598 - 112) * position
        draw.line((112, y + 42, knob, y + 42), fill=COLORS["forest2"], width=8)
        draw.ellipse((knob - 12, y + 30, knob + 12, y + 54), fill=COLORS["forest2"])
    rounded(draw, (112, 875, 598, 920), COLORS["forest"], radius=18)
    text(draw, (355, 897), "APPLY SCENARIO", 14, "white", True, "mm")
    rounded(draw, (688, 555, 1848, 936), COLORS["paper"], radius=26, outline=COLORS["line"], width=2)
    line_chart(draw, (710, 575, 1815, 885), baseline=True, revised=True)
    rounded(draw, (1000, 836, 1748, 910), COLORS["mint"], radius=18)
    text(draw, (1040, 860), "MINIMUM CASH", 12, "muted", True)
    text(draw, (1040, 892), "₹17,502", 24, "forest", True)
    text(draw, (1420, 860), "IMPROVEMENT", 12, "muted", True)
    text(draw, (1420, 892), "+₹18,459", 24, "forest2", True)
    return image


def scene_6():
    image, draw = base(6, "Human review")
    title_block(draw, "Partner support", "Prioritize coaching—not rejection.", "An authorized field officer sees urgency, lead time, and evidence. The system cannot make a lending or recovery decision.")
    rounded(draw, (72, 535, 1848, 912), COLORS["paper"], radius=28, outline=COLORS["line"], width=2)
    headers = ["ENTERPRISE", "SIGNAL", "LEAD TIME", "CONFIDENCE", "SUPPORT", "STATUS"]
    xs = [112, 460, 810, 1045, 1290, 1745]
    for x, value in zip(xs, headers):
        text(draw, (x, 588), value, 13, "muted", True, "ra" if value == "STATUS" else None)
    rows = [
        ("Savita Kirana Store", "Buffer breach", "21 days", "86%", "Receivable follow-up", "OPEN"),
        ("Raju Repair Works", "Concentration", "29 days", "79%", "Payment-plan review", "ASSIGN"),
        ("Meena Dairy Unit", "Feed-cost spike", "35 days", "74%", "Expense coaching", "ASSIGN"),
    ]
    for i, row in enumerate(rows):
        y = 657 + i * 74
        if i == 0:
            rounded(draw, (95, y - 29, 1810, y + 34), "#FBF4E9", radius=13)
        for j, value in enumerate(row):
            color = "red" if i == 0 and j == 1 else "ink"
            text(draw, (xs[j], y), value, 17, color, j in (0, 5), "ra" if j == 5 else None)
    rounded(draw, (115, 830, 1805, 883), COLORS["mint"], radius=15)
    text(draw, (150, 856), "HUMAN DECISION REQUIRED", 14, "forest", True, "lm")
    text(draw, (500, 856), "No automated approval · pricing · rejection · recovery", 15, "muted", False, "lm")
    return image


def scene_7():
    image, draw = base(7, "Shortlist ask")
    draw.rectangle((0, 92, WIDTH, HEIGHT - 70), fill=COLORS["forest"])
    text(draw, (WIDTH / 2, 230), "DhanDrishti AI", 70, "white", True, "mm")
    wrapped(draw, (360, 315), "Uncertainty-aware forecasting. Evidence-backed flags. Actions rural entrepreneurs can actually take.", 34, 68, "#CFE5DE", False, 12)
    rounded(draw, (415, 550, 1505, 690), "#105C4C", radius=28, outline="#448676", width=2)
    text(draw, (505, 594), "RUNNABLE", 14, "#A8DFC8", True)
    text(draw, (505, 642), "No API keys", 23, "white", True)
    text(draw, (780, 594), "TESTED", 14, "#A8DFC8", True)
    text(draw, (780, 642), "5 checks pass", 23, "white", True)
    text(draw, (1080, 594), "SAFE", 14, "#A8DFC8", True)
    text(draw, (1080, 642), "Human review", 23, "white", True)
    rounded(draw, (610, 760, 1310, 825), COLORS["amber"], radius=23)
    text(draw, (960, 792), "LET'S PREDICT THE NEXT TUESDAY", 19, "white", True, "mm")
    text(draw, (WIDTH / 2, 900), "github.com/mayankraj1304/Dhandrishti.AI", 19, "#CFE5DE", False, "mm")
    return image


NARRATION = """This is DhanDrishti AI, a consent-first cash-flow copilot for rural micro-enterprises. A small business does not run out of cash at year-end. It runs out on a Tuesday. Our goal is to predict that Tuesday early enough to act.

Meet Savita, who runs a fictional kirana store in Madhopur. With clear consent, she can upload a bank statement or use a simple cash ledger. For this demo, we load twenty-six weeks of synthetic transactions. Production access would use regulated partners. We do not claim direct UPI or bank connectivity.

DhanDrishti normalizes the records and generates a thirteen-week range rather than a false single number. The center line is the expected balance. The band shows uncertainty. In Week Four, a supplier payment and EMI arrive before a delayed receivable, pushing the expected balance below Savita's safety buffer.

The system does not display an unexplained score. Each flag shows severity, timing, confidence, supporting transactions, and an action. Here, the evidence is a thirty-four-thousand-rupee inventory payment, a twelve-thousand-five-hundred-rupee EMI, and a twenty-eight-thousand-rupee receivable assumed three weeks late.

Savita now tests a corrective plan. We move the receivable back to its promised week and reduce discretionary expenses by eight percent. The forecast updates immediately. The minimum expected balance improves by over eighteen thousand rupees, converting a late warning into a concrete, timely action.

An authorized field officer sees prioritized cases and the same evidence, not an automated rejection recommendation. DhanDrishti supports coaching and human review. It never autonomously approves loans, changes prices, or begins recovery.

The prototype is runnable without API keys, with testable forecasting and risk logic. DhanDrishti combines uncertainty, explainability, regional-language access, and actionable scenarios to help rural businesses stay ahead of their next cash crunch. Predict the next Tuesday with DhanDrishti AI."""


def run(command: list[str]) -> None:
    subprocess.run(command, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def duration(path: Path) -> float:
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        check=True,
        capture_output=True,
        text=True,
    )
    return float(result.stdout.strip())


def main() -> None:
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise SystemExit("ffmpeg and ffprobe are required")
    FRAMES.mkdir(parents=True, exist_ok=True)
    scenes = [scene_1(), scene_2(), scene_3(), scene_4(), scene_5(), scene_6(), scene_7()]
    durations = [18, 24, 36, 34, 32, 21, 15]
    for index, image in enumerate(scenes, 1):
        image.save(FRAMES / f"scene-{index:02}.png", quality=96)

    narration_file = DEMO / "narration.txt"
    narration_file.write_text(NARRATION, encoding="utf-8")
    raw_audio = DEMO / "narration-raw.wav"
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", f"flite=textfile={narration_file}:voice=slt", "-ar", "48000", str(raw_audio)])
    raw_duration = duration(raw_audio)
    tempo = max(0.5, min(2.0, raw_duration / 176.0))
    narration_audio = DEMO / "narration-180.wav"
    run(["ffmpeg", "-y", "-i", str(raw_audio), "-af", f"atempo={tempo:.5f},apad=pad_dur=10", "-t", "180", "-ar", "48000", str(narration_audio)])

    segments = []
    for index, seconds in enumerate(durations, 1):
        segment = DEMO / f"segment-{index:02}.mp4"
        fade_out = max(0, seconds - 0.45)
        run([
            "ffmpeg", "-y", "-loop", "1", "-i", str(FRAMES / f"scene-{index:02}.png"),
            "-t", str(seconds), "-vf", f"scale=1920:1080,fade=t=in:st=0:d=0.45,fade=t=out:st={fade_out}:d=0.45,format=yuv420p",
            "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", str(segment)
        ])
        segments.append(segment)

    concat_file = DEMO / "segments.txt"
    concat_file.write_text("\n".join(f"file '{item.name}'" for item in segments), encoding="utf-8")
    visuals = DEMO / "visuals.mp4"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", str(visuals)])
    final = DEMO / "DhanDrishti_AI_3_Minute_Demo.mp4"
    run(["ffmpeg", "-y", "-i", str(visuals), "-i", str(narration_audio), "-c:v", "copy", "-c:a", "aac", "-b:a", "144k", "-t", "180", "-movflags", "+faststart", str(final)])

    for path in segments + [raw_audio, narration_audio, visuals, concat_file]:
        path.unlink(missing_ok=True)
    print(f"Created {final} ({duration(final):.3f} seconds)")


if __name__ == "__main__":
    main()
