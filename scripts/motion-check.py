"""Read-only FFmpeg timeline and OpenCV motion audit for one export."""
import argparse
import csv
import hashlib
import re
import shutil
import sys
import subprocess
import tempfile
from pathlib import Path

import cv2
import numpy as np


def flow(prev, cur):
    """Forward/backward consistent feature motion in analysis pixels."""
    pts = cv2.goodFeaturesToTrack(prev, 600, .008, 4)
    if pts is None:
        return 0, 0, 0, 0
    q, ok, _ = cv2.calcOpticalFlowPyrLK(prev, cur, pts, None)
    back, valid, _ = cv2.calcOpticalFlowPyrLK(cur, prev, q, None)
    keep = (ok & valid).ravel().astype(bool)
    keep &= np.linalg.norm((pts - back)[:, 0], axis=1) < 1
    delta = (q - pts)[keep, 0]
    if not len(delta):
        return 0, 0, 0, 0
    speed = np.linalg.norm(delta, axis=1)
    # Dominant direction among the fastest fifth, excluding still background.
    moving = delta[speed >= np.percentile(speed, 80)]
    return len(delta), *np.median(moving, axis=0), np.percentile(speed, 95)


def timeline(log):
    video, audio = [], []
    for line in log.splitlines():
        if 'showinfo' not in line:
            continue
        if 'config in time_base:' in line and 'ashowinfo' not in line:
            a, b = re.search(r'time_base:\s*(\d+)/(\d+)', line).groups()
            unit = int(a) / int(b)
        if 'pts_time:' not in line:
            continue
        if 'ashowinfo' in line:
            rate, count = map(int, re.search(r'rate:(\d+).*nb_samples:(\d+)', line).groups())
            start = float(line.split('pts_time:')[1].split()[0])
            audio.append((start, start + count / rate))
        else:
            video.append(int(line.split('pts:')[1].split()[0]) * unit)
    return video, audio


def audit(args):
    src = args.video
    with src.open('rb') as f:
        sha = hashlib.file_digest(f, 'sha256').hexdigest()
    cap = cv2.VideoCapture(str(src))
    w, h, fps = [cap.get(key) for key in (cv2.CAP_PROP_FRAME_WIDTH,
                                        cv2.CAP_PROP_FRAME_HEIGHT, cv2.CAP_PROP_FPS)]
    cap.release()
    if min(w, h, fps) <= 0:
        raise ValueError('Unreadable video or missing frame rate')
    scale = min(1, 576 / max(w, h))
    W, H = round(w * scale), round(h * scale)
    regions = {'frame': (0, None, np.s_[:, :])}
    for spec in args.roi:
        name, *numbers = spec.split(',')
        start, stop, x, y, width, height = map(int, numbers)
        if (name in regions or not 0 <= start < stop or min(x, y) < 0
                or min(width, height)*scale < 16 or x+width > w or y+height > h):
            raise ValueError(spec)
        regions[name] = (start, stop, np.s_[round(y*scale):round((y+height)*scale),
                                           round(x*scale):round((x+width)*scale)])
    cuts = set(map(int, args.cuts.split(','))) if args.cuts else set()
    ff = args.ffmpeg or shutil.which('ffmpeg') or str(
        Path(__file__).resolve().parents[1] /
        'episodes/01-almagastar/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe')
    cmd = [ff, '-hide_banner', '-nostdin', '-nostats', '-xerror', '-copyts']
    if args.re:
        cmd.append('-re')
    cmd += ['-i', str(src), '-map', '0:v:0', '-vf', f'scale={W}:{H},format=gray,showinfo',
            '-vsync', '0', '-f', 'rawvideo', 'pipe:1']
    probe = subprocess.run([ff, '-hide_banner', '-i', str(src)], stderr=subprocess.PIPE)
    has_audio = b'Audio:' in probe.stderr
    if has_audio:
        cmd += ['-map', '0:a:0', '-af', 'ashowinfo', '-f', 'null', '-']
    rows = []
    n = 0
    with tempfile.TemporaryFile() as err, subprocess.Popen(
            cmd, stdout=subprocess.PIPE, stderr=err) as proc:
        while raw := proc.stdout.read(W*H):
            if len(raw) != W*H:
                proc.kill()
                raise ValueError('Incomplete frame')
            cur = np.frombuffer(raw, np.uint8).reshape(H, W)
            if n:
                diff = cv2.absdiff(prev, cur)
                if args.cuts is None and np.mean(diff > 24) > .45:
                    cuts.add(n)
                for name, (start, stop, area) in regions.items():
                    if n <= start or (stop and n >= stop):
                        continue
                    count, dx, dy, p95 = (0,)*4 if n in cuts else flow(prev[area], cur[area])
                    rows.append((n, name, float(np.mean(diff[area] > 8)), count, dx, dy, p95))
            prev = cur
            n += 1
        status = proc.wait()
        err.seek(0)
        log = err.read().decode(errors='replace')
    v, a = timeline(log)
    if status or n != len(v) or not n or (has_audio and not a):
        raise RuntimeError(log[-1200:])
    if any(not 0 < k < n for k in cuts) or any(stop and stop > n for _, stop, _ in regions.values()):
        raise ValueError('Cut or ROI outside export')
    with src.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != sha:
            raise RuntimeError('Export changed during audit')
    out = args.out or src.parent / 'qa-motion' / src.stem
    out.mkdir(parents=True, exist_ok=True)
    end = v[-1] + 1/fps
    gaps = [i for i in range(1, n) if abs(v[i]-v[i-1]-1/fps) > .1/fps]
    breaks = [round(y[0], 5) for x, y in zip(a, a[1:]) if abs(y[0]-x[1]) > .001]
    notes = [f'# {src.name}', '', f'SHA-256 {sha}', '',
             f'{w:g} × {h:g}, {fps:g} fps, {n} кадров, {end-v[0]:.4f} с. '
             f'Анализ {W} × {H}. FFmpeg -re {args.re}. OpenCV {cv2.__version__}.',
             f'Отклонения шага видео более 10% (кадры) {gaps}.']
    if a:
        notes += [f'Аудио минус видео в начале {(a[0][0]-v[0])*1000:+.2f} мс, '
                  f'в конце {(a[-1][1]-end)*1000:+.2f} мс. Разрывы более 1 мс (с) {breaks}.']
    else:
        notes.append('Звуковая дорожка отсутствует.')
    notes += [('Границы по монтажу' if args.cuts is not None else 'Предполагаемые склейки')
              + f' {sorted(cuts)}.', 'Зоны ' + str(args.roi), '',
              'Метки для просмотра. Время от начала видео, кадры с нуля. '
              'Удержания и пики сами по себе не доказывают дефект.']
    with (out / 'motion.csv').open('w', newline='', encoding='utf8') as f:
        writer = csv.writer(f)
        writer.writerow(['frame','seconds','region','changed_fraction','points',
                         'dx_px','dy_px','p95_px_s','delta_velocity_px_s','flag'])
        for name in regions:
            notes += ['', f'## {name}', '']
            prior = None
            hold = None
            peaks = []
            holds = []
            weak = 0
            for i, key, change, count, dx, dy, p95 in rows:
                if key != name:
                    continue
                dt = v[i]-v[i-1]
                flag = 'cut' if i in cuts else 'pts' if dt <= 0 else 'hold' if change < .001 else ''
                if flag == 'hold' and hold is None:
                    hold = i-1
                if hold is not None and (flag != 'hold' or i == (regions[key][1] or n)-1):
                    last = i if flag == 'hold' else i-1
                    if v[last]-v[hold]+1/fps >= .35:
                        holds.append(f'{v[hold]-v[0]:.3f}–{v[last]-v[0]+1/fps:.3f} с ({hold}–{last})')
                    hold = None
                if count < 5 and not flag:
                    flag = 'weak'
                    weak += 1
                vel = None if flag in ('cut','pts','weak') else np.array([dx,dy])/scale/dt
                dv = float(np.linalg.norm(vel-prior)) if prior is not None and vel is not None else None
                speed = p95/scale/dt if vel is not None else None
                if speed is not None and max(speed, dv or 0) > .3*max(w,h):
                    peaks.append((max(speed, dv or 0), i))
                    flag = 'peak'
                prior = vel
                writer.writerow([i, round(v[i]-v[0],6), key, round(change,6), count,
                                 round(float(dx)/scale,3), round(float(dy)/scale,3), speed, dv, flag])
            notes += ['Удержания от 0,35 с — ' + (', '.join(holds) or 'нет'),
                      f'Мало точек при изменении изображения — {weak}.',
                      f'Пиков — {len(peaks)}.' + (' До пяти самых сильных с интервалом от 0,25 с' if peaks else '')]
            chosen = []
            for magnitude, i in sorted(peaks, reverse=True):
                if all(abs(v[i]-v[j]) >= .25 for j in chosen):
                    notes.append(f'- {v[i]-v[0]:.3f} с, кадр {i}, {magnitude:.0f} пикс./с')
                    chosen.append(i)
                    if len(chosen) == 5:
                        break
    report = '\n'.join(notes)
    (out / 'report.md').write_text(report+'\n', encoding='utf8')
    sys.stdout.reconfigure(errors='replace')
    print(report)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('video', type=Path)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--ffmpeg')
    parser.add_argument('--cuts', help='Comma-separated start frames, zero-based, omit frame 0')
    parser.add_argument('--roi', action='append', default=[], help='name,start,stop,x,y,width,height')
    parser.add_argument('--re', action='store_true', help='Pace FFmpeg input at source rate')
    audit(parser.parse_args())
